import type { Logger } from "drizzle-orm"
import { drizzle } from "drizzle-orm/postgres-js"
import type { Logger as PinoLogger } from "pino"
import postgres from "postgres"

import type { Config } from "#config/index.js"

import * as schema from "./schema.js"

export const createDb = ({
  logger,
  appConfig,
}: {
  logger: PinoLogger
  appConfig: Config
}) => {
  const drizzleLogger = logger.child({ module: "drizzle" })

  class DrizzleLogger implements Logger {
    // eslint-disable-next-line @typescript-eslint/class-methods-use-this -- lib code can't do anything about it
    public logQuery(query: string, params: unknown[]) {
      !appConfig.isTestMode && drizzleLogger.info({ queryParams: params, query })
    }
  }

  const queryClient = postgres(appConfig.DB_URL, {
    onnotice: (notice) => !appConfig.isTestMode && drizzleLogger.info(notice),
  })

  return drizzle({
    client: queryClient,
    schema,
    logger: new DrizzleLogger(),
  })
}

export type Db = ReturnType<typeof createDb>
