import type { MagicLinkProps } from "@nutria/email"
import { MagicLink } from "@nutria/email"

export type SendEmailTemplateDataMap = {
  "magic-link": MagicLinkProps
}

export const EmailTemplates = {
  "magic-link": MagicLink,
} as const

export type BaseEmailProps = {
  to: string[]
  from?: string
  bcc?: string[]
  subject: string
}

export type RegisterEmailTemplate<T extends keyof SendEmailTemplateDataMap> =
  BaseEmailProps & {
    templateName: T
    templateData: SendEmailTemplateDataMap[T]
  }

export type SendEmailProps = RegisterEmailTemplate<"magic-link">

export interface EmailService {
  sendEmail: (params: SendEmailProps) => Promise<unknown>
}
