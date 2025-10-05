// Note: We use direct fetch to Groq API instead of Mastra.ai for this service
// Reason: Mastra.ai is excellent for conversational streaming (used in chatbot),
// but for structured JSON generation with Groq's Structured Outputs (json_schema),
// direct API calls to Groq's native API with strict schema enforcement are more reliable.
import { eq, and } from "drizzle-orm"
import { z } from "zod"
import type { Config } from "#config/config.js"
import type { Container } from "#container.js"
import * as schema from "#persistence/schema.js"

// Schema for a single recipe ingredient
const recipeIngredientSchema = z.object({
  name: z.string().describe("The name of the ingredient in English"),
  searchQuery: z.string().describe("The ingredient name in Polish for grocery store search (e.g., jajka, mleko)"),
  quantity: z.number().describe("The quantity of the ingredient"),
  unit: z.string().describe("The unit of measurement (e.g., g, ml, pcs, cups)"),
})

// Schema for a single recipe instruction step
const recipeInstructionSchema = z.object({
  stepNo: z.number().int().positive().describe("The step number"),
  text: z.string().describe("The instruction text for this step"),
})

// Schema for a single recipe
const recipeSchema = z.object({
  name: z.string().describe("The name of the recipe"),
  description: z.string().optional().describe("A brief description of the recipe"),
  totalKcal: z.number().int().optional().describe("Total calories for the entire recipe"),
  servings: z.number().positive().describe("Number of servings this recipe makes"),
  ingredients: z.array(recipeIngredientSchema).describe("List of ingredients"),
  instructions: z.array(recipeInstructionSchema).describe("Step-by-step cooking instructions"),
  mealType: z.string().describe("The meal type this recipe is for (e.g., breakfast, lunch, dinner)"),
  dietTypes: z.array(z.string()).optional().describe("Compatible diet types"),
})

// Schema for a single meal in the plan
const mealSchema = z.object({
  mealType: z.string().describe("The type of meal (e.g., breakfast, lunch, dinner)"),
  recipe: recipeSchema.describe("The recipe for this meal"),
})

// Schema for the complete day meal plan
const dayMealPlanSchema = z.object({
  meals: z.array(mealSchema).describe("All meals for the day"),
  totalKcal: z.number().int().optional().describe("Total calories for the entire day"),
  notes: z.string().optional().describe("Any additional notes about the meal plan"),
})

export type DayMealPlan = z.infer<typeof dayMealPlanSchema>
export type Meal = z.infer<typeof mealSchema>
export type Recipe = z.infer<typeof recipeSchema>

// Define the meal plan service interface
export interface MealPlanService {
  generateDayMealPlan: (userId: string, date: string) => Promise<DayMealPlan>
}

