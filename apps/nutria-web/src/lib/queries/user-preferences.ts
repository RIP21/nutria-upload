import { queryOptions } from "@tanstack/react-query"
import type { AxiosError } from "axios"
import type { paths } from "@nutria/fastify/api-types"

import { apiClient } from "#lib/api-client.js"

export type UserPreferences =
  paths["/api/user/preferences"]["get"]["responses"]["200"]["content"]["application/json"]

export type UpdateUserPreferencesInput =
  paths["/api/user/preferences"]["post"]["requestBody"]["content"]["application/json"]

export const userPreferencesQueryOptions = () =>
  queryOptions({
    queryKey: ["user-preferences"],
    queryFn: async (): Promise<UserPreferences | null> => {
      try {
        const response = await apiClient.get<UserPreferences>("/api/user/preferences")
        return response.data
      } catch (error) {
        const axiosError = error as AxiosError
        // Return null for 404 (user has no preferences yet)
        if (axiosError.response?.status === 404) {
          return null
        }
        // Re-throw other errors
        throw error
      }
    },
    retry: false, // Don't retry 404s
  })

export const updateUserPreferences = async (
  input: UpdateUserPreferencesInput,
): Promise<{ success: boolean; message: string }> => {
  const response = await apiClient.post<{ success: boolean; message: string }>(
    "/api/user/preferences",
    input,
  )
  return response.data
}
