import { queryOptions } from "@tanstack/react-query"
import type { paths } from "@nutria/fastify/api-types"

import { apiClient } from "#lib/api-client.js"

export type DietType =
  paths["/api/diet-types"]["get"]["responses"]["200"]["content"]["application/json"]["dietTypes"][number]

export type Allergen =
  paths["/api/allergens"]["get"]["responses"]["200"]["content"]["application/json"]["allergens"][number]

export type MealType =
  paths["/api/meal-types"]["get"]["responses"]["200"]["content"]["application/json"]["mealTypes"][number]

export type GroceryStore =
  paths["/api/grocery-stores"]["get"]["responses"]["200"]["content"]["application/json"]["groceryStores"][number]

export const dietTypesQueryOptions = () =>
  queryOptions({
    queryKey: ["diet-types"],
    queryFn: async (): Promise<DietType[]> => {
      const response = await apiClient.get<{ dietTypes: DietType[] }>(
        "/api/diet-types",
      )
      return response.data.dietTypes
    },
    staleTime: Infinity, // Constants don't change often
  })

export const allergensQueryOptions = () =>
  queryOptions({
    queryKey: ["allergens"],
    queryFn: async (): Promise<Allergen[]> => {
      const response = await apiClient.get<{ allergens: Allergen[] }>(
        "/api/allergens",
      )
      return response.data.allergens
    },
    staleTime: Infinity,
  })

export const mealTypesQueryOptions = () =>
  queryOptions({
    queryKey: ["meal-types"],
    queryFn: async (): Promise<MealType[]> => {
      const response = await apiClient.get<{ mealTypes: MealType[] }>(
        "/api/meal-types",
      )
      return response.data.mealTypes
    },
    staleTime: Infinity,
  })

export const groceryStoresQueryOptions = () =>
  queryOptions({
    queryKey: ["grocery-stores"],
    queryFn: async (): Promise<GroceryStore[]> => {
      const response = await apiClient.get<{ groceryStores: GroceryStore[] }>(
        "/api/grocery-stores",
      )
      return response.data.groceryStores
    },
    staleTime: Infinity,
  })