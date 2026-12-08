import * as amqp from "amqplib";
import type { QueuedEmailPayload } from "@/domain/services/email-queue.interface";
import { NodemailerEmailSender } from "@/infrastructure/messaging/nodemailer-email.sender";

export class AmqpsEmailConsumer {
  private connection: amqp.ChannelModel | null = null;
  private channel: amqp.Channel | null = null;

  constructor(private readonly emailSender: NodemailerEmailSender) {}

  async start(): Promise<void> {
    const url = process.env.RABBITMQ_URL?.trim();
    if (!url) {
      throw new Error(
        "RABBITMQ_URL is required to start the AMQPS email consumer worker."
      );
    }

    const queueName = process.env.EMAIL_QUEUE_NAME?.trim() || "email_queue";

    this.connection = await amqp.connect(url);
    this.channel = await this.connection.createChannel();
    await this.channel.assertQueue(queueName, { durable: true });
    await this.channel.prefetch(1);

    this.connection.on("error", (err: unknown) => {
      console.error("[EmailWorker] AMQPS connection error:", err);
    });

    this.connection.on("close", () => {
      console.warn("[EmailWorker] AMQPS connection closed.");
    });

    await this.channel.consume(
      queueName,
      async (msg) => {
        if (!msg || !this.channel) return;

        let payload: QueuedEmailPayload;
        try {
          payload = JSON.parse(msg.content.toString()) as QueuedEmailPayload;
        } catch (parseError) {
          console.error(
            "[EmailWorker] Discarding malformed email queue message:",
            parseError
          );
          this.channel.nack(msg, false, false);
          return;
        }

        try {
          console.info(`[EmailWorker] Processing email job for ${payload.to}`);
          await this.emailSender.sendMail(
            payload.to,
            payload.subject,
            payload.body
          );
          this.channel.ack(msg);
          console.info(`[EmailWorker] Delivered and acknowledged: ${payload.to}`);
        } catch (sendError) {
          console.error(
            `[EmailWorker] Failed sending email to ${payload.to}, requeuing:`,
            sendError
          );
          this.channel.nack(msg, false, true);
        }
      },
      { noAck: false }
    );

    console.info(`[EmailWorker] Listening on durable queue: ${queueName}`);
  }

  async stop(): Promise<void> {
    try {
      if (this.channel) await this.channel.close();
      if (this.connection) await this.connection.close();
    } finally {
      this.channel = null;
      this.connection = null;
    }
  }
}
