import type {
  Allergen,
  DayMealPlan,
  DietType,
  GroceryStore,
  MealType,
  UpdateUserPreferencesBody,
  UserPreferencesResponse,
} from "#lib/types.js"

const BASE = ""

async function http<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const res = await fetch(input, {
    headers: { "Content-Type": "application/json" },
    ...init,
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || `Request failed: ${res.status}`)
  }
  return res.json() as Promise<T>
}

export const api = {
  // Constants
  getDietTypes: () => http<{ dietTypes: DietType[] }>(`${BASE}/api/diet-types`),
  getAllergens: () => http<{ allergens: Allergen[] }>(`${BASE}/api/allergens`),
  getMealTypes: () => http<{ mealTypes: MealType[] }>(`${BASE}/api/meal-types`),
  getGroceryStores: () => http<{ groceryStores: GroceryStore[] }>(`${BASE}/api/grocery-stores`),

  // Preferences
  getUserPreferences: (userId: string) =>
    http<UserPreferencesResponse>(`${BASE}/api/user/preferences?userId=${encodeURIComponent(userId)}`),

  updateUserPreferences: (body: UpdateUserPreferencesBody) =>
    http<{ success: boolean; message: string }>(`${BASE}/api/user/preferences`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  // Meal Plan
  generateMealPlanForDay: (params: { date: string }) =>
    http<DayMealPlan>(`${BASE}/api/meal-plan/generate`, {
      method: "POST",
      body: JSON.stringify(params),
    }),
}

// Simple mocks for when backend is unavailable
export const mocks = {
  dayPlan(): DayMealPlan {
    return {
      totalKcal: 2050,
      notes: "Balanced daily plan",
      meals: [
        {
          mealType: "breakfast",
          recipe: {
            name: "Greek Yogurt Parfait",
            description: "Yogurt with berries and granola",
            totalKcal: 450,
            servings: 1,
            mealType: "breakfast",
            ingredients: [
              { name: "Greek yogurt", quantity: 200, unit: "g", kcalPer100g: 82 },
              { name: "Blueberries", quantity: 80, unit: "g", kcalPer100g: 57 },
              { name: "Granola", quantity: 40, unit: "g", kcalPer100g: 470 },
            ],
            instructions: [
              { stepNo: 1, text: "Layer yogurt, berries, and granola in a bowl." },
            ],
            dietTypes: ["balanced"],
          },
        },
        {
          mealType: "lunch",
          recipe: {
            name: "Chicken Quinoa Bowl",
            totalKcal: 700,
            servings: 1,
            mealType: "lunch",
            ingredients: [
              { name: "Chicken breast", quantity: 150, unit: "g", kcalPer100g: 165 },
              { name: "Quinoa", quantity: 80, unit: "g", kcalPer100g: 368 },
              { name: "Spinach", quantity: 60, unit: "g", kcalPer100g: 23 },
            ],
            instructions: [
              { stepNo: 1, text: "Cook quinoa and grill chicken." },
              { stepNo: 2, text: "Combine with spinach and serve." },
            ],
            dietTypes: ["balanced"],
          },
        },
        {
          mealType: "dinner",
          recipe: {
            name: "Salmon with Veggies",
            totalKcal: 800,
            servings: 1,
            mealType: "dinner",
            ingredients: [
              { name: "Salmon", quantity: 180, unit: "g", kcalPer100g: 208 },
              { name: "Broccoli", quantity: 120, unit: "g", kcalPer100g: 34 },
              { name: "Olive oil", quantity: 10, unit: "g", kcalPer100g: 884 },
            ],
            instructions: [
              { stepNo: 1, text: "Roast salmon and broccoli; drizzle olive oil." },
            ],
            dietTypes: ["balanced"],
          },
        },
      ],
    }
  },
}


