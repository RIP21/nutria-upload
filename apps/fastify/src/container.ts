import type { Logger } from "pino"

import type { Config } from "#config/index.js"
import { createDb } from "#persistence/index.js"
import { createAuth } from "#services/auth.js"
import type { ChatbotService, EmailService, GroceryScraperService, MealPlanService } from "#services/index.js"
import { createChatbotService, createGroceryScraperService, createMealPlanService, EmailServiceSmtp } from "#services/index.js"

export const createContainer = async ({
  logger,
  appConfig,
}: {
  logger: Logger
  appConfig: Config
}): Promise<Container> => {
  const db = createDb({ appConfig, logger })
  const resendConfig = {
    host: appConfig.RESEND_SMTP_HOST,
    port: appConfig.RESEND_SMTP_PORT,
    secure: appConfig.RESEND_SMTP_SECURE,
    auth: {
      user: appConfig.RESEND_SMTP_USERNAME,
      pass: appConfig.RESEND_SMTP_PASSWORD,
    },
  }

  const emailService = new EmailServiceSmtp({
    config: appConfig.USE_RESEND
      ? resendConfig
      : {
          host: appConfig.SMTP_HOST,
          port: appConfig.SMTP_PORT,
          ...(appConfig.isProductionDeploy || appConfig.isStagingDeploy
            ? {
                secure: appConfig.SMTP_SECURE,
                auth: {
                  user: appConfig.SMTP_USERNAME,
                  pass: appConfig.SMTP_PASSWORD,
                },
              }
        : {}),
    },
    logger,
  })
  const auth = createAuth({ db, appConfig, emailService })
  const chatbotService = createChatbotService(appConfig)
  const groceryScraperService = createGroceryScraperService({ logger })
  const mealPlanService = createMealPlanService(appConfig, db)

  return {
    db,
    logger,
    appConfig,
    emailService,
    auth,
    chatbotService,
    mealPlanService,
    groceryScraperService,
  }
}

export type Container = {
  db: ReturnType<typeof createDb>
  logger: Logger
  appConfig: Config
  emailService: EmailService
  auth: ReturnType<typeof createAuth>
  chatbotService: ChatbotService
  mealPlanService: MealPlanService
  groceryScraperService: GroceryScraperService
}

export type RequestScopedContainer = {
  reqId: string
}
