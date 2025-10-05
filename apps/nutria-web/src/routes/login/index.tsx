import { createFileRoute } from "@tanstack/react-router"
import { Mail } from "lucide-react"
import { useState } from "react"

import { Button } from "#components/ui/button.js"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "#components/ui/card.js"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "#components/ui/field.js"
import { Input } from "#components/ui/input.js"
import { authClient } from "#lib/auth-client.js"

export const Route = createFileRoute("/login/")({
  component: RouteComponent,
})

const Layout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">{children}</div>
    </div>
  )
}

function RouteComponent() {
  const [email, setEmail] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    try {
      await authClient.signIn.magicLink({
        email,
        callbackURL: `${window.location.origin}/onboarding`,
      })

      setIsSuccess(true)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to send magic link. Please try again.",
      )
    } finally {
      setIsLoading(false)
    }
  }

  if (isSuccess) {
    return (
      <Layout>
        <div className={"flex flex-col gap-6"}>
          <Card>
            <CardHeader>
              <CardTitle>Check your email</CardTitle>
              <CardDescription>We've sent a magic link to {email}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col items-center gap-4 py-6 text-center">
                <div className="bg-primary/10 rounded-full p-3">
                  <Mail className="text-primary size-6" />
                </div>
                <p className="text-muted-foreground text-sm">
                  Click the link in your email to sign in. The link will expire in 5
                  minutes.
                </p>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setIsSuccess(false)
                    setEmail("")
                  }}
                >
                  Try a different email
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className={"flex flex-col gap-6"}>
        <Card>
          <CardHeader>
            <CardTitle>Sign in to your account</CardTitle>
            <CardDescription>
              Enter your email and we'll send you a magic link to sign in
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit}>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="email">Email</FieldLabel>
                  <Input
                    id="email"
                    type="email"
                    placeholder="m@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    disabled={isLoading}
                  />
                  {error && <FieldError>{error}</FieldError>}
                </Field>
                <Field>
                  <Button
                    type="submit"
                    disabled={isLoading}
                  >
                    {isLoading ? "Sending..." : "Send magic link"}
                  </Button>
                  <FieldDescription className="text-center">
                    Don't have an account? The magic link will create one for you.
                  </FieldDescription>
                </Field>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>
      </div>
    </Layout>
  )
}
