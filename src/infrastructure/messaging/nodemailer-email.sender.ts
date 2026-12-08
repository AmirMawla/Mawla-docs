import nodemailer from "nodemailer";

export class NodemailerEmailSender {
  private transporter: nodemailer.Transporter | null = null;
  private initialized = false;

  private getTransporter(): nodemailer.Transporter | null {
    if (this.initialized) {
      return this.transporter;
    }
    this.initialized = true;

    const host = process.env.SMTP_HOST?.trim();
    const port = Number(process.env.SMTP_PORT) || 587;
    const user = process.env.SMTP_USER?.trim();
    const pass = process.env.SMTP_PASS?.trim();

    if (host && user && pass) {
      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
      });
    } else {
      console.warn(
        "[EmailSender] SMTP environment variables are not fully configured. Running in mock/console log mode."
      );
    }

    return this.transporter;
  }

  async sendMail(to: string, subject: string, html: string): Promise<boolean> {
    const from =
      process.env.SMTP_FROM?.trim() ||
      process.env.EMAIL_FROM?.trim() ||
      '"Ajaia Docs" <no-reply@ajaia.ai>';

    const transporter = this.getTransporter();
    if (transporter) {
      await transporter.sendMail({
        from,
        to,
        subject,
        html,
      });
      return true;
    }

    const preview = html
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 200);

    console.info(
      `[MOCK EMAIL SENT]\nTo: ${to}\nFrom: ${from}\nSubject: ${subject}\n${preview}...`
    );
    return true;
  }
}
