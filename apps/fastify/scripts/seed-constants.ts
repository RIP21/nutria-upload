/* eslint-disable n/no-process-exit, unicorn/no-process-exit -- CLI tool */
import * as process from "node:process"
import { drizzle } from "drizzle-orm/postgres-js"
import postgres from "postgres"
import * as z from "zod"

import { readEnv } from "#config/index.js"
import { asciiArt } from "#constants.js"
import {
  allergen,
  dietType,
  groceryStore,
  mealType,
} from "#persistence/schema.js"

console.info(asciiArt)
console.info("🟢 Seeding constant data...")
const config = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]),
    DB_URL: z.string(),
  })
  .parse(readEnv(process.env))

const connection = postgres(config.DB_URL, { max: 1, onnotice: () => {} })
const db = drizzle({ client: connection })

try {
  // Seed diet types
  console.info("📝 Seeding diet_type...")
  await db
    .insert(dietType)
    .values([
      { id: 1, code: "balanced", name: "Balanced" },
      { id: 2, code: "keto", name: "Ketogenic" },
      { id: 3, code: "vegan", name: "Vegan" },
      { id: 4, code: "vegetarian", name: "Vegetarian" },
      { id: 5, code: "low_fodmap", name: "Low FODMAP" },
      { id: 6, code: "high_protein", name: "High Protein" },
    ])
    .onConflictDoNothing()

  // Seed allergens
  console.info("📝 Seeding allergen...")
  await db
    .insert(allergen)
    .values([
      { id: 1, code: "gluten", name: "Gluten" },
      { id: 2, code: "lactose", name: "Lactose" },
      { id: 3, code: "milk", name: "Milk (Dairy)" },
      { id: 4, code: "soy", name: "Soy" },
      { id: 5, code: "nuts", name: "Tree Nuts" },
      { id: 6, code: "peanuts", name: "Peanuts" },
      { id: 7, code: "egg", name: "Eggs" },
      { id: 8, code: "fish", name: "Fish" },
      { id: 9, code: "shellfish", name: "Shellfish" },
      { id: 10, code: "sesame", name: "Sesame" },
    ])
    .onConflictDoNothing()

  // Seed meal types
  console.info("📝 Seeding meal_type...")
  await db
    .insert(mealType)
    .values([
      { id: 1, code: "breakfast", displayName: "Breakfast", sortOrder: 10 },
      { id: 2, code: "second_breakfast", displayName: "Second Breakfast", sortOrder: 20 },
      { id: 3, code: "lunch", displayName: "Lunch", sortOrder: 30 },
      { id: 4, code: "afternoon_snack", displayName: "Afternoon Snack", sortOrder: 40 },
      { id: 5, code: "dinner", displayName: "Dinner", sortOrder: 50 },
    ])
    .onConflictDoNothing()

  // Seed grocery stores
  console.info("📝 Seeding grocery_store...")
  await db
    .insert(groceryStore)
    .values([
      { id: 1, code: "auchan", name: "Auchan", searchUrlPattern: "https://zakupy.auchan.pl/search?q={query}" },
      { id: 2, code: "biedronka", name: "Biedronka", searchUrlPattern: "https://www.biedronka.pl/szukaj?query={query}" },
      { id: 3, code: "lidl", name: "Lidl", searchUrlPattern: "https://www.lidl.pl/q/search?q={query}" },
      { id: 4, code: "kaufland", name: "Kaufland", searchUrlPattern: "https://www.kaufland.pl/s/?search_value={query}" },
      { id: 5, code: "carrefour", name: "Carrefour", searchUrlPattern: "https://www.carrefour.pl/szukaj?q={query}" },
    ])
    .onConflictDoNothing()

  console.info("✅ Seeding complete!")
} catch (error) {
  console.error("🚨 Seeding failed", error)
  process.exit(1)
} finally {
  await connection.end()
  console.info("Connection closed")
  process.exit(0)
}

