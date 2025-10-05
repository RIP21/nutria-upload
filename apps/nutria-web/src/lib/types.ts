export type DietType = {
  id: number
  code: string
  name: string
}

export type Allergen = {
  id: number
  code: string
  name: string
}

export type MealType = {
  id: number
  code: string
  displayName: string
  sortOrder: number
}

export type GroceryStore = {
  id: number
  code: string
  name: string
  searchUrlPattern: string
}

export type UserPreferencesResponse = {
  kcalTarget: number | null
  notes: string | null
  groceryStoreId: number | null
  dietTypeIds: number[]
  allergenIds: number[]
  enabledMealTypeIds: number[]
  updatedAt: string
}

export type UpdateUserPreferencesBody = {
  kcalTarget?: number
  notes?: string
  groceryStoreId?: number
  dietTypeIds?: number[]
  allergenIds?: number[]
  enabledMealTypeIds?: number[]
}

export type RecipeIngredient = {
  name: string
  searchQuery?: string
  quantity: number
  unit: string
  kcalPer100g?: number
}

export type RecipeInstruction = {
  stepNo: number
  text: string
}

export type Recipe = {
  name: string
  description?: string
  totalKcal?: number
  servings: number
  ingredients: RecipeIngredient[]
  instructions: RecipeInstruction[]
  mealType: string
  dietTypes?: string[]
}

export type Meal = {
  mealType: string
  recipe: Recipe
}

export type DayMealPlan = {
  meals: Meal[]
  totalKcal?: number
  notes?: string
}


