import { afterAll, assert, beforeAll, describe, expect, it } from "vitest"

import { createContainer } from "#container.js"
import { createTestContainer } from "#test-container.js"
import type { paths } from "#types/openapi.js"
import { createWebserver } from "#webserver.js"

describe("constants API", () => {
  let server: Awaited<ReturnType<typeof createWebserver>>

  beforeAll(async () => {
    const { logger, appConfig } = createTestContainer()
    const container = await createContainer({ logger, appConfig })
    server = createWebserver({ logger, appConfig, diContainer: container })
    await server.ready()
  })

  afterAll(async () => {
    await server.close()
  })

  describe("gET /api/diet-types", () => {
    it("returns all diet types", async () => {
      expect.assertions(9)
      // when
      const response = await server.inject({
        method: "GET",
        url: "/api/diet-types",
      })

      // then
      expect(response.statusCode).toBe(200)
      const body = JSON.parse(
        response.body,
      ) as paths["/api/diet-types"]["get"]["responses"]["200"]["content"]["application/json"]
      expect(body).toHaveProperty("dietTypes")
      expect(Array.isArray(body.dietTypes)).toBeTruthy()
      const first = body.dietTypes[0]
      // Verify structure of first item if data exists
      assert(first, "Failed to create test diet type")
      expect(first).toHaveProperty("id")
      expect(first).toHaveProperty("code")
      expect(first).toHaveProperty("name")
      expect(typeof first.id).toBe("number")
      expect(typeof first.code).toBe("string")
      expect(typeof first.name).toBe("string")
    })
  })

  describe("gET /api/allergens", () => {
    it("returns all allergens", async () => {
      expect.assertions(9)
      // when
      const response = await server.inject({
        method: "GET",
        url: "/api/allergens",
      })

      // then
      expect(response.statusCode).toBe(200)
      const body = JSON.parse(
        response.body,
      ) as paths["/api/allergens"]["get"]["responses"]["200"]["content"]["application/json"]
      expect(body).toHaveProperty("allergens")
      expect(Array.isArray(body.allergens)).toBeTruthy()
      const first = body.allergens[0]
      // Verify structure of first item if data exists
      assert(first, "Failed to create test allergen")
      expect(first).toHaveProperty("id")
      expect(first).toHaveProperty("code")
      expect(first).toHaveProperty("name")
      expect(typeof first.id).toBe("number")
      expect(typeof first.code).toBe("string")
      expect(typeof first.name).toBe("string")
    })
  })

  describe("gET /api/meal-types", () => {
    it("returns all meal types ordered by sort_order", async () => {
      expect.hasAssertions()
      // when
      const response = await server.inject({
        method: "GET",
        url: "/api/meal-types",
      })

      // then
      expect(response.statusCode).toBe(200)
      const body = JSON.parse(
        response.body,
      ) as paths["/api/meal-types"]["get"]["responses"]["200"]["content"]["application/json"]
      expect(body).toHaveProperty("mealTypes")
      expect(Array.isArray(body.mealTypes)).toBeTruthy()

      const first = body.mealTypes[0]
      assert(first, "Failed to create test meal type")
      // Verify structure of first item if data exists
      expect(first).toHaveProperty("id")
      expect(first).toHaveProperty("code")
      expect(first).toHaveProperty("displayName")
      expect(first).toHaveProperty("sortOrder")
      expect(typeof first.id).toBe("number")
      expect(typeof first.code).toBe("string")
      expect(typeof first.displayName).toBe("string")
      expect(typeof first.sortOrder).toBe("number")

      // Verify ordering if multiple items exist
      // eslint-disable-next-line vitest/no-conditional-in-test -- it's ok here
      if (body.mealTypes.length > 1) {
        for (let index = 1; index < body.mealTypes.length; index++) {
          // eslint-disable-next-line vitest/no-conditional-expect -- valid here
          expect(body.mealTypes[index]?.sortOrder).toBeGreaterThanOrEqual(
            // @ts-expect-error -- it's test so it's fine
            body.mealTypes[index - 1]?.sortOrder,
          )
        }
      }
    })
  })
})
