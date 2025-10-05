import process from "node:process"

import { createConfig, readEnv } from "#config/index.js"
import type { Container } from "#container.js"
import { createDb } from "#persistence/index.js"
import {
  createChatbotService,
  createLogger,
  createMealPlanService,
  EmailServiceSmtp,
  MailhogApiService,
  type MailhogConfiguration,
} from "#services/index.js"

type TestContainer = Omit<Container, "auth"> & {
  mailhogApiService: MailhogApiService
}

export const createTestContainer = (): TestContainer => {
  const env = readEnv(process.env)
  const config = createConfig(env)
  if (!config.isTestEnvironment && !config.isTestMode) {
    throw new Error("Test container can only be created in test environment")
  }
  const logger = createLogger(config)
  const db = createDb({ appConfig: config, logger })
  const emailService = new EmailServiceSmtp({
    config: {
      host: config.SMTP_HOST,
      port: config.SMTP_PORT,
    },
    logger,
  })
  const mailhogConfig: MailhogConfiguration = {
    basePath: `http://localhost:${config.MAILHOG_API_PORT}`,
  }
  const mailhogApiService = new MailhogApiService({
    mailhogConfiguration: mailhogConfig,
  })
  const chatbotService = createChatbotService(config)
  const mealPlanService = createMealPlanService(config, db)
  return {
    db,
    logger,
    appConfig: config,
    mailhogApiService,
    emailService,
    chatbotService,
    mealPlanService,
  }
}
