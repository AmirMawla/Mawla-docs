import type { ShareRole } from "@/domain/types";

export interface QueuedEmailPayload {
  to: string;
  subject: string;
  body: string;
}

export interface IEmailQueuePublisher {
  publishWelcomeEmail(input: { to: string; name: string }): Promise<void>;
  publishPasswordResetEmail(input: {
    to: string;
    resetLink: string;
  }): Promise<void>;
  publishDocumentSharedEmail?(input: {
    to: string;
    recipientName: string;
    sharedByName: string;
    documentTitle: string;
    documentUrl: string;
    role: ShareRole;
  }): Promise<void>;
}

