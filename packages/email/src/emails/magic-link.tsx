import { Button } from "../common/button.js"
import { EmailTemplate } from "../common/email-template.js"
import { Header } from "../common/header.js"
import { Paragraph } from "../common/paragraph.js"

export type MagicLinkProps = {
  email: string
  buttonUrl: string
}

export const MagicLink = ({ email, buttonUrl }: MagicLinkProps) => (
  <EmailTemplate previewText="Login to your account.">
    <Header>Hi {email}</Header>
    <Paragraph>
      Please click the button below to sign in / up. Note that the link expires in 15
      minutes.
    </Paragraph>
    <Button href={buttonUrl}>Login</Button>
  </EmailTemplate>
)

// eslint-disable-next-line import/no-default-export
export default MagicLink
