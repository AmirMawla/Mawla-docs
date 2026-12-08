import "dotenv/config";
import { AmqpsEmailConsumer } from "../src/infrastructure/messaging/amqps-email.consumer";
import { NodemailerEmailSender } from "../src/infrastructure/messaging/nodemailer-email.sender";

async function main() {
  const emailSender = new NodemailerEmailSender();
  const consumer = new AmqpsEmailConsumer(emailSender);

  const shutdown = async () => {
    console.info("[EmailWorker] Shutting down gracefully...");
    await consumer.stop();
    process.exit(0);
  };

  process.on("SIGINT", () => void shutdown());
  process.on("SIGTERM", () => void shutdown());

  await consumer.start();
}

main().catch((err) => {
  console.error("[EmailWorker] Fatal startup error:", err);
  process.exit(1);
});

