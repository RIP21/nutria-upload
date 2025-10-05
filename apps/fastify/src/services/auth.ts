import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { magicLink } from "better-auth/plugins"

import type { Config } from "#config/index.js"
import type { Db } from "#persistence/index.js"
import { appUser } from "#persistence/schema.js"
import type { EmailService } from "#services/email.js"

export const createAuth = ({
  db,
  appConfig,
  emailService,
}: {
  db: Db
  appConfig: Config
  emailService: EmailService
}) => {
  return betterAuth({
    database: drizzleAdapter(db, {
      provider: "pg",
    }),
    databaseHooks: {
      user: {
        create: {
          after: async (user) => {
            await db.insert(appUser).values({
              email: user.email,
              fullName: user.name,
              userId: user.id,
            })
          },
        },
      },
    },
    secret: appConfig.BETTER_AUTH_SECRET,
    baseURL: appConfig.BETTER_AUTH_URL,
    trustedOrigins: ["*"],
    session: {
      expiresIn: 60 * 60 * 24 * 7, // 7 days
      updateAge: 60 * 60 * 24, // 24 hours
    },
    plugins: [
      magicLink({
        sendMagicLink: async ({ email, url }) => {
          await emailService.sendEmail({
            to: [email],
            subject: `Sign in to Nutria`,
            templateName: "magic-link",
            templateData: {
              email,
              buttonUrl: url,
            },
          })
        },
      }),
    ],
  })
}

export type Session = ReturnType<typeof createAuth>["$Infer"]["Session"]
