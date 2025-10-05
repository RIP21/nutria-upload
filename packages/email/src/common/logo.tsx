import { Img, Section } from "@react-email/components"

export const Logo = () => {
  return (
    <Section className="p-5">
      <Img
        className="mx-auto my-0 h-12"
        src="/static/logo.png"
        alt="Nutria Logo"
      />
    </Section>
  )
}
