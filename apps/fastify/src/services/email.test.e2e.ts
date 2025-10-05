import { faker } from "@faker-js/faker"
import { describe, expect, it } from "vitest"

import { createTestContainer } from "#test-container.js"

const { emailService, mailhogApiService } = createTestContainer()

describe("mailService", () => {
  it("sendEmail sends email", async () => {
    expect.assertions(2)
    // given
    const email = faker.internet.email()
    // when
    await emailService.sendEmail({
      to: [email],
      subject: "Test email",
      templateName: "magic-link",
      templateData: {
        email,
        buttonUrl: "https://example.com",
      },
    })
    // then
    const messages = await mailhogApiService.getMessages()
    const message = messages.items.find((m) => m.Raw.To[0] === email)
    expect(messages.count).toBe(1)
    expect(message).toBeDefined()
  })
})