// Helper to fetch user preferences and restrictions
const fetchUserPreferences = async (userId: string, db: Container["db"]) => {
  // Get core preferences
  const prefsResult = await db
    .select()
    .from(schema.userPreferences)
    .where(eq(schema.userPreferences.userId, userId))
  const prefs = prefsResult[0]

  // Get diet types
  const userDietTypes = await db
    .select({
      dietTypeId: schema.userDietType.dietTypeId,
      code: schema.dietType.code,
      name: schema.dietType.name,
    })
    .from(schema.userDietType)
    .innerJoin(schema.dietType, eq(schema.userDietType.dietTypeId, schema.dietType.id))
    .where(eq(schema.userDietType.userId, userId))

  // Get allergens
  const userAllergens = await db
    .select({
      allergenId: schema.userAllergen.allergenId,
      code: schema.allergen.code,
      name: schema.allergen.name,
    })
    .from(schema.userAllergen)
    .innerJoin(schema.allergen, eq(schema.userAllergen.allergenId, schema.allergen.id))
    .where(eq(schema.userAllergen.userId, userId))

  // Get enabled meal preferences
  const mealPrefs = await db
    .select({
      mealTypeId: schema.userMealPreference.mealTypeId,
      enabled: schema.userMealPreference.enabled,
      code: schema.mealType.code,
      displayName: schema.mealType.displayName,
      sortOrder: schema.mealType.sortOrder,
    })
    .from(schema.userMealPreference)
    .innerJoin(schema.mealType, eq(schema.userMealPreference.mealTypeId, schema.mealType.id))
    .where(and(eq(schema.userMealPreference.userId, userId), eq(schema.userMealPreference.enabled, true)))

  // Get liked ingredients
  const likedIngredients = await db
    .select({
      name: schema.ingredient.name,
      contextMealType: schema.userLikeIngredient.contextMealType,
    })
    .from(schema.userLikeIngredient)
    .innerJoin(schema.ingredient, eq(schema.userLikeIngredient.ingredientId, schema.ingredient.id))
    .where(eq(schema.userLikeIngredient.userId, userId))

  // Get disliked ingredients
  const dislikedIngredients = await db
    .select({
      name: schema.ingredient.name,
      contextMealType: schema.userDislikeIngredient.contextMealType,
    })
    .from(schema.userDislikeIngredient)
    .innerJoin(schema.ingredient, eq(schema.userDislikeIngredient.ingredientId, schema.ingredient.id))
    .where(eq(schema.userDislikeIngredient.userId, userId))

  // Get liked text preferences
  const likedTexts = await db
    .select()
    .from(schema.userLikeText)
    .where(eq(schema.userLikeText.userId, userId))

  // Get disliked text preferences
  const dislikedTexts = await db
    .select()
    .from(schema.userDislikeText)
    .where(eq(schema.userDislikeText.userId, userId))

  return {
    kcalTarget: prefs?.kcalTarget ?? null,
    notes: prefs?.notes ?? null,
    dietTypes: userDietTypes,
    allergens: userAllergens,
    enabledMealTypes: mealPrefs,
    likedIngredients,
    dislikedIngredients,
    likedTexts,
    dislikedTexts,
  }
}

