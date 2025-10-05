import { Button as Btn } from "@react-email/components"
import * as React from "react"

import { cn } from "../utils/tw.js"

export const Button = (props: React.ComponentProps<typeof Btn>) => {
  return (
    <Btn
      {...props}
      className={cn(
        "bg-primary block w-full rounded-lg p-2 text-center text-base font-bold text-white",
      )}
    />
  )
}
