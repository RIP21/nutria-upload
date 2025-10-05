import type { TextProps } from "@react-email/components"
import { Text } from "@react-email/components"

import { cn } from "../utils/tw.js"

interface HeaderProps extends TextProps {}

export const Header = (props: HeaderProps) => {
  return (
    <Text
      {...props}
      className={cn("text-text text-3xl font-bold", props.className)}
    />
  )
}
