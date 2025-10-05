import { z } from "zod"

import * as schema from "#persistence/schema.js"
import type { NutriaFastifyInstance } from "#webserver.js"

const dietTypeSchema = z.object({
  id: z.number(),
  code: z.string(),
  name: z.string(),
})

const allergenSchema = z.object({
  id: z.number(),
  code: z.string(),
  name: z.string(),
})

const mealTypeSchema = z.object({
  id: z.number(),
  code: z.string(),
  displayName: z.string(),
  sortOrder: z.number(),
})

const groceryStoreSchema = z.object({
  id: z.number(),
  code: z.string(),
  name: z.string(),
  searchUrlPattern: z.string(),
})

export const constantsRoutes = async (fastify: NutriaFastifyInstance) => {
  // Get all diet types
  void fastify.get(
    "/api/diet-types",
    {
      schema: {
        description: "Returns all available diet types",
        tags: ["constants"],
        response: {
          200: z.object({
            dietTypes: z.array(dietTypeSchema),
          }).describe("List of all diet types"),
        },
      },
    },
    async (request, reply) => {
      const { db } = request.di

      const dietTypes = await db.select().from(schema.dietType)

      void reply.status(200).send({ dietTypes })
    },
  )

  // Get all allergens
  void fastify.get(
    "/api/allergens",
    {
      schema: {
        description: "Returns all available allergens",
        tags: ["constants"],
        response: {
          200: z.object({
            allergens: z.array(allergenSchema),
          }).describe("List of all allergens"),
        },
      },
    },
    async (request, reply) => {
      const { db } = request.di

      const allergens = await db.select().from(schema.allergen)

      void reply.status(200).send({ allergens })
    },
  )

  // Get all meal types
  void fastify.get(
    "/api/meal-types",
    {
      schema: {
        description: "Returns all available meal types (ordered by sort_order)",
        tags: ["constants"],
        response: {
          200: z.object({
            mealTypes: z.array(mealTypeSchema),
          }).describe("List of all meal types ordered by sort order"),
        },
      },
    },
    async (request, reply) => {
      const { db } = request.di

      const mealTypes = await db.select().from(schema.mealType).orderBy(schema.mealType.sortOrder)

      void reply.status(200).send({ mealTypes })
    },
  )

  // Get all grocery stores
  void fastify.get(
    "/api/grocery-stores",
    {
      schema: {
        description: "Returns all available grocery stores with their search URL patterns",
        tags: ["constants"],
        response: {
          200: z.object({
            groceryStores: z.array(groceryStoreSchema),
          }).describe("List of all grocery stores"),
        },
      },
    },
    async (request, reply) => {
      const { db } = request.di

      const groceryStores = await db.select().from(schema.groceryStore)

      void reply.status(200).send({ groceryStores })
    },
  )
}

