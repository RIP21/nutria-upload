import {
  Body,
  Container,
  Head,
  Html,
  Preview,
  Section,
  Tailwind,
} from "@react-email/components"
import * as React from "react"

import { Footer } from "./footer.js"
import { Help } from "./help.js"
import { Hr } from "./hr.js"

// import { Logo } from "./logo.js"

interface TemplateEmailProps {
  previewText: string
  children?: React.ReactNode
}

export const EmailTemplate = ({ previewText, children }: TemplateEmailProps) => (
  <Html>
    <Head>
      <link
        rel="preconnect"
        href="https://fonts.googleapis.com"
      />
      <link
        rel="preconnect"
        href="https://fonts.gstatic.com"
        crossOrigin=""
      />
      <link
        href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700;800&display=swap"
        rel="stylesheet"
      />
    </Head>
    <Preview>{previewText}</Preview>
    <Tailwind
      config={{
        theme: {
          extend: {
            colors: {
              primary: "#ff760a",
              hr: "#e6ebf1",
              body: "#f6f9fc",
              text: "#404047",
              "info-section": "#fafafa",
              "footer-text": "#73737a",
            },
            fontFamily: {
              sans: [
                "Inter",
                "-apple-system",
                "BlinkMacSystemFont",
                "Segoe UI",
                "Roboto",
                "Helvetica Neue",
                "Ubuntu",
                "sans-serif",
              ],
            },
          },
        },
      }}
    >
      <Body className="bg-body font-sans">
        <Container className="mx-auto my-0 bg-white pt-5">
          <Section className="px-6">
            {/*<Logo />*/}
            {children}
            <Help />
            <Hr />
          </Section>
          <Footer />
        </Container>
      </Body>
    </Tailwind>
  </Html>
)
