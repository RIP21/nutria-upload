import { fromNodeHeaders } from "better-auth/node"
import { eq } from "drizzle-orm"
import { z } from "zod"

import * as schema from "#persistence/schema.js"
import type { NutriaFastifyInstance } from "#webserver.js"

// Schema for user preferences form
const updatePreferencesBodySchema = z.object({
  kcalTarget: z.number().int().positive().optional(),
  notes: z.string().optional(),
  groceryStoreId: z.number().int().optional(),
  dietTypeIds: z.array(z.number().int()).optional(),
  allergenIds: z.array(z.number().int()).optional(),
  enabledMealTypeIds: z.array(z.number().int()).optional(),
})

const userPreferencesResponseSchema = z.object({
  kcalTarget: z.number().int().nullable(),
  notes: z.string().nullable(),
  groceryStoreId: z.number().int().nullable(),
  dietTypeIds: z.array(z.number().int()),
  allergenIds: z.array(z.number().int()),
  enabledMealTypeIds: z.array(z.number().int()),
  updatedAt: z.string(),
})

export const userPreferencesRoutes = async (fastify: NutriaFastifyInstance) => {
  // Get user preferences
  void fastify.get(
    "/api/user/preferences",
    {
      schema: {
        description:
          "Get all user preferences including diet types, allergens, and meal preferences",
        tags: ["user-preferences"],
        response: {
          200: userPreferencesResponseSchema.describe(
            "User preferences with diet types, allergens, and meal preferences",
          ),
          404: z.object({
            error: z.string(),
          }),
          401: z.object({
            error: z.string(),
          }),
        },
      },
    },
    async (request, reply) => {
      const { db, auth } = request.di

      const session = await auth.api.getSession({
        headers: fromNodeHeaders(request.headers),
      })

      if (!session?.user) {
        void reply.status(401).send({
          error: "User not authenticated",
        })
        return
      }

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

      // Get core preferences
      const prefsResult = await db
        .select()
        .from(schema.userPreferences)
        .where(eq(schema.userPreferences.userId, userId))
      const prefs = prefsResult[0]

      // Get diet types
      const dietTypes = await db
        .select()
        .from(schema.userDietType)
        .where(eq(schema.userDietType.userId, userId))

      // Get allergens
      const allergens = await db
        .select()
        .from(schema.userAllergen)
        .where(eq(schema.userAllergen.userId, userId))

      // Get enabled meal preferences
      const mealPrefs = await db
        .select()
        .from(schema.userMealPreference)
        .where(eq(schema.userMealPreference.userId, userId))

      const enabledMealTypeIds = mealPrefs
        .filter((mp) => mp.enabled)
        .map((mp) => mp.mealTypeId)

      if (!prefs) {
        // Return defaults if no preferences exist yet
        void reply.status(200).send({
          kcalTarget: null,
          notes: null,
          groceryStoreId: null,
          dietTypeIds: dietTypes.map((dt) => dt.dietTypeId),
          allergenIds: allergens.map((a) => a.allergenId),
          enabledMealTypeIds,
          updatedAt: new Date().toISOString(),
        })
        return
      }

      void reply.status(200).send({
        kcalTarget: prefs.kcalTarget,
        notes: prefs.notes,
        groceryStoreId: prefs.groceryStoreId,
        dietTypeIds: dietTypes.map((dt) => dt.dietTypeId),
        allergenIds: allergens.map((a) => a.allergenId),
        enabledMealTypeIds,
        updatedAt: prefs.updatedAt.toISOString(),
      })
    },
  )

  // Update user preferences (upsert)
  void fastify.post(
    "/api/user/preferences",
    {
      schema: {
        description: "Create or update user preferences (upsert operation)",
        tags: ["user-preferences"],
        body: updatePreferencesBodySchema,
        response: {
          200: z
            .object({
              success: z.boolean(),
              message: z.string(),
            })
            .describe("Preferences updated successfully"),
          400: z.object({
            error: z.string(),
          }),
          401: z.object({
            error: z.string(),
          }),
          404: z.object({
            error: z.string(),
          }),
        },
      },
    },
    async (request, reply) => {
      const { db, auth } = request.di

      const session = await auth.api.getSession({
        headers: fromNodeHeaders(request.headers),
      })

      if (!session?.user) {
        void reply.status(401).send({
          error: "User not authenticated",
        })
        return
      }
      const { kcalTarget, notes, groceryStoreId, dietTypeIds, allergenIds, enabledMealTypeIds } =
        request.body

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
        await db.transaction(async (tx) => {
          // Upsert user preferences
          if (kcalTarget !== undefined || notes !== undefined || groceryStoreId !== undefined) {
            const existingPrefsResult = await tx
              .select()
              .from(schema.userPreferences)
              .where(eq(schema.userPreferences.userId, userId))
            const existingPrefs = existingPrefsResult[0]

            await (existingPrefs
              ? tx
                  .update(schema.userPreferences)
                  .set({
                    ...(kcalTarget !== undefined && { kcalTarget }),
                    ...(notes !== undefined && { notes }),
                    ...(groceryStoreId !== undefined && { groceryStoreId }),
                    updatedAt: new Date(),
                  })
                  .where(eq(schema.userPreferences.userId, userId))
              : tx.insert(schema.userPreferences).values({
                  userId,
                  kcalTarget: kcalTarget ?? null,
                  notes: notes ?? null,
                  groceryStoreId: groceryStoreId ?? null,
                  updatedAt: new Date(),
                }))
          }

          // Update diet types
          if (dietTypeIds !== undefined) {
            await tx
              .delete(schema.userDietType)
              .where(eq(schema.userDietType.userId, userId))
            if (dietTypeIds.length > 0) {
              await tx.insert(schema.userDietType).values(
                dietTypeIds.map((dietTypeId) => ({
                  userId,
                  dietTypeId,
                })),
              )
            }
          }

          // Update allergens
          if (allergenIds !== undefined) {
            await tx
              .delete(schema.userAllergen)
              .where(eq(schema.userAllergen.userId, userId))
            if (allergenIds.length > 0) {
              await tx.insert(schema.userAllergen).values(
                allergenIds.map((allergenId) => ({
                  userId,
                  allergenId,
                })),
              )
            }
          }

          // Update meal preferences
          if (enabledMealTypeIds !== undefined) {
            await tx
              .delete(schema.userMealPreference)
              .where(eq(schema.userMealPreference.userId, userId))
            if (enabledMealTypeIds.length > 0) {
              await tx.insert(schema.userMealPreference).values(
                enabledMealTypeIds.map((mealTypeId) => ({
                  userId,
                  mealTypeId,
                  enabled: true,
                })),
              )
            }
          }
        })

        void reply.status(200).send({
          success: true,
          message: "Preferences updated successfully",
        })
      } catch (error) {
        request.log.error(error, "Failed to update preferences")
        void reply.status(400).send({
          error: error instanceof Error ? error.message : "Failed to update preferences",
        })
      }
    },
  )
}
