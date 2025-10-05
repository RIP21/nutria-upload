import { z } from "zod"

import { searchResultSchema } from "#services/grocery-scraper.js"
import type { NutriaFastifyInstance } from "#webserver.js"

const searchQuerySchema = z.object({
  q: z.string().min(1).describe("Search query for grocery products"),
  foodOnly: z
    .string()
    .optional()
    .transform((value) => value === "true")
    .describe("Filter to show only food products (excludes appliances, kitchenware, etc.)"),
})

export const grocerySearchRoutes = async (fastify: NutriaFastifyInstance) => {
  // Search for grocery products
  void fastify.get(
    "/api/grocery/search",
    {
      schema: {
        description:
          "Search for grocery products from Polish supermarkets (currently Auchan). Returns product names, prices, and URLs.",
        tags: ["grocery"],
        querystring: searchQuerySchema,
        response: {
          200: searchResultSchema.describe("Search results with product list"),
          500: z
            .object({
              error: z.string(),
            })
            .describe("Error occurred during search"),
        },
      },
    },
    async (request, reply) => {
      const { groceryScraperService } = request.di
      const { q, foodOnly } = request.query

      try {
        const result = await groceryScraperService.searchProducts(q, foodOnly)
        void reply.status(200).send(result)
      } catch (error) {
        fastify.log.error({ error }, "Failed to search grocery products")
        void reply.status(500).send({
          error:
            error instanceof Error ? error.message : "Failed to search products",
        })
      }
    },
  )
}

