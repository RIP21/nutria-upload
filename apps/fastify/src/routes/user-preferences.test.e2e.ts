import { init } from "@paralleldrive/cuid2"
import { eq, sql } from "drizzle-orm"
import { afterAll, assert, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { createContainer } from "#container.js"
import type { Db } from "#persistence/index.js"
import * as schema from "#persistence/schema.js"
import { createTestContainer } from "#test-container.js"
import type { paths } from "#types/openapi.js"
import { createWebserver } from "#webserver.js"

const cuid = init()

describe("user Preferences API", () => {
  let server: Awaited<ReturnType<typeof createWebserver>>
  let testUserId: string
  let db: Db

  beforeAll(async () => {
    const testContainer = createTestContainer()
    db = testContainer.db
    const { logger, appConfig } = testContainer
    const container = await createContainer({ logger, appConfig })
    server = createWebserver({ logger, appConfig, diContainer: container })
    await server.ready()
  })

  beforeEach(async () => {
    // Clean up test data - using DELETE instead of TRUNCATE to avoid deadlocks
    await db.execute(sql`DELETE FROM app_user`)

    // Create test user
    const [user] = await db
      .insert(schema.appUser)
      .values({
        email: `test-${cuid()}@example.com`,
        fullName: "Test User",
        timezone: "Europe/Warsaw",
      })
      .returning()
    assert(user, "Failed to create test user")
    testUserId = user.id
  })

  afterAll(async () => {
    await server.close()
  })

  describe("gET /api/user/preferences", () => {
    it("returns default preferences for new user", async () => {
      expect.assertions(2)
      // when
      const response = await server.inject({
        method: "GET",
        url: `/api/user/preferences?userId=${testUserId}`,
      })

      // then
      expect(response.statusCode).toBe(200)
      const body = JSON.parse(
        response.body,
      ) as paths["/api/user/preferences"]["get"]["responses"]["200"]["content"]["application/json"]
      //
      // eslint-disable-next-line vitest/prefer-strict-equal -- expected
      expect(body).toEqual({
        kcalTarget: null,
        notes: null,
        dietTypeIds: [],
        allergenIds: [],
        enabledMealTypeIds: [],
        updatedAt: expect.any(String),
      })
    })

    it("returns user preferences when they exist", async () => {
      expect.assertions(5)
      // given - create preferences
      await db.insert(schema.userPreferences).values({
        userId: testUserId,
        kcalTarget: 2000,
        notes: "Test notes",
        updatedAt: new Date(),
      })

      // Insert some diet types and allergens for reference
      const [dietType1] = await db
        .insert(schema.dietType)
        .values({ id: 9001, code: `test-diet-${testUserId}`, name: "Test Diet" })
        .returning()
      assert(dietType1, "Failed to create test diet type")
      await db.insert(schema.userDietType).values({
        userId: testUserId,
        dietTypeId: dietType1.id,
      })

      // when
      const response = await server.inject({
        method: "GET",
        url: `/api/user/preferences?userId=${testUserId}`,
      })

      // then
      expect(response.statusCode).toBe(200)
      const body = JSON.parse(
        response.body,
      ) as paths["/api/user/preferences"]["get"]["responses"]["200"]["content"]["application/json"]
      expect(body.kcalTarget).toBe(2000)
      expect(body.notes).toBe("Test notes")
      expect(body.dietTypeIds).toContain(9001)
      expect(body.updatedAt).toBeDefined()
    })

    it("returns 400 for invalid userId format", async () => {
      expect.assertions(1)
      // when
      const response = await server.inject({
        method: "GET",
        url: "/api/user/preferences?userId=invalid-uuid",
      })

      // then
      expect(response.statusCode).toBe(400)
    })
  })

  describe("pOST /api/user/preferences", () => {
    it("creates new preferences for user", async () => {
      expect.assertions(5)
      // when
      const response = await server.inject({
        method: "POST",
        url: "/api/user/preferences",
        payload: {
          userId: testUserId,
          kcalTarget: 2500,
          notes: "My fitness goals",
        },
      })

      // then
      expect(response.statusCode).toBe(200)
      const body = JSON.parse(
        response.body,
      ) as paths["/api/user/preferences"]["post"]["responses"]["200"]["content"]["application/json"]
      expect(body.success).toBeTruthy()
      expect(body.message).toBe("Preferences updated successfully")

      // Verify in database
      const prefs = await db.query.userPreferences.findFirst({
        where: (userPreferences, { eq }) => eq(userPreferences.userId, testUserId),
      })
      expect(prefs?.kcalTarget).toBe(2500)
      expect(prefs?.notes).toBe("My fitness goals")
    })

    it("updates existing preferences", async () => {
      expect.assertions(3)
      // given - create initial preferences
      await db.insert(schema.userPreferences).values({
        userId: testUserId,
        kcalTarget: 2000,
        notes: "Old notes",
        updatedAt: new Date(),
      })

      // when
      const response = await server.inject({
        method: "POST",
        url: "/api/user/preferences",
        payload: {
          userId: testUserId,
          kcalTarget: 2200,
          notes: "Updated notes",
        },
      })

      // then
      expect(response.statusCode).toBe(200)

      // Verify update
      const prefs = await db.query.userPreferences.findFirst({
        where: (userPreferences, { eq }) => eq(userPreferences.userId, testUserId),
      })
      expect(prefs?.kcalTarget).toBe(2200)
      expect(prefs?.notes).toBe("Updated notes")
    })

    it("updates diet type selections", async () => {
      expect.assertions(3)
      // given - create diet types
      await db.insert(schema.dietType).values([
        { id: 9002, code: `test-diet-1-${testUserId}`, name: "Diet 1" },
        { id: 9003, code: `test-diet-2-${testUserId}`, name: "Diet 2" },
      ])

      // when
      const response = await server.inject({
        method: "POST",
        url: "/api/user/preferences",
        payload: {
          userId: testUserId,
          dietTypeIds: [9002, 9003],
        },
      })

      // then
      expect(response.statusCode).toBe(200)

      // Verify
      const dietTypes = await db
        .select()
        .from(schema.userDietType)
        .where(eq(schema.userDietType.userId, testUserId))
      expect(dietTypes).toHaveLength(2)
      // eslint-disable-next-line vitest/prefer-strict-equal -- expected
      expect(dietTypes.map((dt) => dt.dietTypeId)).toEqual(
        expect.arrayContaining([9002, 9003]),
      )
    })

    it("updates allergen selections", async () => {
      expect.assertions(3)
      // given - create allergens
      await db.insert(schema.allergen).values([
        { id: 9004, code: `test-allergen-1-${testUserId}`, name: "Allergen 1" },
        { id: 9005, code: `test-allergen-2-${testUserId}`, name: "Allergen 2" },
      ])

      // when
      const response = await server.inject({
        method: "POST",
        url: "/api/user/preferences",
        payload: {
          userId: testUserId,
          allergenIds: [9004],
        },
      })

      // then
      expect(response.statusCode).toBe(200)

      // Verify
      const allergens = await db
        .select()
        .from(schema.userAllergen)
        .where(eq(schema.userAllergen.userId, testUserId))
      expect(allergens).toHaveLength(1)
      expect(allergens[0]?.allergenId).toBe(9004)
    })

    it("updates enabled meal types", async () => {
      expect.assertions(3)
      // given - create meal types
      await db.insert(schema.mealType).values([
        {
          id: 9006,
          code: `test-meal-1-${testUserId}`,
          displayName: "Meal 1",
          sortOrder: 101,
        },
        {
          id: 9007,
          code: `test-meal-2-${testUserId}`,
          displayName: "Meal 2",
          sortOrder: 102,
        },
      ])

      // when
      const response = await server.inject({
        method: "POST",
        url: "/api/user/preferences",
        payload: {
          userId: testUserId,
          enabledMealTypeIds: [9006, 9007],
        },
      })

      // then
      expect(response.statusCode).toBe(200)

      // Verify
      const mealPrefs = await db
        .select()
        .from(schema.userMealPreference)
        .where(eq(schema.userMealPreference.userId, testUserId))
      expect(mealPrefs).toHaveLength(2)
      expect(mealPrefs.every((mp) => mp.enabled)).toBeTruthy()
    })

    it("replaces diet types when updated", async () => {
      expect.assertions(3)
      // given - create diet types and initial selection
      await db.insert(schema.dietType).values([
        { id: 9008, code: `test-diet-a-${testUserId}`, name: "Diet A" },
        { id: 9009, code: `test-diet-b-${testUserId}`, name: "Diet B" },
      ])

      await db.insert(schema.userDietType).values({
        userId: testUserId,
        dietTypeId: 9008,
      })

      // when - update to different diet type
      const response = await server.inject({
        method: "POST",
        url: "/api/user/preferences",
        payload: {
          userId: testUserId,
          dietTypeIds: [9009],
        },
      })

      // then
      expect(response.statusCode).toBe(200)

      // Verify old is removed and new is added
      const dietTypes = await db
        .select()
        .from(schema.userDietType)
        .where(eq(schema.userDietType.userId, testUserId))
      expect(dietTypes).toHaveLength(1)
      expect(dietTypes[0]?.dietTypeId).toBe(9009)
    })

    it("returns 400 for non-existent user", async () => {
      expect.assertions(2)
      // when
      const response = await server.inject({
        method: "POST",
        url: "/api/user/preferences",
        payload: {
          userId: "00000000-0000-0000-0000-000000000000",
          kcalTarget: 2000,
        },
      })

      // then
      expect(response.statusCode).toBe(400)
      const body = JSON.parse(
        response.body,
      ) as paths["/api/user/preferences"]["post"]["responses"]["400"]["content"]["application/json"]
      expect(body.error).toBeDefined()
    })

    it("validates kcalTarget as positive integer", async () => {
      expect.assertions(1)
      // when
      const response = await server.inject({
        method: "POST",
        url: "/api/user/preferences",
        payload: {
          userId: testUserId,
          kcalTarget: -100,
        },
      })

      // then
      expect(response.statusCode).toBe(400)
    })
  })
})
