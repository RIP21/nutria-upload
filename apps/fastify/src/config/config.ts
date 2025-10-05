import { z } from "zod"

// Define the type for the environment variables
type Env = Record<string, string | undefined>

export const createConfig = (env: Env) => {
  const configSchema = z.object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    ENV: z.enum(["staging", "test", "production", "local"]),
    DB_URL: z.string(),

    APP_URL: z.string(),
    PORT: z.coerce.number().optional().default(4000),

    REDIS_HOST: z.string(),
    REDIS_PORT: z.coerce.number(),

    SENTRY_AUTH_TOKEN: z.string().optional(),

    SMTP_HOST: z.string(),
    SMTP_PORT: z.coerce.number(),
    SMTP_SECURE: z.string().transform((value) => value === "true"),
    SMTP_USERNAME: z.string(),
    SMTP_PASSWORD: z.string(),

    USE_RESEND: z.string().transform((value) => value === "true").optional(),

    RESEND_SMTP_HOST: z.string(),
    RESEND_SMTP_PORT: z.coerce.number(),
    RESEND_SMTP_SECURE: z.string().transform((value) => value === "true"),
    RESEND_SMTP_USERNAME: z.string(),
    RESEND_SMTP_PASSWORD: z.string(),

    MAILHOG_API_PORT: z.coerce.number().optional(),

    BETTER_AUTH_SECRET: z.string(),
    BETTER_AUTH_URL: z.string(),

    GOOGLE_CLIENT_ID: z.string().optional(),
    GOOGLE_CLIENT_SECRET: z.string().optional(),

    OPENAI_API_KEY: z.string(),
    GROQ_API_KEY: z.string(),
  })

  const printError = (err: z.ZodError) => {
    console.error(
      "Environment variables validation failed. App is misconfigured. Please see more info below:",
    )
    for (const anError of err.issues) {
      console.error(`${anError.path.join(".")}: ${anError.message}`)
    }
  }

  const parseConfig = () => {
    try {
      return configSchema.parse(env)
    } catch (error) {
      if (error instanceof z.ZodError) {
        printError(error)
        throw new Error("Wrong configuration, see info above this message")
      } else {
        throw error
      }
    }
  }

  const parsedConfig = parseConfig()

  const mode = {
    isDev: parsedConfig.NODE_ENV === "development",
    isTest: parsedConfig.NODE_ENV === "test",
    isProduction: parsedConfig.NODE_ENV === "production",
  }

  const environment = {
    isLocal: parsedConfig.ENV === "local",
    isStaging: parsedConfig.ENV === "staging",
    isTest: parsedConfig.ENV === "test",
    isProduction: parsedConfig.ENV === "production",
  }

  // Add here all the environment variables that are required for tests
  if (mode.isTest || environment.isTest) {
    const result = z.object({}).safeParse(env)
    if (!result.success) {
      printError(result.error)
      throw new Error("Wrong configuration, see info above this message")
    }
  }

  return {
    ...parsedConfig,
    env: parsedConfig.NODE_ENV,
    isDevMode: mode.isDev,
    isTestMode: mode.isTest,
    isProductionMode: mode.isProduction,
    isLocalEnvironment: environment.isLocal,
    isStagingEnvironment: environment.isStaging,
    isTestEnvironment: environment.isTest,
    isProductionEnvironment: environment.isProduction,
    isStagingDeploy: mode.isProduction && environment.isStaging,
    isTestDeploy: mode.isProduction && environment.isTest,
    isProductionDeploy: mode.isProduction && environment.isProduction,
  } as const
}

export type Config = ReturnType<typeof createConfig>
