/* eslint-disable n/no-process-exit, unicorn/no-process-exit -- CLI tool */
import * as process from "node:process"
import { drizzle } from "drizzle-orm/postgres-js"
import { sql } from "drizzle-orm"
import postgres from "postgres"
import * as z from "zod"

import { readEnv } from "#config/index.js"
import { asciiArt } from "#constants.js"

console.info(asciiArt)
console.info("🟢 Updating grocery store search URLs...")
const config = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]),
    DB_URL: z.string(),
  })
  .parse(readEnv(process.env))

const connection = postgres(config.DB_URL, { max: 1, onnotice: () => {} })
const db = drizzle({ client: connection })

try {
  // Update search URL patterns
  console.info("📝 Updating Lidl URL...")
  await db.execute(sql`UPDATE grocery_store SET search_url_pattern = 'https://www.lidl.pl/q/search?q={query}' WHERE code = 'lidl'`)
  
  console.info("📝 Updating Kaufland URL...")
  await db.execute(sql`UPDATE grocery_store SET search_url_pattern = 'https://www.kaufland.pl/s/?search_value={query}' WHERE code = 'kaufland'`)
  
  console.info("📝 Updating Carrefour URL...")
  await db.execute(sql`UPDATE grocery_store SET search_url_pattern = 'https://www.carrefour.pl/szukaj?q={query}' WHERE code = 'carrefour'`)
  
  // Reset user preferences that point to Tesco (id: 6) to null
  console.info("📝 Resetting user preferences from Tesco to null...")
  await db.execute(sql`UPDATE user_preferences SET grocery_store_id = NULL WHERE grocery_store_id = 6`)
  
  // Delete Tesco
  console.info("📝 Removing Tesco store...")
  await db.execute(sql`DELETE FROM grocery_store WHERE code = 'tesco'`)

  console.info("✅ Grocery stores updated successfully!")
} catch (error) {
  console.error("🚨 Update failed", error)
  process.exit(1)
} finally {
  await connection.end()
  console.info("Connection closed")
  process.exit(0)
}

