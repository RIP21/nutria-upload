import { z } from "zod"
import type { Logger } from "pino"

// Product schema for validation
export const productSchema = z.object({
  name: z.string(),
  brand: z.string().optional(),
  price: z.number().optional(),
  oldPrice: z.number().optional(),
  url: z.string(),
  imageUrl: z.string().optional(),
  available: z.boolean().optional(),
})

export type Product = z.infer<typeof productSchema>

// Search result schema
export const searchResultSchema = z.object({
  query: z.string(),
  products: z.array(productSchema),
  totalResults: z.number(),
})

export type SearchResult = z.infer<typeof searchResultSchema>

export interface GroceryScraperService {
  searchProducts: (query: string, foodOnly?: boolean) => Promise<SearchResult>
}

interface GroceryScraperServiceConfig {
  logger: Logger
}

// Create the grocery scraper service implementation
export const createGroceryScraperService = ({
  logger,
}: GroceryScraperServiceConfig): GroceryScraperService => {
  const BASE_URL = "https://zakupy.auchan.pl"

  return {
    searchProducts: async (
      query: string,
      foodOnly = false,
    ): Promise<SearchResult> => {
      logger.info({ query, foodOnly }, "Searching for products in Auchan")

      try {
        // Construct search URL for Auchan
        const searchUrl = new URL("/search", BASE_URL)
        searchUrl.searchParams.set("text", query)

        // Fetch search results
        // eslint-disable-next-line n/no-unsupported-features/node-builtins -- fetch is available in Node 18+ and our runtime supports it
        const response = await fetch(searchUrl.toString(), {
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            Accept:
              "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
            "Accept-Language": "pl-PL,pl;q=0.9,en;q=0.8",
          },
        })

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`)
        }

        const html = await response.text()

        // Parse products from HTML
        let products = parseProducts(html)

        // Filter for food products only if requested
        if (foodOnly) {
          products = filterFoodProducts(products)
        }

        // Sort by relevance to search query
        products = sortByRelevance(products, query)

        logger.info(
          { query, productCount: products.length, foodOnly },
          "Successfully scraped products",
        )

        return {
          query,
          products,
          totalResults: products.length,
        }
      } catch (error) {
        logger.error({ error, query }, "Error searching for products")
        throw new Error(
          `Failed to search products: ${error instanceof Error ? error.message : "Unknown error"}`,
        )
      }
    },
  }
}

// Helper function to parse products from HTML
function parseProducts(html: string): Product[] {
  const products: Product[] = []

  // Auchan product URL pattern: /products/product-name/product-id
  const urlPattern = /href="(\/products\/[^"]+)"/g
  const urlMatches = [...html.matchAll(urlPattern)]
  const BASE_URL = "https://zakupy.auchan.pl"

  for (const match of urlMatches) {
    const relativeUrl = match[1]
    if (!relativeUrl) continue

    const fullUrl = `${BASE_URL}${relativeUrl}`

    // Get context around this URL to extract product details
    const urlIndex = match.index
    const contextStart = Math.max(0, urlIndex - 1000)
    const contextEnd = Math.min(html.length, urlIndex + 2000)
    const context = html.slice(contextStart, contextEnd)

    // Extract brand - typically in a span or div with class containing "brand" or as first strong text
    // Example patterns: <span class="...brand...">CAMRY</span>
    //                   <strong>BRAND NAME</strong>
    const brandPattern = /<(?:span|div|strong)[^>]*>([A-Z][\d\s&A-Z]{2,20})<\/(?:span|div|strong)>/
    const brandMatch = brandPattern.exec(context)
    const brand = brandMatch?.[1]?.trim()

    // Extract product name from heading (Auchan uses <h3>)
    let name = ""
    
    // Pattern 1: heading tag
    const headingPattern = /<h[1-6][^>]*>([^<]+)<\/h[1-6]>/
    const headingMatch = headingPattern.exec(context)
    if (headingMatch?.[1]) {
      name = headingMatch[1].trim()
    }
    
    // Pattern 2: try link text if no heading found
    if (!name) {
      const linkTextPattern = new RegExp(
        `>${relativeUrl.split("/").pop()?.replaceAll("-", "[^<]{0,200}")}[^<]*<`,
      )
      const linkMatch = context.match(linkTextPattern)
      if (linkMatch) {
        // Extract text between > and <
        const textMatch = />([^<]{5,200})</.exec(context)
        if (textMatch?.[1]) {
          name = textMatch[1].trim()
        }
      }
    }

    // Clean up name - remove brand if it's at the start
    if (brand && name.startsWith(brand)) {
      name = name.slice(brand.length).trim()
    }

    // Remove HTML entities and normalize whitespace
    name = name
      .replaceAll("&nbsp;", " ")
      .replaceAll("&amp;", "&")
      .replaceAll("&quot;", '"')
      .replaceAll("&#39;", "'")
      .replaceAll(/\s+/g, " ")
      .trim()

    // Extract price - Auchan format: "16,50 zł"
    let price: number | undefined
    
    // Pattern 1: Standard format with comma
    const pricePattern1 = />(\d{1,4}),(\d{2})\s*zł</i
    const priceMatch1 = pricePattern1.exec(context)
    if (priceMatch1) {
      price = Number.parseFloat(`${priceMatch1[1]}.${priceMatch1[2]}`)
    }
    
    // Pattern 2: Price with "Cena" label
    if (!price) {
      const pricePattern2 = /cena[^>]*>(\d{1,4}),(\d{2})\s*zł/i
      const priceMatch2 = pricePattern2.exec(context)
      if (priceMatch2) {
        price = Number.parseFloat(`${priceMatch2[1]}.${priceMatch2[2]}`)
      }
    }

    // Only add product if we have meaningful data
    if (relativeUrl && name && name.length > 3) {
      products.push({
        name,
        brand,
        price,
        url: fullUrl,
        available: true,
      })
    }
  }

  // Remove duplicates based on URL
  const uniqueProducts = [...new Map(products.map((product) => [product.url, product])).values()]

  return uniqueProducts
}

// Helper function to filter out non-food products
function filterFoodProducts(products: Product[]): Product[] {
  // Keywords that indicate NON-FOOD items (appliances, kitchenware, etc.)
  const nonFoodKeywords = [
    // Kitchen appliances
    "spieniacz",
    "ekspres",
    "czajnik",
    "frytkownica",
    "frytownica",
    "mikser",
    "robot",
    "blender",
    "toster",
    "opiekacz",
    "grill",
    "piekarnik",
    "kuchenka",
    "płyta",
    "odkurzacz",
    "pralka",
    "zmywarka",
    // Kitchenware
    "garnki",
    "patelnia",
    "naczynie",
    "talerz",
    "kubek",
    "szklanka",
    "sztućce",
    "nóż",
    "deska do krojenia",
    // Electronics
    "kamera",
    "telefon",
    "laptop",
    "tablet",
    "głośnik",
    "słuchawki",
    // Baby products (non-food)
    "smoczek",
    "butelka do karmienia",
    "pieluszk",
    // Other non-food
    "ręcznik",
    "pościel",
    "poduszka",
    "koc",
    "zabawk",
    "książka",
  ]

  return products.filter((product) => {
    const nameLower = product.name.toLowerCase()

    // Check if product name contains any non-food keywords
    const isNonFood = nonFoodKeywords.some((keyword) =>
      nameLower.includes(keyword),
    )

    return !isNonFood
  })
}

// Helper function to sort products by relevance to search query
function sortByRelevance(products: Product[], query: string): Product[] {
  const queryLower = query.toLowerCase().trim()
  
  // Split query into words for better matching
  const queryWords = queryLower.split(/\s+/)

  // Calculate relevance score for each product
  const productsWithScore = products.map((product) => {
    const nameLower = product.name.toLowerCase()
    let score = 0

    // Exact match (highest priority)
    if (nameLower === queryLower) {
      score = 1000
    }
    // Starts with query (very high priority)
    else if (nameLower.startsWith(queryLower)) {
      score = 500
    }
    // Contains query as whole word
    else if (new RegExp(`\\b${queryLower}\\b`).test(nameLower)) {
      score = 300
    }
    // Contains query anywhere
    else if (nameLower.includes(queryLower)) {
      score = 100
    }
    // Check if any query word matches
    else {
      const matchingWords = queryWords.filter((word) => 
        word.length > 2 && nameLower.includes(word)
      )
      score = matchingWords.length * 50
    }

    // Bonus points if query appears multiple times
    const occurrences = (nameLower.match(new RegExp(queryLower, "g")) || [])
      .length
    score += occurrences * 50

    return { product, score }
  })

  // Filter out products with score below threshold (only keep relevant matches)
  const relevantProducts = productsWithScore.filter((item) => item.score > 0)

  // Sort by score (descending), then by name (ascending) for ties
  relevantProducts.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score
    }
    return a.product.name.localeCompare(b.product.name)
  })

  // Return sorted products without scores
  return relevantProducts.map((item) => item.product)
}

