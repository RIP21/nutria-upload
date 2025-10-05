import type { TextProps } from "@react-email/components"
import { Text } from "@react-email/components"

import { cn } from "../utils/tw.js"

interface ParagraphProps extends TextProps {}

export const Paragraph = (props: ParagraphProps) => {
  return (
    <Text
      {...props}
      className={cn("text-text text-left text-base font-normal", props.className)}
    />
  )
}
