import { fromNodeHeaders } from "better-auth/node"
import { eq } from "drizzle-orm"
import { z } from "zod"

import * as schema from "#persistence/schema.js"
import type { NutriaFastifyInstance } from "#webserver.js"

const appUserResponseSchema = z.object({
  id: z.string(),
  email: z.string(),
  fullName: z.string(),
  timezone: z.string(),
  createdAt: z.string(),
  isOnboarded: z.boolean(),
})

export const meRoutes = async (fastify: NutriaFastifyInstance) => {
  void fastify.get(
    "/api/me",
    {
      schema: {
        description: "Get authenticated user's app user information",
        tags: ["user"],
        response: {
          200: appUserResponseSchema.describe("App user information"),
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
      // Find appUser by userId from session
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

      void reply.status(200).send({
        id: appUser.id,
        email: appUser.email,
        fullName: appUser.fullName,
        timezone: appUser.timezone,
        createdAt: appUser.createdAt.toISOString(),
        isOnboarded: appUser.isOnboarded,
      })
    },
  )

  void fastify.post(
    "/api/me/onboard",
    {
      schema: {
        description: "Mark user as onboarded",
        tags: ["user"],
        response: {
          200: z.object({
            success: z.boolean(),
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

      // Find appUser by userId from session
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

      // Update isOnboarded flag
      await db
        .update(schema.appUser)
        .set({ isOnboarded: true })
        .where(eq(schema.appUser.id, appUser.id))

      void reply.status(200).send({
        success: true,
      })
    },
  )
}