// Helper to save meal plan to database
const saveMealPlanToDb = async (parameters: {
  userId: string
  date: string
  dayMealPlan: DayMealPlan
  db: Container["db"]
}) => {
  const { userId, date, dayMealPlan, db } = parameters
  return db.transaction(async (tx) => {
    // Create a new meal plan
    const mealPlanResult = await tx
      .insert(schema.mealPlan)
      .values({
        userId,
        name: `Meal plan for ${date}`,
      })
      .returning()
    const mealPlan = mealPlanResult[0]

    if (!mealPlan) {
      throw new Error("Failed to create meal plan")
    }

    // Create a meal plan day
    const mealPlanDayResult = await tx
      .insert(schema.mealPlanDay)
      .values({
        planId: mealPlan.id,
        dayDate: date,
      })
      .returning()
    const mealPlanDay = mealPlanDayResult[0]

    if (!mealPlanDay) {
      throw new Error("Failed to create meal plan day")
    }

      // Get all meal types to map names to IDs
      const allMealTypes = await tx.select().from(schema.mealType)
      const mealTypeMap = new Map(
        allMealTypes.map((mealType) => [
          // Normalize: lowercase and replace spaces with underscores to match code format
          mealType.displayName.toLowerCase().replaceAll(/\s+/g, "_"),
          mealType.id
        ]),
      )

    // Process each meal in the plan
    for (const meal of dayMealPlan.meals) {
      // First, check if ingredients exist, and create them if not
      const ingredientMap = new Map<string, string>()

      for (const ingredient of meal.recipe.ingredients) {
        // Check if ingredient exists
        const existingIngredientResult = await tx
          .select()
          .from(schema.ingredient)
          .where(eq(schema.ingredient.name, ingredient.name))
        let existingIngredient = existingIngredientResult[0]

        if (!existingIngredient) {
          // Create new ingredient
          const newIngredientResult = await tx
            .insert(schema.ingredient)
            .values({
              name: ingredient.name,
              notes: null,
            })
            .returning()
          existingIngredient = newIngredientResult[0]
        }

        if (existingIngredient) {
          ingredientMap.set(ingredient.name, existingIngredient.id)
        }
      }

      // Create recipe
      const recipeResult = await tx
        .insert(schema.recipe)
        .values({
          name: meal.recipe.name,
          description: meal.recipe.description ?? null,
          totalKcal: meal.recipe.totalKcal ?? null,
          servings: meal.recipe.servings.toString(),
        })
        .returning()
      const recipe = recipeResult[0]

      if (!recipe) {
        throw new Error(`Failed to create recipe: ${meal.recipe.name}`)
      }

      // Add recipe ingredients
      if (meal.recipe.ingredients.length > 0) {
        await tx.insert(schema.recipeIngredient).values(
          meal.recipe.ingredients.map((ingredient) => ({
            recipeId: recipe.id,
            ingredientId: ingredientMap.get(ingredient.name) ?? "",
            quantity: ingredient.quantity.toString(),
            unit: ingredient.unit,
            searchQuery: ingredient.searchQuery,
            notes: null,
          })),
        )
      }

      // Add recipe instructions
      if (meal.recipe.instructions.length > 0) {
        await tx.insert(schema.recipeInstruction).values(
          meal.recipe.instructions.map((instruction) => ({
            recipeId: recipe.id,
            stepNo: instruction.stepNo,
            text: instruction.text,
          })),
        )
      }

      // Link recipe to diet types if provided
      if (meal.recipe.dietTypes && meal.recipe.dietTypes.length > 0) {
        const allDietTypes = await tx.select().from(schema.dietType)
        const dietTypeIds = meal.recipe.dietTypes
          .map((dtName) => {
            const dt = allDietTypes.find(
              (d) => d.name.toLowerCase() === dtName.toLowerCase() || d.code.toLowerCase() === dtName.toLowerCase(),
            )
            return dt?.id
          })
          .filter((id): id is number => id !== undefined)

        if (dietTypeIds.length > 0) {
          await tx.insert(schema.recipeDietType).values(
            dietTypeIds.map((dietTypeId) => ({
              recipeId: recipe.id,
              dietTypeId,
            })),
          )
        }
      }

      // Create meal plan meal entry
      // Normalize meal type name: lowercase and replace spaces with underscores
      const normalizedMealType = meal.mealType.toLowerCase().replaceAll(/\s+/g, "_")
      const mealTypeId = mealTypeMap.get(normalizedMealType)
      if (!mealTypeId) {
        throw new Error(`Unknown meal type: ${meal.mealType} (normalized: ${normalizedMealType})`)
      }

      await tx.insert(schema.mealPlanMeal).values({
        planDayId: mealPlanDay.id,
        mealTypeId,
        recipeId: recipe.id,
        plannedKcal: meal.recipe.totalKcal ?? null,
      })
    }

    return {
      mealPlanId: mealPlan.id,
      mealPlanDayId: mealPlanDay.id,
    }
  })
}

