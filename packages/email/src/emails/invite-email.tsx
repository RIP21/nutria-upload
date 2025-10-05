import { Button } from "../common/button.js"
import { EmailTemplate } from "../common/email-template.js"
import { Header } from "../common/header.js"
import { Paragraph } from "../common/paragraph.js"

export type InviteEmailProps = {
  email: string
  organization: string
  buttonUrl: string
}

export const InviteEmail = ({ email, organization, buttonUrl }: InviteEmailProps) => (
  <EmailTemplate previewText="Invite to join organization on Fourel.">
    <Header>Hello, {email}</Header>
    <Paragraph>
      You've been invited to {organization}. Your account has been created and you can now
      log in.
    </Paragraph>
    <Button href={buttonUrl}>Join {organization}</Button>
  </EmailTemplate>
)

// eslint-disable-next-line import/no-default-export
export default InviteEmail
