import { PostgreSqlContainer } from "@testcontainers/postgresql"
import { drizzle } from "drizzle-orm/postgres-js"
import { migrate } from "drizzle-orm/postgres-js/migrator"
import postgres from "postgres"
import type { StartedTestContainer } from "testcontainers"
import { GenericContainer, Network } from "testcontainers"

import * as schema from "#persistence/schema.js"

const POSTGRES_PORT = 45_100
const REDIS_PORT = 45_101
const MAILHOG_PORT = 45_103
const MAILHOG_API_PORT = 45_104

const network = await new Network().start()

const startMailhogContainer = async () => {
  const startSetup = new Date()
  console.info("🏃Starting Mailhog container")
  const mailhogContainer = await new GenericContainer("mailhog/mailhog")
    .withExposedPorts({
      container: 1025,
      host: MAILHOG_PORT,
    })
    .withExposedPorts({
      container: 8025,
      host: MAILHOG_API_PORT,
    })
    .withNetwork(network)
    .withNetworkAliases("smtp")
    .start()
  console.info(`✅ Started Mailhog container, on port: ${MAILHOG_PORT}`)
  console.info(
    `🔵 Mailhog start took: ${((Date.now() - startSetup.getTime()) / 1000).toFixed(1)}s`,
  )
  return mailhogContainer
}

const startRedisContainer = async () => {
  const startSetup = new Date()
  console.info("🏃Starting Redis container")
  const redisContainer = await new GenericContainer("redis")
    .withExposedPorts({
      container: 6379,
      host: REDIS_PORT,
    })
    .withNetwork(network)
    .withNetworkAliases("cache")
    .start()
  console.info(`✅ Started Redis container, on port: ${REDIS_PORT}`)
  console.info(
    `🔵 Redis start took: ${((Date.now() - startSetup.getTime()) / 1000).toFixed(1)}s`,
  )
  return redisContainer
}

const startPostgresContainer = async () => {
  const startSetup = new Date()
  console.info("🏃Starting Postgres container")
  const postgresContainer = await new PostgreSqlContainer("postgres:16-alpine")
    .withNetwork(network)
    .withNetworkAliases("db")
    .withCopyFilesToContainer([
      {
        source: "./init.sql",
        target: "/docker-entrypoint-initdb.d/init.sql",
      },
    ])
    .withDatabase("nutria")
    .withUsername("root")
    .withPassword("root")
    .withExposedPorts({
      container: 5432,
      host: POSTGRES_PORT,
    })
    .start()
  console.info(`✅ Started Postgres container, on port: ${POSTGRES_PORT}`)
  console.info(
    `🔵 Postgres start took: ${((Date.now() - startSetup.getTime()) / 1000).toFixed(1)}s`,
  )
  return postgresContainer
}

const runMigrations = async () => {
  const migrationConnection = postgres(
    `postgresql://root:root@localhost:${POSTGRES_PORT}/nutria`,
    { max: 1 },
  )
  const connection = drizzle({ client: migrationConnection })
  console.info("⏱️Attempting a DB migration")

  try {
    await migrate(connection, {
      migrationsFolder: "./drizzle",
    })
    console.info(`✅ Migration successful`)
  } catch (error) {
    console.error("Migration failed", error)
  } finally {
    await migrationConnection.end()
    console.info("✅ Connection closed")
  }
}

const seedConstants = async () => {
  const seedConnection = postgres(
    `postgresql://root:root@localhost:${POSTGRES_PORT}/nutria`,
    { max: 1 },
  )
  const db = drizzle({ client: seedConnection })
  console.info("⏱️Seeding constant data...")

  try {
    // Seed diet types
    await db
      .insert(schema.dietType)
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
    await db
      .insert(schema.allergen)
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
    await db
      .insert(schema.mealType)
      .values([
        { id: 1, code: "breakfast", displayName: "Breakfast", sortOrder: 10 },
        { id: 2, code: "second_breakfast", displayName: "Second Breakfast", sortOrder: 20 },
        { id: 3, code: "lunch", displayName: "Lunch", sortOrder: 30 },
        { id: 4, code: "afternoon_snack", displayName: "Afternoon Snack", sortOrder: 40 },
        { id: 5, code: "dinner", displayName: "Dinner", sortOrder: 50 },
      ])
      .onConflictDoNothing()

    console.info("✅ Seeding complete")
  } catch (error) {
    console.error("Seeding failed", error)
  } finally {
    await seedConnection.end()
    console.info("✅ Seed connection closed")
  }
}

const stopContainer = async (container: StartedTestContainer, name: string) => {
  console.info(`⏱️Stopping ${name} container`)
  await container.stop()
  console.info(`✅ Stopped ${name} container`)
}

// eslint-disable-next-line import/no-default-export, unicorn/no-anonymous-default-export -- expected api
export default async () => {
  const startSetup = new Date()

  const [postgresContainer, redisContainer, mailhogContainer] = await Promise.all([
    startPostgresContainer(),
    startRedisContainer(),
    startMailhogContainer(),
  ])
  await runMigrations()
  await seedConstants()

  console.info(
    `🔵 Entire test setup took: ${((Date.now() - startSetup.getTime()) / 1000).toFixed(
      1,
    )}s`,
  )

  // Cleanup
  return async () => {
    await Promise.all([
      stopContainer(postgresContainer, "Postgres"),
      stopContainer(redisContainer, "Redis"),
      stopContainer(mailhogContainer, "Mailhog"),
    ])
    console.info("⏱️Stopping Network")
    await network.stop()
    console.info("✅ Stopped Network")
  }
}
