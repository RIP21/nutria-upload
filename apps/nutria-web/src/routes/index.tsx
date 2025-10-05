import { createFileRoute, redirect } from "@tanstack/react-router"

import { authClient } from "#lib/auth-client.js"
import { meQueryOptions } from "#lib/queries/me.js"

export const Route = createFileRoute("/")({
  beforeLoad: async ({ context }) => {
    const session = await authClient.getSession()

    // Not logged in - redirect to login
    if (!session.data) {
      throw redirect({
        to: "/login",
      })
    }

    // Logged in - check onboarding status
    const me = await context.queryClient.ensureQueryData(meQueryOptions())

    if (!me.isOnboarded) {
      throw redirect({
        to: "/onboarding",
      })
    }

    // Logged in and onboarded - redirect to dashboard
    throw redirect({
      to: "/dashboard",
    })
  },
})
