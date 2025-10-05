import type { HrProps } from "@react-email/components"
import { Hr as EmailHr } from "@react-email/components"

import { cn } from "../utils/tw.js"

export const Hr = (props: HrProps) => {
  return (
    <EmailHr
      {...props}
      className={cn("bg-hr mx-0 my-6", props.className)}
    />
  )
}
