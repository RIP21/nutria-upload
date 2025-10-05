import { fromNodeHeaders } from "better-auth/node"
import { eq } from "drizzle-orm"
import { z } from "zod"

import * as schema from "#persistence/schema.js"
import type { NutriaFastifyInstance } from "#webserver.js"

// Schema for the meal plan request
const generateMealPlanRequestSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"),
})

// Schema for grocery product in response
const groceryProductResponseSchema = z.object({
  name: z.string(),
  price: z.number().optional(),
  url: z.string(),
})

// Schema for recipe ingredient in response
const recipeIngredientResponseSchema = z.object({
  name: z.string(),
  searchQuery: z.string().optional(),
  quantity: z.number(),
  unit: z.string(),
  kcalPer100g: z.number().optional(),
  groceryProducts: z.array(groceryProductResponseSchema).optional(),
})

// Schema for recipe instruction in response
const recipeInstructionResponseSchema = z.object({
  stepNo: z.number().int().positive(),
  text: z.string(),
})

// Schema for recipe in response
const recipeResponseSchema = z.object({
  name: z.string(),
  description: z.string().optional(),
  totalKcal: z.number().int().optional(),
  servings: z.number().positive(),
  ingredients: z.array(recipeIngredientResponseSchema),
  instructions: z.array(recipeInstructionResponseSchema),
  mealType: z.string(),
  dietTypes: z.array(z.string()).optional(),
})

// Schema for meal in response
const mealResponseSchema = z.object({
  mealType: z.string(),
  recipe: recipeResponseSchema,
})

// Schema for the meal plan response
const dayMealPlanResponseSchema = z.object({
  meals: z.array(mealResponseSchema),
  totalKcal: z.number().int().optional(),
  notes: z.string().optional(),
})

// Schema for error response
const errorResponseSchema = z.object({
  error: z.string(),
  details: z.string().optional(),
})

export const mealPlanRoutes = async (fastify: NutriaFastifyInstance) => {
  // Generate meal plan for a specific day
  void fastify.post(
    "/api/meal-plan/generate",
    {
      schema: {
        body: generateMealPlanRequestSchema,
        response: {
          200: dayMealPlanResponseSchema,
          400: errorResponseSchema,
          401: errorResponseSchema,
          404: errorResponseSchema,
          500: errorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const { date } = request.body
      const { db, auth, mealPlanService } = request.di

      // Get user from session
      const session = await auth.api.getSession({
        headers: fromNodeHeaders(request.headers),
      })

      if (!session?.user) {
        void reply.status(401).send({
          error: "User not authenticated",
        })
        return
      }

      // Get app user
      const appUserResult = await db
        .select()
        .from(schema.appUser)
        .where(eq(schema.appUser.userId, session.user.id))
      const appUser = appUserResult[0]

      if (!appUser) {
        void reply.status(404).send({
          error: "App user not found",
        })
        return
      }

      const userId = appUser.id

      try {
        request.log.info({ userId, date }, "Generating meal plan")

        // Generate the meal plan using the service
        const mealPlan = await mealPlanService.generateDayMealPlan(userId, date)

        request.log.info(
          { userId, date, mealCount: mealPlan.meals.length },
          "Meal plan generated successfully",
        )

        void reply.status(200).send(mealPlan)
      } catch (error) {
        request.log.error({ error, userId, date }, "Failed to generate meal plan")
        
        if (error instanceof Error) {
          void reply.status(500).send({
            error: "Failed to generate meal plan",
            details: error.message,
          })
        } else {
          void reply.status(500).send({
            error: "Failed to generate meal plan",
            details: "An unknown error occurred",
          })
        }
      }
    },
  )
}

