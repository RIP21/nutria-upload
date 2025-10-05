/* eslint-disable n/no-process-exit, unicorn/no-process-exit -- CLI tool */
import * as process from "node:process"
import { drizzle } from "drizzle-orm/postgres-js"
import { migrate } from "drizzle-orm/postgres-js/migrator"
import postgres from "postgres"
import * as z from "zod"

import { readEnv } from "#config/index.js"
import { asciiArt } from "#constants.js"

console.info(asciiArt)
console.info("🟢Reading the configuration from the environment variables")
const config = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]),
    DB_URL: z.string(),
  })
  .parse(readEnv(process.env))

const migrationConnection = postgres(config.DB_URL, { max: 1, onnotice: () => {} })
const connection = drizzle({ client: migrationConnection })
console.info("🟢Attempting a DB migration")

try {
  await migrate(connection, {
    migrationsFolder: "./drizzle",
  })
  console.info("🟢Migration complete")
} catch (error) {
  console.error("🚨Migration failed", error)
  process.exit(1)
} finally {
  await migrationConnection.end()
  console.info("-Connection closed")
  process.exit(0)
}
