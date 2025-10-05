import { render } from "@react-email/render"
import { createTransport, type Transporter } from "nodemailer"
import type SMTPTransport from "nodemailer/lib/smtp-transport/index.js"
import type { Logger } from "pino"

import { EmailTemplates, type EmailService, type SendEmailProps } from "./email.js"

type EmailServiceSmtpConfig = {
  host: string
  port: number
  secure?: boolean
  auth?: {
    user: string
    pass: string
  }
}

export class EmailServiceSmtp implements EmailService {
  private readonly logger: Logger

  private readonly transport: Transporter<SMTPTransport.SentMessageInfo>

  public constructor({
    config,
    logger,
  }: {
    config: EmailServiceSmtpConfig
    logger: Logger
  }) {
    this.logger = logger.child({ scope: EmailServiceSmtp.name })
    this.transport = createTransport(config)
  }

  public async sendEmail({
    from,
    to,
    bcc,
    templateName,
    templateData,
    subject,
  }: SendEmailProps) {
    const html = await render(EmailTemplates[templateName](templateData))

    return new Promise<SMTPTransport.SentMessageInfo>((resolve, reject) =>
      this.transport.sendMail(
        {
          from: from || "Nutria <hello@rip21.me>",
          to,
          subject,
          bcc,
          html,
        },
        (err, info) => {
          if (err) {
            this.logger.error(err, "Error sending email")
            reject(err)
          } else {
            this.logger.info(info, "Email sent")
            resolve(info)
          }
        },
      ),
    )
  }
}