// Create the meal plan service implementation
export const createMealPlanService = (
  config: Config, 
  db: Container["db"]
): MealPlanService => {
  return {
    generateDayMealPlan: async (userId: string, date: string) => {

      // Fetch user preferences
      const preferences = await fetchUserPreferences(userId, db)

      // Build the prompt
      const dietTypesText = preferences.dietTypes.length > 0
        ? preferences.dietTypes.map((dt) => dt.name).join(", ")
        : "balanced"

      const allergensText = preferences.allergens.length > 0
        ? preferences.allergens.map((a) => a.name).join(", ")
        : "none"

      const mealTypesText = preferences.enabledMealTypes.length > 0
        ? preferences.enabledMealTypes.map((mt) => mt.displayName).join(", ")
        : "breakfast, lunch, dinner"

      const likedIngredientsText = preferences.likedIngredients.length > 0
        ? preferences.likedIngredients.map((ingredient) => ingredient.name).join(", ")
        : "none specified"

      const dislikedIngredientsText = preferences.dislikedIngredients.length > 0
        ? preferences.dislikedIngredients.map((ingredient) => ingredient.name).join(", ")
        : "none specified"

      const likedPreferencesText = preferences.likedTexts.length > 0
        ? preferences.likedTexts.map((t) => t.text).join("; ")
        : "none specified"

      const dislikedPreferencesText = preferences.dislikedTexts.length > 0
        ? preferences.dislikedTexts.map((t) => t.text).join("; ")
        : "none specified"

      const prompt = `Generate a UNIQUE and VARIED meal plan specifically for ${date}. 
Create different recipes than you would for other days - be creative and diverse!

**Diet Types:** ${dietTypesText}
**Allergens/Intolerances to AVOID:** ${allergensText}
**Meals to include:** ${mealTypesText}
${preferences.kcalTarget ? `**Daily Calorie Target:** ${preferences.kcalTarget} kcal` : ""}
**Liked Ingredients:** ${likedIngredientsText}
**Disliked Ingredients to AVOID:** ${dislikedIngredientsText}
**Additional Likes:** ${likedPreferencesText}
**Additional Dislikes:** ${dislikedPreferencesText}
${preferences.notes ? `**User Notes:** ${preferences.notes}` : ""}

Requirements:
1. Strictly avoid all allergens and disliked ingredients
2. Align with the specified diet types
3. **CRITICAL: Use ONLY these exact meal types: ${mealTypesText}**
   - Do NOT create, invent, or use any other meal type names
   - Each meal's mealType field MUST match one from the list above EXACTLY (case-insensitive)
   - Generate one meal for each type in the list
4. Prefer liked ingredients when appropriate
5. Provide balanced, nutritious, realistic recipes
6. Include detailed ingredient quantities with units
7. Provide step-by-step cooking instructions
8. Include accurate calorie estimates
9. **CRITICAL LANGUAGE RULES - EVERY INGREDIENT MUST HAVE BOTH FIELDS:**
   - Recipe names, descriptions, and instructions MUST be in **English**
   - EVERY ingredient MUST have TWO name fields:
     * "name" field in **English** (e.g., "milk", "chicken", "onion") 
     * "searchQuery" field in **Polish** (e.g., "mleko", "kurczak", "cebula")
   - NEVER omit the "searchQuery" field - it is REQUIRED for all ingredients
${preferences.kcalTarget ? `10. Total calories should approximate ${preferences.kcalTarget} kcal for the entire day` : ""}

**CRITICAL OUTPUT REQUIREMENTS:**
1. You MUST generate a COMPLETE JSON object for ALL requested meals
2. THE ROOT LEVEL MUST HAVE:
   - "meals" array
   - "totalKcal" number (REQUIRED - sum of all meal calories)
3. EVERY meal MUST have ALL required fields (no missing or undefined values):
   - mealType (string)
   - recipe.name (string)
   - recipe.servings (number)
   - recipe.ingredients (array) - each with name, searchQuery, quantity, unit
   - recipe.instructions (array) - each with stepNo and text
   - recipe.mealType (string)
4. Do NOT truncate or abbreviate the response
5. Ensure the JSON is complete and properly closed with }

IMPORTANT: Only use meal types from this list: ${mealTypesText}
`

      // Hand-crafted strict JSON Schema compatible with Groq Structured Outputs
      // Flattened structure (no nested recipe) due to Groq's max depth limit (≤5)
      // All objects have required fields and additionalProperties: false
      const jsonSchema = {
        type: "object",
        additionalProperties: false,
        properties: {
          meals: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                mealType: { type: "string" },
                name: { type: "string" },
                description: { type: "string" },
                totalKcal: { type: "number" },
                servings: { type: "number" },
                ingredients: {
                  type: "array",
                  items: {
                    type: "object",
                    additionalProperties: false,
                    properties: {
                      name: { type: "string" },
                      searchQuery: { type: "string" },
                      quantity: { type: "number" },
                      unit: { type: "string" },
                    },
                    required: ["name", "searchQuery", "quantity", "unit"],
                  },
                },
                instructions: {
                  type: "array",
                  items: {
                    type: "object",
                    additionalProperties: false,
                    properties: {
                      stepNo: { type: "number" },
                      text: { type: "string" },
                    },
                    required: ["stepNo", "text"],
                  },
                },
              },
              required: ["mealType", "name", "description", "totalKcal", "servings", "ingredients", "instructions"],
            },
          },
          totalKcal: { type: "number" },
        },
        required: ["meals", "totalKcal"],
      } as const

      // Use Groq's Structured Outputs for guaranteed schema compliance
      let apiResponse
      try {
        let lastError: Error | null = null
        for (let attempt = 0; attempt < 3; attempt += 1) {
          // eslint-disable-next-line n/no-unsupported-features/node-builtins -- fetch is available in Node 18+ and our runtime supports it
          const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${config.GROQ_API_KEY}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model: "openai/gpt-oss-120b",
              messages: [
                {
                  role: "system",
                  content: String.raw`You are a meal planning assistant. Generate complete, valid meal plans with all required fields. Output JSON only. Ensure all strings are valid JSON strings (escape internal quotes as \").`
                },
                { role: "user", content: prompt }
              ],
              temperature: 0.9,
              reasoning_effort: "low",
              max_tokens: 4000,
              response_format: {
                type: "json_schema",
                json_schema: {
                  name: "day_meal_plan",
                  schema: jsonSchema,
                  strict: true
                }
              }
            })
          })

          if (response.ok) {
             
            apiResponse = (await response.json())
            // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- Need to check for error property in untyped API response
            if (!apiResponse || (apiResponse as Record<string, unknown>).error) {
              // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion, @typescript-eslint/no-explicit-any -- Logging dynamic error object from API
              lastError = new Error(`Groq error: ${JSON.stringify((apiResponse as any)?.error ?? {})}`)
            } else {
              lastError = null
              break
            }
          } else {
            const errorText = await response.text()
            lastError = new Error(`Groq API error: ${response.status} - ${errorText}`)
            // Retry up to 3 times for schema validation failures
            console.error(`Attempt ${attempt + 1} failed, retrying...`)
          }
        }
        if (lastError) throw lastError
      } catch (error) {
        console.error("Error calling Groq API:", error)
        if (error instanceof Error) {
          throw new Error(`AI generation failed: ${error.message}`)
        }
        throw new Error("AI generation failed with unknown error")
      }

      // Parse and validate the response
      // With Groq Structured Outputs, response strictly conforms to schema
      let parsedJson
      try {
        // Extract content with proper type checking to satisfy linter
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion, @typescript-eslint/no-explicit-any -- Extracting content string from untyped Groq API response structure
        const rawContent = (apiResponse as any)?.choices?.[0]?.message?.content as unknown
        if (!rawContent || typeof rawContent !== "string") {
          throw new Error("No content in AI response")
        }
        const content: string = rawContent
        
        // Log the raw response for debugging
        console.info("Raw AI response (first 1000 chars):", content.slice(0, 1000))

        // Structured Outputs returns pure JSON (no markdown)
         
        parsedJson = JSON.parse(content)
        
        // Log a sample ingredient to verify searchQuery is being generated
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-type-assertion, @typescript-eslint/no-explicit-any -- Accessing nested property from untyped JSON for debugging
        const sampleIngredient = (parsedJson as any)?.meals?.[0]?.recipe?.ingredients?.[0]
        console.info("Sample ingredient from AI:", JSON.stringify(sampleIngredient, null, 2))
      } catch (error) {
        // Extract content for logging with proper type checking
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-type-assertion, @typescript-eslint/no-explicit-any -- Extracting content from untyped API response for error logging
        const rawContentForLog = (apiResponse as any)?.choices?.[0]?.message?.content
        const logContent = typeof rawContentForLog === "string" ? rawContentForLog : "Invalid response type"
        console.error("Failed to parse AI response as JSON:")
        console.error("Content:", logContent)
        console.error("Parse error:", error)
        throw new Error("AI returned invalid JSON format")
      }

      // Normalize flattened meals (from Structured Outputs depth limit) into nested recipe shape expected by Zod
       
      const normalizedParsedJson = (() => {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion, @typescript-eslint/no-explicit-any -- Checking meals array in untyped JSON
        const meals = Array.isArray((parsedJson as any)?.meals) ? (parsedJson as any).meals as unknown[] : []
        const normalizedMeals = meals.map((meal) => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Processing individual meal from untyped JSON
          const m: any = meal
          // If already nested, return as-is
          // eslint-disable-next-line @typescript-eslint/no-unsafe-return -- Returning meal structure, validated by Zod
          if (m?.recipe && typeof m.recipe === "object") return m
          // If flattened (mealType, name, servings, ingredients, instructions at top level), wrap into recipe
           
          if (m?.mealType && m.name && typeof m.servings === "number" && Array.isArray(m.ingredients) && Array.isArray(m.instructions)) {
            return {
              // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- Accessing properties from untyped meal object
              mealType: m.mealType,
              recipe: {
                // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- Accessing properties from untyped meal object
                name: m.name,
                // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- Accessing properties from untyped meal object
                description: typeof m.description === "string" ? m.description : undefined,
                // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- Accessing properties from untyped meal object
                totalKcal: typeof m.totalKcal === "number" ? m.totalKcal : undefined,
                // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- Accessing properties from untyped meal object
                servings: m.servings,
                // Strict requirement: searchQuery must be present
                // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- Accessing properties from untyped meal object
                ingredients: m.ingredients,
                // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- Accessing properties from untyped meal object
                instructions: m.instructions,
                // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- Accessing properties from untyped meal object
                mealType: m.mealType,
                // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- Accessing properties from untyped meal object
                dietTypes: Array.isArray(m.dietTypes) ? m.dietTypes : undefined,
              },
            }
          }
          // eslint-disable-next-line @typescript-eslint/no-unsafe-return -- Returning meal structure, validated by Zod
          return m
        })
        
        // Calculate totalKcal if missing (fallback for AI omission)
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion, @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-assignment -- Accessing totalKcal from untyped JSON
        let totalKcal: number = (parsedJson as any)?.totalKcal
        if (typeof totalKcal !== "number") {
          // Sum up meal calories as fallback
          // eslint-disable-next-line unicorn/no-array-reduce -- Need to sum numeric values from meal objects
          totalKcal = normalizedMeals.reduce((sum: number, meal) => {
            // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- Accessing nested properties from untyped meal object
            const mealKcal = (meal)?.recipe?.totalKcal
             
            return sum + (typeof mealKcal === "number" ? mealKcal : 0)
          }, 0)
          console.warn(`totalKcal was missing from AI response, calculated: ${totalKcal}`)
        }
        
        // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- Building final object for Zod validation
        return { ...(parsedJson as Record<string, unknown>), meals: normalizedMeals, totalKcal }
      })()

      // Validate against Zod schema (should always pass with Structured Outputs)
      const validationResult = dayMealPlanSchema.safeParse(normalizedParsedJson)
      if (!validationResult.success) {
        console.error("⚠️ UNEXPECTED: Structured Outputs validation failed!", validationResult.error)
        console.error("Failed to validate this data:")
        console.error(JSON.stringify(normalizedParsedJson, null, 2))
        console.error("\nValidation errors:", JSON.stringify(validationResult.error.issues, null, 2))
        
        // Check if response was truncated (incomplete meals)
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-type-assertion, @typescript-eslint/no-explicit-any -- Accessing meals count from normalized JSON for error logging
        const mealsCount = (normalizedParsedJson as any)?.meals?.length
        console.error(`Response contains ${mealsCount} meal(s)`)
        
        throw new Error(`Validation failed: ${validationResult.error.message}`)
      }

      const generatedPlan = validationResult.data
      
      // Log validated ingredient to verify searchQuery survived validation
      const firstIngredient = generatedPlan.meals[0]?.recipe.ingredients[0]
      console.info("Validated ingredient:", JSON.stringify(firstIngredient, null, 2))
      console.info(`Successfully generated ${generatedPlan.meals.length} meals for ${date}`)

      // Save to database
      await saveMealPlanToDb({ userId, date, dayMealPlan: generatedPlan, db })

      // Return plan without grocery URLs - frontend will generate them on-the-fly
      // based on user's current selected store
      return generatedPlan
    },
  }
}

