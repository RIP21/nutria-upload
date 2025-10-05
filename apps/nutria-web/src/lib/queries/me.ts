import { queryOptions } from "@tanstack/react-query"
import type { paths } from "@nutria/fastify/api-types"

import { apiClient } from "#lib/api-client.js"

export type AppUser =
  paths["/api/me"]["get"]["responses"]["200"]["content"]["application/json"]

export const meQueryOptions = () =>
  queryOptions({
    queryKey: ["me"],
    queryFn: async (): Promise<AppUser> => {
      const response = await apiClient.get<AppUser>("/api/me")
      return response.data
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    retry: false, // Don't retry if user is not authenticated
  })

export const markUserOnboarded = async (): Promise<void> => {
  await apiClient.post("/api/me/onboard")
}
