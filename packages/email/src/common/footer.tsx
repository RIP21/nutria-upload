import { Link, Section, Text } from "@react-email/components"

export const Footer = () => {
  return (
    <Section className="bg-info-section px-6 py-3">
      <Text className="text-footer-text text-sm leading-3">Nutria.</Text>
      <Text className="text-footer-text text-sm leading-3">
        ul. Rakowicka 22J/12, 31-510 Kraków, Poland
      </Text>
      <Link
        className="text-primary text-sm underline"
        href="https://nutria.dev"
      >
        Website
      </Link>
      <Link className="text-primary text-sm"> • </Link>
      <Link
        className="text-primary text-sm underline"
        href="https://twitter.com/nutriadev"
      >
        X
      </Link>
    </Section>
  )
}
