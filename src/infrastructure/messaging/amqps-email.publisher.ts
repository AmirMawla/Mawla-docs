import * as amqp from "amqplib";
import type {
  IEmailQueuePublisher,
  QueuedEmailPayload,
} from "@/domain/services/email-queue.interface";
import type { ShareRole } from "@/domain/types";
import {
  getDocumentSharedTemplate,
  getResetPasswordTemplate,
  getWelcomeTemplate,
} from "@/infrastructure/messaging/email-templates";
import { NodemailerEmailSender } from "@/infrastructure/messaging/nodemailer-email.sender";

interface AmqpGlobalState {
  connection: amqp.ChannelModel | null;
  channel: amqp.Channel | null;
  connectingPromise: Promise<amqp.Channel | null> | null;
}

const globalForAmqp = globalThis as unknown as {
  __ajaiaAmqpState?: AmqpGlobalState;
};

function getAmqpState(): AmqpGlobalState {
  if (!globalForAmqp.__ajaiaAmqpState) {
    globalForAmqp.__ajaiaAmqpState = {
      connection: null,
      channel: null,
      connectingPromise: null,
    };
  }
  return globalForAmqp.__ajaiaAmqpState;
}

export class AmqpsEmailPublisher implements IEmailQueuePublisher {
  constructor(private readonly fallbackSender: NodemailerEmailSender) {}

  private getQueueName(): string {
    return process.env.EMAIL_QUEUE_NAME?.trim() || "email_queue";
  }

  private async getChannel(): Promise<amqp.Channel | null> {
    const url = process.env.RABBITMQ_URL?.trim();
    if (!url) {
      return null;
    }

    const state = getAmqpState();
    if (state.channel) {
      return state.channel;
    }

    if (state.connectingPromise) {
      return state.connectingPromise;
    }

    state.connectingPromise = (async () => {
      try {
        const connection = await amqp.connect(url);
        const channel = await connection.createChannel();
        await channel.assertQueue(this.getQueueName(), { durable: true });

        connection.on("error", (err: unknown) => {
          console.error("[AmqpsEmailPublisher] RabbitMQ connection error:", err);
          state.connection = null;
          state.channel = null;
        });

        connection.on("close", () => {
          state.connection = null;
          state.channel = null;
        });

        state.connection = connection;
        state.channel = channel;
        return channel;
      } catch (err) {
        console.error(
          "[AmqpsEmailPublisher] Failed to connect to AMQPS broker, falling back to direct sender:",
          err
        );
        state.connection = null;
        state.channel = null;
        return null;
      } finally {
        state.connectingPromise = null;
      }
    })();

    return state.connectingPromise;
  }

  private async publishOrFallback(payload: QueuedEmailPayload): Promise<void> {
    const queueName = this.getQueueName();
    try {
      const channel = await this.getChannel();
      if (channel) {
        const messageBuffer = Buffer.from(JSON.stringify(payload));
        channel.sendToQueue(queueName, messageBuffer, { persistent: true });
        return;
      }
    } catch (err) {
      console.error(
        `[AmqpsEmailPublisher] Publish to ${queueName} failed, falling back to direct sender:`,
        err
      );
      const state = getAmqpState();
      state.channel = null;
      state.connection = null;
    }

    await this.fallbackSender.sendMail(payload.to, payload.subject, payload.body);
  }

  async publishWelcomeEmail(input: { to: string; name: string }): Promise<void> {
    await this.publishOrFallback({
      to: input.to,
      subject: "Welcome to Ajaia Docs!",
      body: getWelcomeTemplate(input.name),
    });
  }

  async publishPasswordResetEmail(input: {
    to: string;
    resetLink: string;
  }): Promise<void> {
    await this.publishOrFallback({
      to: input.to,
      subject: "Reset Your Password - Ajaia Docs",
      body: getResetPasswordTemplate(input.resetLink),
    });
  }

  async publishDocumentSharedEmail(input: {
    to: string;
    recipientName: string;
    sharedByName: string;
    documentTitle: string;
    documentUrl: string;
    role: ShareRole;
  }): Promise<void> {
    await this.publishOrFallback({
      to: input.to,
      subject: `${input.sharedByName} shared "${input.documentTitle}" with you`,
      body: getDocumentSharedTemplate(input),
    });
  }
}
