/* eslint-disable vitest/prefer-expect-assertions -- e2e tests focus on integration behavior */

import { afterAll, beforeAll, describe, expect, it } from "vitest"

import { createContainer } from "#container.js"
import { createTestContainer } from "#test-container.js"
import { createWebserver } from "#webserver.js"

describe("grocery search routes", () => {
  let server: Awaited<ReturnType<typeof createWebserver>>

  beforeAll(async () => {
    const testContainer = createTestContainer()
    const { logger, appConfig } = testContainer
    const container = await createContainer({ logger, appConfig })
    server = createWebserver({ logger, appConfig, diContainer: container })
    await server.ready()
  })

  afterAll(async () => {
    await server.close()
  })

  it("should search for products and return results", async () => {
    const response = await server.inject({
      method: "GET",
      url: "/api/grocery/search?q=mleko",
    })

    expect(response.statusCode).toBe(200)
    const body = JSON.parse(response.body) as {
      query: string
      products: {
        name: string
        brand?: string
        price?: number
        url: string
      }[]
      totalResults: number
    }

    expect(body.query).toBe("mleko")
    expect(body.products).toBeInstanceOf(Array)
    expect(body.totalResults).toBeGreaterThan(0)

    // Verify product structure
    expect(body.products.length).toBeGreaterThan(0)
    const firstProduct = body.products[0]
    expect(firstProduct).toBeDefined()
    expect(firstProduct?.url).toMatch(/^https:\/\/home\.biedronka\.pl\//)
    expect(firstProduct?.name).toBeDefined()
    expect(typeof firstProduct?.name).toBe("string")
  })

  it("should handle empty search query", async () => {
    const response = await server.inject({
      method: "GET",
      url: "/api/grocery/search?q=",
    })

    // Should return validation error
    expect(response.statusCode).toBe(400)
  })

  it("should handle search with no results gracefully", async () => {
    const response = await server.inject({
      method: "GET",
      url: "/api/grocery/search?q=xyzabc123nonexistent",
    })

    expect(response.statusCode).toBe(200)
    const body = JSON.parse(response.body) as {
      query: string
      products: unknown[]
      totalResults: number
    }

    expect(body.query).toBe("xyzabc123nonexistent")
    expect(body.products).toBeInstanceOf(Array)
    expect(body.totalResults).toBe(0)
  })
})

