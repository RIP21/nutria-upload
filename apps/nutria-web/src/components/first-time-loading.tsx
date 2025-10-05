import { Loader2 } from "lucide-react"
import { useEffect, useState } from "react"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "#components/ui/card.js"

const loadingTips = [
  "Your personalized meal plans are being prepared...",
  "We're analyzing your preferences to create the perfect meals...",
  "Setting up your meal calendar...",
  "Almost ready! Finalizing your meal plans...",
]

export function FirstTimeLoading() {
  const [tipIndex, setTipIndex] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setTipIndex((prev) => (prev + 1) % loadingTips.length)
    }, 3000)

    return () => clearInterval(interval)
  }, [])

  return (
    <div className="flex min-h-[calc(100svh-3.5rem)] w-full items-center justify-center p-6">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <CardTitle className="text-2xl">Welcome to Nutria! 🎉</CardTitle>
          <CardDescription>
            We're setting everything up for you
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-6 py-8">
          <Loader2 className="size-16 animate-spin text-primary" />
          <p className="text-muted-foreground text-sm animate-pulse transition-opacity">
            {loadingTips[tipIndex]}
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

