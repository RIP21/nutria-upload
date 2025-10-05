import { and, eq, isNull } from "drizzle-orm"
import { z } from "zod"

import * as schema from "#persistence/schema.js"
import type { NutriaFastifyInstance } from "#webserver.js"

const ingredientLikeSchema = z.object({
  userId: z.uuid().describe("UUID of the user"),
  ingredientId: z.uuid().describe("UUID of the ingredient"),
  contextMealType: z.number().int().nullable().optional().describe("Optional meal type context"),
})

const textLikeSchema = z.object({
  userId: z.uuid().describe("UUID of the user"),
  text: z.string().min(1).max(500).describe("Text description of the like/dislike"),
  contextMealType: z.number().int().nullable().optional().describe("Optional meal type context"),
})

const likeIngredientResponseSchema = z.object({
  ingredientId: z.string(),
  ingredientName: z.string(),
  contextMealType: z.number().nullable(),
})

const likeTextResponseSchema = z.object({
  id: z.string(),
  text: z.string(),
  contextMealType: z.number().nullable(),
})

export const userLikesDislikesRoutes = async (fastify: NutriaFastifyInstance) => {

  // ============================================================
  // LIKES - INGREDIENTS
  // ============================================================

  void fastify.get(
    "/api/user/likes/ingredients",
    {
      schema: {
        description: "Get all liked ingredients for a user",
        tags: ["user-likes"],
        querystring: z.object({
          userId: z.string().meta({ description: "User ID" }),
        }),
        response: {
          200: z.object({
            likes: z.array(likeIngredientResponseSchema),
          }).describe("List of liked ingredients"),
        },
      },
    },
    async (request, reply) => {
      const { db } = request.di
      const { userId } = request.query

      const likes = await db
        .select({
          ingredientId: schema.userLikeIngredient.ingredientId,
          ingredientName: schema.ingredient.name,
          contextMealType: schema.userLikeIngredient.contextMealType,
        })
        .from(schema.userLikeIngredient)
        .leftJoin(
          schema.ingredient,
          eq(schema.userLikeIngredient.ingredientId, schema.ingredient.id),
        )
        .where(eq(schema.userLikeIngredient.userId, userId))

      void reply.status(200).send({
        likes: likes.map((l) => ({
          ingredientId: l.ingredientId,
          ingredientName: l.ingredientName ?? "",
          contextMealType: l.contextMealType,
        })),
      })
    },
  )

  void fastify.post(
    "/api/user/likes/ingredients",
    {
      schema: {
        description: "Add a liked ingredient",
        tags: ["user-likes"],
        body: ingredientLikeSchema,
        response: {
          201: z.object({
            success: z.boolean(),
            message: z.string(),
          }).describe("Ingredient like added successfully"),
        },
      },
    },
    async (request, reply) => {
      const { db } = request.di
      const { userId, ingredientId, contextMealType } = request.body

      await db.insert(schema.userLikeIngredient).values({
        userId,
        ingredientId,
        contextMealType: contextMealType ?? null,
      })

      void reply.status(201).send({
        success: true,
        message: "Ingredient like added",
      })
    },
  )

  void fastify.delete(
    "/api/user/likes/ingredients",
    {
      schema: {
        description: "Remove a liked ingredient",
        tags: ["user-likes"],
        body: z.object({
          userId: z.uuid(),
          ingredientId: z.uuid().describe("UUID of the ingredient"),
          contextMealType: z.number().int().nullable().optional().describe("Optional - must match the original context"),
        }),
        response: {
          200: z.object({
            success: z.boolean(),
            message: z.string(),
          }).describe("Ingredient like removed successfully"),
        },
      },
    },
    async (request, reply) => {
      const { db } = request.di
      const { userId, ingredientId, contextMealType } = request.body

      await db
        .delete(schema.userLikeIngredient)
        .where(
          and(
            eq(schema.userLikeIngredient.userId, userId),
            eq(schema.userLikeIngredient.ingredientId, ingredientId),
            contextMealType === null || contextMealType === undefined
              ? isNull(schema.userLikeIngredient.contextMealType)
              : eq(schema.userLikeIngredient.contextMealType, contextMealType),
          ),
        )

      void reply.status(200).send({
        success: true,
        message: "Ingredient like removed",
      })
    },
  )

  // ============================================================
  // DISLIKES - INGREDIENTS
  // ============================================================

  void fastify.get(
    "/api/user/dislikes/ingredients",
    {
      schema: {
        description: "Get all disliked ingredients for a user",
        tags: ["user-dislikes"],
        querystring: z.object({
          userId: z.uuid(),
        }),
        response: {
          200: z.object({
            dislikes: z.array(likeIngredientResponseSchema),
          }).describe("List of disliked ingredients"),
        },
      },
    },
    async (request, reply) => {
      const { db } = request.di
      const { userId } = request.query

      const dislikes = await db
        .select({
          ingredientId: schema.userDislikeIngredient.ingredientId,
          ingredientName: schema.ingredient.name,
          contextMealType: schema.userDislikeIngredient.contextMealType,
        })
        .from(schema.userDislikeIngredient)
        .leftJoin(
          schema.ingredient,
          eq(schema.userDislikeIngredient.ingredientId, schema.ingredient.id),
        )
        .where(eq(schema.userDislikeIngredient.userId, userId))

      void reply.status(200).send({
        dislikes: dislikes.map((d) => ({
          ingredientId: d.ingredientId,
          ingredientName: d.ingredientName ?? "",
          contextMealType: d.contextMealType,
        })),
      })
    },
  )

  void fastify.post(
    "/api/user/dislikes/ingredients",
    {
      schema: {
        description: "Add a disliked ingredient",
        tags: ["user-dislikes"],
        body: ingredientLikeSchema,
        response: {
          201: z.object({
            success: z.boolean(),
            message: z.string(),
          }).describe("Ingredient dislike added successfully"),
        },
      },
    },
    async (request, reply) => {
      const { db } = request.di
      const { userId, ingredientId, contextMealType } = request.body

      await db.insert(schema.userDislikeIngredient).values({
        userId,
        ingredientId,
        contextMealType: contextMealType ?? null,
      })

      void reply.status(201).send({
        success: true,
        message: "Ingredient dislike added",
      })
    },
  )

  void fastify.delete(
    "/api/user/dislikes/ingredients",
    {
      schema: {
        description: "Remove a disliked ingredient",
        tags: ["user-dislikes"],
        body: z.object({
          userId: z.uuid(),
          ingredientId: z.uuid().describe("UUID of the ingredient"),
          contextMealType: z.number().int().nullable().optional().describe("Optional - must match the original context"),
        }),
        response: {
          200: z.object({
            success: z.boolean(),
            message: z.string(),
          }).describe("Ingredient dislike removed successfully"),
        },
      },
    },
    async (request, reply) => {
      const { db } = request.di
      const { userId, ingredientId, contextMealType } = request.body

      await db
        .delete(schema.userDislikeIngredient)
        .where(
          and(
            eq(schema.userDislikeIngredient.userId, userId),
            eq(schema.userDislikeIngredient.ingredientId, ingredientId),
            contextMealType === null || contextMealType === undefined
              ? isNull(schema.userDislikeIngredient.contextMealType)
              : eq(schema.userDislikeIngredient.contextMealType, contextMealType),
          ),
        )

      void reply.status(200).send({
        success: true,
        message: "Ingredient dislike removed",
      })
    },
  )

  // ============================================================
  // LIKES - TEXT
  // ============================================================

  void fastify.get(
    "/api/user/likes/text",
    {
      schema: {
        description: "Get all text-based likes for a user",
        tags: ["user-likes"],
        querystring: z.object({
          userId: z.string().meta({ description: "User ID" }),
        }),
        response: {
          200: z.object({
            likes: z.array(likeTextResponseSchema),
          }).describe("List of text-based likes"),
        },
      },
    },
    async (request, reply) => {
      const { db } = request.di
      const { userId } = request.query

      const likes = await db
        .select()
        .from(schema.userLikeText)
        .where(eq(schema.userLikeText.userId, userId))

      void reply.status(200).send({
        likes: likes.map((l) => ({
          id: l.id,
          text: l.text,
          contextMealType: l.contextMealType,
        })),
      })
    },
  )

  void fastify.post(
    "/api/user/likes/text",
    {
      schema: {
        description: "Add a text-based like",
        tags: ["user-likes"],
        body: textLikeSchema,
        response: {
          201: z.object({
            success: z.boolean(),
            message: z.string(),
            id: z.string(),
          }).describe("Text like added successfully with generated ID"),
          404: z.object({
            success: z.boolean(),
            message: z.string(),
          }),
        },
      },
    },
    async (request, reply) => {
      const { db } = request.di
      const { userId, text, contextMealType } = request.body

      const result = await db
        .insert(schema.userLikeText)
        .values({
          userId,
          text,
          contextMealType: contextMealType ?? null,
        })
        .returning({ id: schema.userLikeText.id })
      const item = result[0]
      if (!item) {
        void reply.status(404).send({
          success: false,
          message: "Text like not found",
        })
        return
      }

      void reply.status(201).send({
        success: true,
        message: "Text like added",
        id: item.id,
      })
    },
  )

  void fastify.delete(
    "/api/user/likes/text/:id",
    {
      schema: {
        description: "Remove a text-based like",
        tags: ["user-likes"],
        params: z.object({
          id: z.uuid().describe("UUID of the like entry"),
        }),
        response: {
          200: z.object({
            success: z.boolean(),
            message: z.string(),
          }).describe("Text like removed successfully"),
        },
      },
    },
    async (request, reply) => {
      const { db } = request.di
      const { id } = request.params

      await db.delete(schema.userLikeText).where(eq(schema.userLikeText.id, id))

      void reply.status(200).send({
        success: true,
        message: "Text like removed",
      })
    },
  )

  // ============================================================
  // DISLIKES - TEXT
  // ============================================================

  void fastify.get(
    "/api/user/dislikes/text",
    {
      schema: {
        description: "Get all text-based dislikes for a user",
        tags: ["user-dislikes"],
        querystring: z.object({
          userId: z.uuid(),
        }),
        response: {
          200: z.object({
            dislikes: z.array(likeTextResponseSchema),
          }).describe("List of text-based dislikes"),
        },
      },
    },
    async (request, reply) => {
      const { db } = request.di
      const { userId } = request.query

      const dislikes = await db
        .select()
        .from(schema.userDislikeText)
        .where(eq(schema.userDislikeText.userId, userId))

      void reply.status(200).send({
        dislikes: dislikes.map((d) => ({
          id: d.id,
          text: d.text,
          contextMealType: d.contextMealType,
        })),
      })
    },
  )

  void fastify.post(
    "/api/user/dislikes/text",
    {
      schema: {
        description: "Add a text-based dislike",
        tags: ["user-dislikes"],
        body: textLikeSchema,
        response: {
          201: z.object({
            success: z.boolean(),
            message: z.string(),
            id: z.string(),
          }).describe("Text dislike added successfully with generated ID"),
          404: z.object({
            success: z.boolean(),
            message: z.string(),
          }),
        },
      },
    },
    async (request, reply) => {
      const { db } = request.di
      const { userId, text, contextMealType } = request.body

      const result = await db
        .insert(schema.userDislikeText)
        .values({
          userId,
          text,
          contextMealType: contextMealType ?? null,
        })
        .returning({ id: schema.userDislikeText.id })
      const item = result[0]
      if (!item) {
        void reply.status(404).send({
          success: false,
          message: "Text dislike not found",
        })
        return
      }

      void reply.status(201).send({
        success: true,
        message: "Text dislike added",
        id: item.id,
      })
    },
  )

  void fastify.delete(
    "/api/user/dislikes/text/:id",
    {
      schema: {
        description: "Remove a text-based dislike",
        tags: ["user-dislikes"],
        params: z.object({
          id: z.uuid().describe("UUID of the dislike entry"),
        }),
        response: {
          200: z.object({
            success: z.boolean(),
            message: z.string(),
          }).describe("Text dislike removed successfully"),
        },
      },
    },
    async (request, reply) => {
      const { db } = request.di
      const { id } = request.params

      await db.delete(schema.userDislikeText).where(eq(schema.userDislikeText.id, id))

      void reply.status(200).send({
        success: true,
        message: "Text dislike removed",
      })
    },
  )
}
