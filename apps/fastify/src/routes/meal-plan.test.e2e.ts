import { init } from "@paralleldrive/cuid2"
import { sql } from "drizzle-orm"
import process from "node:process"
import { afterAll, assert, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { createContainer } from "#container.js"
import type { Db } from "#persistence/index.js"
import * as schema from "#persistence/schema.js"
import { createTestContainer } from "#test-container.js"
import { createWebserver } from "#webserver.js"

const cuid = init()

describe("meal Plan API", () => {
  let server: Awaited<ReturnType<typeof createWebserver>>
  let testUserId: string
  let db: Db
  let balancedDietId: number
  let breakfastId: number
  let lunchId: number
  let dinnerId: number

  beforeAll(async () => {
    const testContainer = createTestContainer()
    db = testContainer.db
    const { logger, appConfig } = testContainer
    const container = await createContainer({ logger, appConfig })
    server = createWebserver({ logger, appConfig, diContainer: container })
    await server.ready()

    // Get constant IDs
    const dietTypes = await db.select().from(schema.dietType)
    const mealTypes = await db.select().from(schema.mealType)

    const balancedDiet = dietTypes.find((dt) => dt.code === "balanced")
    const breakfast = mealTypes.find((mt) => mt.code === "breakfast")
    const lunch = mealTypes.find((mt) => mt.code === "lunch")
    const dinner = mealTypes.find((mt) => mt.code === "dinner")

    assert(balancedDiet, "Balanced diet type not found")
    assert(breakfast, "Breakfast meal type not found")
    assert(lunch, "Lunch meal type not found")
    assert(dinner, "Dinner meal type not found")

    balancedDietId = balancedDiet.id
    breakfastId = breakfast.id
    lunchId = lunch.id
    dinnerId = dinner.id
  })

  beforeEach(async () => {
    // Clean up test data
    await db.execute(sql`DELETE FROM app_user`)

    // Create Better Auth user first
    const email = `test-${cuid()}@example.com`
    const [authUser] = await db
      .insert(schema.user)
      .values({
        name: "Test User",
        email,
        emailVerified: true,
      })
      .returning()
    assert(authUser, "Failed to create auth user")

    // Create app user
    const [user] = await db
      .insert(schema.appUser)
      .values({
        email,
        fullName: "Test User",
        timezone: "America/New_York",
        userId: authUser.id,
      })
      .returning()
    assert(user, "Failed to create test user")
    testUserId = user.id

    // Set up user preferences
    await db.insert(schema.userPreferences).values({
      userId: testUserId,
      kcalTarget: 2000,
      notes: "I prefer healthy meals",
    })

    // Set diet type
    await db.insert(schema.userDietType).values({
      userId: testUserId,
      dietTypeId: balancedDietId,
    })

    // Enable meals
    await db.insert(schema.userMealPreference).values([
      { userId: testUserId, mealTypeId: breakfastId, enabled: true },
      { userId: testUserId, mealTypeId: lunchId, enabled: true },
      { userId: testUserId, mealTypeId: dinnerId, enabled: true },
    ])
  })

  afterAll(async () => {
    await server.close()
  })

  describe("pOST /api/meal-plan/generate", () => {
    it.skipIf(!process.env.OPENROUTER_API_KEY)(
      "should generate a meal plan for a user with preferences",
      async () => {
        expect.hasAssertions()
        
        const response = await server.inject({
          method: "POST",
          url: "/api/meal-plan/generate",
          payload: {
            date: "2025-10-15",
          },
        })

      expect(response.statusCode).toBe(200)

      const body = JSON.parse(response.body)

      // Verify response structure
      expect(body).toHaveProperty("meals")
      expect(Array.isArray(body.meals)).toBeTruthy()
      expect(body.meals.length).toBeGreaterThan(0)

      // Verify first meal structure
      const firstMeal = body.meals[0]
      expect(firstMeal).toHaveProperty("mealType")
      expect(firstMeal).toHaveProperty("recipe")

      const recipe = firstMeal.recipe
      expect(recipe).toHaveProperty("name")
      expect(recipe).toHaveProperty("ingredients")
      expect(recipe).toHaveProperty("instructions")
      expect(recipe).toHaveProperty("totalKcal")
      expect(recipe).toHaveProperty("servings")

      // Verify ingredients structure
      expect(Array.isArray(recipe.ingredients)).toBeTruthy()
      expect(recipe.ingredients.length).toBeGreaterThan(0)
      
      const firstIngredient = recipe.ingredients[0]
      expect(firstIngredient).toHaveProperty("name")
      expect(firstIngredient).toHaveProperty("quantity")
      expect(firstIngredient).toHaveProperty("unit")

      // Verify instructions structure
      expect(Array.isArray(recipe.instructions)).toBeTruthy()
      expect(recipe.instructions.length).toBeGreaterThan(0)
      
      const firstInstruction = recipe.instructions[0]
      expect(firstInstruction).toHaveProperty("stepNo")
      expect(firstInstruction).toHaveProperty("text")

      // Verify total calories
      expect(body).toHaveProperty("totalKcal")
      expect(typeof body.totalKcal).toBe("number")
      },
      120_000, // 120 second timeout for GPT-5 generation (can be slow)
    )

    it("should return 400 for invalid date format", async () => {
      expect.hasAssertions()
      
      const response = await server.inject({
        method: "POST",
        url: "/api/meal-plan/generate",
        payload: {
          date: "invalid-date",
        },
      })

      expect(response.statusCode).toBe(400)
    })

    it("should return 401 for unauthenticated user", async () => {
      expect.hasAssertions()
      
      const response = await server.inject({
        method: "POST",
        url: "/api/meal-plan/generate",
        payload: {
          date: "2025-10-15",
        },
      })

      expect(response.statusCode).toBe(401)
    })
  })
})

