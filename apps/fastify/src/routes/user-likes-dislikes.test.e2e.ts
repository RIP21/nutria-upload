import { init } from "@paralleldrive/cuid2";
import { sql } from "drizzle-orm";
import { afterAll, assert, beforeAll, beforeEach, describe, expect, it } from "vitest"



import { createContainer } from "#container.js";
import type { Db } from "#persistence/index.js";
import * as schema from "#persistence/schema.js";
import { createTestContainer } from "#test-container.js";
import type { paths } from "#types/openapi.js";
import { createWebserver } from "#webserver.js";





const cuid = init()

describe("user Likes/Dislikes API", () => {
  let server: Awaited<ReturnType<typeof createWebserver>>
  let testUserId: string
  let testIngredientId: string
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
    // Delete in correct order: child tables first (due to foreign keys)
    await db.execute(sql`DELETE FROM app_user`) // This cascades to likes/dislikes
    await db.execute(sql`DELETE FROM ingredient`) // This cascades to ingredient references

    // Create test user
    const [user] = await db
      .insert(schema.appUser)
      .values({
        email: `test-${cuid()}@example.com`,
        fullName: "Test User",
        timezone: "Europe/Warsaw",
      })
      .returning()
    if (!user) {
      throw new Error("Failed to create test user")
    }
    testUserId = user.id

    // Create test ingredient
    const [ingredient] = await db
      .insert(schema.ingredient)
      .values({
        name: `Test Ingredient ${cuid()}`,
      })
      .returning()
    if (!ingredient) {
      throw new Error("Failed to create test ingredient")
    }
    testIngredientId = ingredient.id
  })

  afterAll(async () => {
    await server.close()
  })

  // ============================================================
  // LIKES - INGREDIENTS
  // ============================================================

  describe("gET /api/user/likes/ingredients", () => {
    it("returns empty array when no likes exist", async () => {
      expect.assertions(2)
      // when
      const response = await server.inject({
        method: "GET",
        url: `/api/user/likes/ingredients?userId=${testUserId}`,
      })

      // then
      expect(response.statusCode).toBe(200)
      const body = JSON.parse(
        response.body,
      ) as paths["/api/user/likes/ingredients"]["get"]["responses"]["200"]["content"]["application/json"]
      expect(body.likes).toHaveLength(0)
    })

    it("returns user's liked ingredients", async () => {
      expect.assertions(4)
      // given
      await db.insert(schema.userLikeIngredient).values({
        userId: testUserId,
        ingredientId: testIngredientId,
        contextMealType: 1,
      })

      // when
      const response = await server.inject({
        method: "GET",
        url: `/api/user/likes/ingredients?userId=${testUserId}`,
      })

      // then
      expect(response.statusCode).toBe(200)
      const body = JSON.parse(
        response.body,
      ) as paths["/api/user/likes/ingredients"]["get"]["responses"]["200"]["content"]["application/json"]
      expect(body.likes).toHaveLength(1)
      expect(body.likes[0]).toMatchObject({
        ingredientId: testIngredientId,
        contextMealType: 1,
      })
      expect(body.likes[0]?.ingredientName).toContain("Test Ingredient")
    })
  })

  describe("pOST /api/user/likes/ingredients", () => {
    it("adds a liked ingredient", async () => {
      expect.assertions(6)
      // when
      const response = await server.inject({
        method: "POST",
        url: "/api/user/likes/ingredients",
        payload: {
          userId: testUserId,
          ingredientId: testIngredientId,
          contextMealType: 1, // breakfast - required for primary key
        },
      })

      // then
      expect(response.statusCode).toBe(201)
      const body = JSON.parse(
        response.body,
      ) as paths["/api/user/likes/ingredients"]["post"]["responses"]["201"]["content"]["application/json"]
      expect(body.success).toBeTruthy()
      expect(body.message).toBe("Ingredient like added")

      // Verify in database
      const likes = await db.query.userLikeIngredient.findMany({
        where: (userLikeIngredient, { eq }) => eq(userLikeIngredient.userId, testUserId),
      })
      expect(likes).toHaveLength(1)
      expect(likes[0]?.ingredientId).toBe(testIngredientId)
      expect(likes[0]?.contextMealType).toBe(1)
    })

    it("adds a liked ingredient with meal type context", async () => {
      expect.assertions(2)
      // when
      const response = await server.inject({
        method: "POST",
        url: "/api/user/likes/ingredients",
        payload: {
          userId: testUserId,
          ingredientId: testIngredientId,
          contextMealType: 2,
        },
      })

      // then
      expect(response.statusCode).toBe(201)

      const likes = await db.query.userLikeIngredient.findMany({
        where: (userLikeIngredient, { eq }) => eq(userLikeIngredient.userId, testUserId),
      })
      expect(likes[0]?.contextMealType).toBe(2)
    })
  })

  describe("dELETE /api/user/likes/ingredients", () => {
    it("removes a liked ingredient", async () => {
      expect.assertions(3)
      // given
      await db.insert(schema.userLikeIngredient).values({
        userId: testUserId,
        ingredientId: testIngredientId,
        contextMealType: 1, // breakfast
      })

      // when
      const response = await server.inject({
        method: "DELETE",
        url: "/api/user/likes/ingredients",
        payload: {
          userId: testUserId,
          ingredientId: testIngredientId,
          contextMealType: 1,
        },
      })

      // then
      expect(response.statusCode).toBe(200)
      const body = JSON.parse(
        response.body,
      ) as paths["/api/user/likes/ingredients"]["delete"]["responses"]["200"]["content"]["application/json"]
      expect(body.success).toBeTruthy()

      // Verify deletion
      const likes = await db.query.userLikeIngredient.findMany({
        where: (userLikeIngredient, { eq }) => eq(userLikeIngredient.userId, testUserId),
      })
      expect(likes).toHaveLength(0)
    })

    it("removes a liked ingredient with specific context", async () => {
      expect.assertions(3)
      // given - create likes with different contexts
      await db.insert(schema.userLikeIngredient).values([
        {
          userId: testUserId,
          ingredientId: testIngredientId,
          contextMealType: 1,
        },
        {
          userId: testUserId,
          ingredientId: testIngredientId,
          contextMealType: 2,
        },
      ])

      // when - delete only context 1
      const response = await server.inject({
        method: "DELETE",
        url: "/api/user/likes/ingredients",
        payload: {
          userId: testUserId,
          ingredientId: testIngredientId,
          contextMealType: 1,
        },
      })

      // then
      expect(response.statusCode).toBe(200)

      // Verify only context 2 remains
      const likes = await db.query.userLikeIngredient.findMany({
        where: (userLikeIngredient, { eq }) => eq(userLikeIngredient.userId, testUserId),
      })
      expect(likes).toHaveLength(1)
      expect(likes[0]?.contextMealType).toBe(2)
    })
  })

  // ============================================================
  // DISLIKES - INGREDIENTS
  // ============================================================

  describe("gET /api/user/dislikes/ingredients", () => {
    it("returns user's disliked ingredients", async () => {
      expect.assertions(3)
      // given
      await db.insert(schema.userDislikeIngredient).values({
        userId: testUserId,
        ingredientId: testIngredientId,
        contextMealType: 1, // breakfast
      })

      // when
      const response = await server.inject({
        method: "GET",
        url: `/api/user/dislikes/ingredients?userId=${testUserId}`,
      })

      // then
      expect(response.statusCode).toBe(200)
      const body = JSON.parse(
        response.body,
      ) as paths["/api/user/dislikes/ingredients"]["get"]["responses"]["200"]["content"]["application/json"]
      expect(body.dislikes).toHaveLength(1)
      expect(body.dislikes[0]?.ingredientId).toBe(testIngredientId)
    })
  })

  describe("pOST /api/user/dislikes/ingredients", () => {
    it("adds a disliked ingredient", async () => {
      expect.assertions(2)
      // when
      const response = await server.inject({
        method: "POST",
        url: "/api/user/dislikes/ingredients",
        payload: {
          userId: testUserId,
          ingredientId: testIngredientId,
          contextMealType: 1, // breakfast - required for primary key
        },
      })

      // then
      expect(response.statusCode).toBe(201)
      const body = JSON.parse(
        response.body,
      ) as paths["/api/user/dislikes/ingredients"]["post"]["responses"]["201"]["content"]["application/json"]
      expect(body.success).toBeTruthy()
    })
  })

  describe("dELETE /api/user/dislikes/ingredients", () => {
    it("removes a disliked ingredient", async () => {
      expect.assertions(2)
      // given
      await db.insert(schema.userDislikeIngredient).values({
        userId: testUserId,
        ingredientId: testIngredientId,
        contextMealType: 1, // breakfast
      })

      // when
      const response = await server.inject({
        method: "DELETE",
        url: "/api/user/dislikes/ingredients",
        payload: {
          userId: testUserId,
          ingredientId: testIngredientId,
          contextMealType: 1,
        },
      })

      // then
      expect(response.statusCode).toBe(200)

      const dislikes = await db.query.userDislikeIngredient.findMany({
        where: (userDislikeIngredient, { eq }) =>
          eq(userDislikeIngredient.userId, testUserId),
      })
      expect(dislikes).toHaveLength(0)
    })
  })

  // ============================================================
  // LIKES - TEXT
  // ============================================================

  describe("gET /api/user/likes/text", () => {
    it("returns empty array when no text likes exist", async () => {
      expect.assertions(2)
      // when
      const response = await server.inject({
        method: "GET",
        url: `/api/user/likes/text?userId=${testUserId}`,
      })

      // then
      expect(response.statusCode).toBe(200)
      const body = JSON.parse(
        response.body,
      ) as paths["/api/user/likes/text"]["get"]["responses"]["200"]["content"]["application/json"]
      expect(body.likes).toHaveLength(0)
    })

    it("returns user's text likes", async () => {
      expect.assertions(4)
      // given
      await db.insert(schema.userLikeText).values({
        userId: testUserId,
        text: "spicy food",
        contextMealType: 2, // second_breakfast
      })

      // when
      const response = await server.inject({
        method: "GET",
        url: `/api/user/likes/text?userId=${testUserId}`,
      })

      // then
      expect(response.statusCode).toBe(200)
      const body = JSON.parse(
        response.body,
      ) as paths["/api/user/likes/text"]["get"]["responses"]["200"]["content"]["application/json"]
      expect(body.likes).toHaveLength(1)
      expect(body.likes[0]).toMatchObject({
        text: "spicy food",
        contextMealType: 2,
      })
      expect(body.likes[0]).toHaveProperty("id")
    })
  })

  describe("pOST /api/user/likes/text", () => {
    it("adds a text like", async () => {
      expect.assertions(8)
      // when
      const response = await server.inject({
        method: "POST",
        url: "/api/user/likes/text",
        payload: {
          userId: testUserId,
          text: "grilled dishes",
          contextMealType: 3, // lunch
        },
      })

      // then
      expect(response.statusCode).toBe(201)
      const body = JSON.parse(
        response.body,
      ) as paths["/api/user/likes/text"]["post"]["responses"]["201"]["content"]["application/json"]
      expect(body.success).toBeTruthy()
      expect(body.message).toBe("Text like added")
      expect(body.id).toBeDefined()
      expect(typeof body.id).toBe("string")

      // Verify in database
      const likes = await db.query.userLikeText.findMany({
        where: (userLikeText, { eq }) => eq(userLikeText.userId, testUserId),
      })
      expect(likes).toHaveLength(1)
      expect(likes[0]?.text).toBe("grilled dishes")
      expect(likes[0]?.contextMealType).toBe(3)
    })

    it("validates text length", async () => {
      expect.assertions(1)
      // when - text too long
      const response = await server.inject({
        method: "POST",
        url: "/api/user/likes/text",
        payload: {
          userId: testUserId,
          text: "a".repeat(501),
        },
      })

      // then
      expect(response.statusCode).toBe(400)
    })

    it("validates text is not empty", async () => {
      expect.assertions(1)
      // when
      const response = await server.inject({
        method: "POST",
        url: "/api/user/likes/text",
        payload: {
          userId: testUserId,
          text: "",
        },
      })

      // then
      expect(response.statusCode).toBe(400)
    })
  })

  describe("dELETE /api/user/likes/text/:id", () => {
    it("removes a text like by id", async () => {
      expect.assertions(3)
      // given
      const [like] = await db
        .insert(schema.userLikeText)
        .values({
          userId: testUserId,
          text: "sweet treats",
          contextMealType: null, // null is OK for text likes/dislikes (not part of PK)
        })
        .returning()

      assert(like, "Failed to create test text like")
      // when
      const response = await server.inject({
        method: "DELETE",
        url: `/api/user/likes/text/${like.id}`,
      })

      // then
      expect(response.statusCode).toBe(200)
      const body = JSON.parse(
        response.body,
      ) as paths["/api/user/likes/text/{id}"]["delete"]["responses"]["200"]["content"]["application/json"]
      expect(body.success).toBeTruthy()

      // Verify deletion
      const likes = await db.query.userLikeText.findMany({
        where: (userLikeText, { eq }) => eq(userLikeText.id, like.id),
      })
      expect(likes).toHaveLength(0)
    })

    it("returns 400 for invalid UUID", async () => {
      expect.assertions(1)
      // when
      const response = await server.inject({
        method: "DELETE",
        url: "/api/user/likes/text/invalid-uuid",
      })

      // then
      expect(response.statusCode).toBe(400)
    })
  })

  // ============================================================
  // DISLIKES - TEXT
  // ============================================================

  describe("gET /api/user/dislikes/text", () => {
    it("returns user's text dislikes", async () => {
      expect.assertions(3)
      // given
      await db.insert(schema.userDislikeText).values({
        userId: testUserId,
        text: "bitter flavors",
        contextMealType: null, // null is OK for text likes/dislikes (not part of PK)
      })

      // when
      const response = await server.inject({
        method: "GET",
        url: `/api/user/dislikes/text?userId=${testUserId}`,
      })

      // then
      expect(response.statusCode).toBe(200)
      const body = JSON.parse(
        response.body,
      ) as paths["/api/user/dislikes/text"]["get"]["responses"]["200"]["content"]["application/json"]
      expect(body.dislikes).toHaveLength(1)
      expect(body.dislikes[0]?.text).toBe("bitter flavors")
    })
  })

  describe("pOST /api/user/dislikes/text", () => {
    it("adds a text dislike", async () => {
      expect.assertions(5)
      // when
      const response = await server.inject({
        method: "POST",
        url: "/api/user/dislikes/text",
        payload: {
          userId: testUserId,
          text: "overly salty food",
        },
      })

      // then
      expect(response.statusCode).toBe(201)
      const body = JSON.parse(
        response.body,
      ) as paths["/api/user/dislikes/text"]["post"]["responses"]["201"]["content"]["application/json"]
      expect(body.success).toBeTruthy()
      expect(body.id).toBeDefined()

      // Verify
      const dislikes = await db.query.userDislikeText.findMany({
        where: (userDislikeText, { eq }) => eq(userDislikeText.userId, testUserId),
      })
      expect(dislikes).toHaveLength(1)
      expect(dislikes[0]?.text).toBe("overly salty food")
    })
  })

  describe("dELETE /api/user/dislikes/text/:id", () => {
    it("removes a text dislike by id", async () => {
      expect.assertions(2)
      // given
      const [dislike] = await db
        .insert(schema.userDislikeText)
        .values({
          userId: testUserId,
          text: "mushy textures",
          contextMealType: null, // null is OK for text likes/dislikes (not part of PK)
        })
        .returning()
      assert(dislike, "Failed to create test text dislike")
      // when
      const response = await server.inject({
        method: "DELETE",
        url: `/api/user/dislikes/text/${dislike.id}`,
      })

      // then
      expect(response.statusCode).toBe(200)

      const dislikes = await db.query.userDislikeText.findMany({
        where: (userDislikeText, { eq }) => eq(userDislikeText.id, dislike.id),
      })
      expect(dislikes).toHaveLength(0)
    })
  })
})
