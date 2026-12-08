import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AmqpsEmailPublisher } from "@/infrastructure/messaging/amqps-email.publisher";
import type { NodemailerEmailSender } from "@/infrastructure/messaging/nodemailer-email.sender";

const assertQueueMock = vi.fn();
const sendToQueueMock = vi.fn();
const createChannelMock = vi.fn();
const connectMock = vi.fn();

vi.mock("amqplib", () => ({
  connect: (...args: unknown[]) => connectMock(...args),
}));

function resetAmqpGlobal() {
  const g = globalThis as { __ajaiaAmqpState?: unknown };
  delete g.__ajaiaAmqpState;
}

describe("AmqpsEmailPublisher", () => {
  const originalRmqUrl = process.env.RABBITMQ_URL;
  const originalQueueName = process.env.EMAIL_QUEUE_NAME;

  beforeEach(() => {
    resetAmqpGlobal();
    vi.clearAllMocks();
    delete process.env.RABBITMQ_URL;
    delete process.env.EMAIL_QUEUE_NAME;

    assertQueueMock.mockResolvedValue({});
    sendToQueueMock.mockReturnValue(true);
    createChannelMock.mockResolvedValue({
      assertQueue: assertQueueMock,
      sendToQueue: sendToQueueMock,
    });
    connectMock.mockResolvedValue({
      createChannel: createChannelMock,
      on: vi.fn(),
    });
  });

  afterEach(() => {
    resetAmqpGlobal();
    if (originalRmqUrl === undefined) delete process.env.RABBITMQ_URL;
    else process.env.RABBITMQ_URL = originalRmqUrl;

    if (originalQueueName === undefined) delete process.env.EMAIL_QUEUE_NAME;
    else process.env.EMAIL_QUEUE_NAME = originalQueueName;
  });

  it("falls back to direct email sender when RABBITMQ_URL is omitted", async () => {
    const sendMail = vi.fn().mockResolvedValue(true);
    const publisher = new AmqpsEmailPublisher({
      sendMail,
    } as unknown as NodemailerEmailSender);

    await publisher.publishPasswordResetEmail({
      to: "user@ajaia.ai",
      resetLink: "http://localhost:3000/reset-password?token=abc",
    });

    expect(connectMock).not.toHaveBeenCalled();
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(sendMail.mock.calls[0][0]).toBe("user@ajaia.ai");
    expect(sendMail.mock.calls[0][1]).toBe("Reset Your Password - Ajaia Docs");
    expect(sendMail.mock.calls[0][2]).toContain(
      "http://localhost:3000/reset-password?token=abc"
    );
  });

  it("connects via amqps://, asserts durable Elevate queue, and publishes persistent JSON messages", async () => {
    process.env.RABBITMQ_URL = "amqps://user:pass@rmq.example.com/vhost";
    process.env.EMAIL_QUEUE_NAME = "email_queue";

    const sendMail = vi.fn().mockResolvedValue(true);
    const publisher = new AmqpsEmailPublisher({
      sendMail,
    } as unknown as NodemailerEmailSender);

    await publisher.publishWelcomeEmail({
      to: "newuser@ajaia.ai",
      name: "Amir",
    });

    expect(connectMock).toHaveBeenCalledWith(
      "amqps://user:pass@rmq.example.com/vhost"
    );
    expect(assertQueueMock).toHaveBeenCalledWith("email_queue", {
      durable: true,
    });
    expect(sendToQueueMock).toHaveBeenCalledTimes(1);

    const [queueArg, bufferArg, optionsArg] = sendToQueueMock.mock.calls[0];
    expect(queueArg).toBe("email_queue");
    expect(optionsArg).toEqual({ persistent: true });

    const payload = JSON.parse((bufferArg as Buffer).toString("utf8")) as {
      to: string;
      subject: string;
      body: string;
    };
    expect(payload.to).toBe("newuser@ajaia.ai");
    expect(payload.subject).toBe("Welcome to Ajaia Docs!");
    expect(payload.body).toContain("Amir");
    expect(sendMail).not.toHaveBeenCalled();
  });
});
