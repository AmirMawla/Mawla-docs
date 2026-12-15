import { ImageKitStorageService } from "@/infrastructure/media/imagekit-storage.service";
import { AmqpsEmailPublisher } from "@/infrastructure/messaging/amqps-email.publisher";
import { NodemailerEmailSender } from "@/infrastructure/messaging/nodemailer-email.sender";
import { PrismaCollabRepository } from "@/infrastructure/persistence/repositories/prisma-collab.repository";
import { PrismaCommentRepository } from "@/infrastructure/persistence/repositories/prisma-comment.repository";
import { PrismaDocumentImageRepository } from "@/infrastructure/persistence/repositories/prisma-document-image.repository";
import { PrismaDocumentRepository } from "@/infrastructure/persistence/repositories/prisma-document.repository";
import { PrismaFolderRepository } from "@/infrastructure/persistence/repositories/prisma-folder.repository";
import { PrismaHealthRepository } from "@/infrastructure/persistence/repositories/prisma-health.repository";
import { PrismaPasswordResetTokenRepository } from "@/infrastructure/persistence/repositories/prisma-password-reset-token.repository";
import { PrismaPresenceRepository } from "@/infrastructure/persistence/repositories/prisma-presence.repository";
import { PrismaShareRepository } from "@/infrastructure/persistence/repositories/prisma-share.repository";
import { PrismaUserRepository } from "@/infrastructure/persistence/repositories/prisma-user.repository";
import { PrismaVersionRepository } from "@/infrastructure/persistence/repositories/prisma-version.repository";
import { SanitizeHtmlContentSanitizer } from "@/infrastructure/security/sanitize-html.sanitizer";
import { AiAssistantService } from "@/services/ai-assistant.service";
import { AuthService } from "@/services/auth.service";
import { CollabSyncService } from "@/services/collab-sync.service";
import { CollaborationService } from "@/services/collaboration.service";
import { DocumentService } from "@/services/document.service";
import { FolderService } from "@/services/folder.service";
import { HealthService } from "@/services/health.service";
import { ImportService } from "@/services/import.service";
import { MediaService } from "@/services/media.service";
import { DocxFileParser } from "@/services/parsers/docx-file.parser";
import { FileParserRegistry } from "@/services/parsers/file-parser.registry";
import { HtmlFileParser } from "@/services/parsers/html-file.parser";
import { MarkdownFileParser } from "@/services/parsers/markdown-file.parser";
import { PlainTextFileParser } from "@/services/parsers/plain-text-file.parser";
import { ProfileService } from "@/services/profile.service";
import { ShareService } from "@/services/share.service";
import { UserService } from "@/services/user.service";

// Repositories & Security (Infrastructure)
const userRepository = new PrismaUserRepository();
const passwordResetTokenRepository = new PrismaPasswordResetTokenRepository();
const documentRepository = new PrismaDocumentRepository();
const folderRepository = new PrismaFolderRepository();
const documentImageRepository = new PrismaDocumentImageRepository();
const shareRepository = new PrismaShareRepository();
const versionRepository = new PrismaVersionRepository();
const commentRepository = new PrismaCommentRepository();
const presenceRepository = new PrismaPresenceRepository();
const collabRepository = new PrismaCollabRepository();
const healthRepository = new PrismaHealthRepository();
const contentSanitizer = new SanitizeHtmlContentSanitizer();

// Messaging & Media Storage (Infrastructure)
const emailSender = new NodemailerEmailSender();
export const emailQueuePublisher = new AmqpsEmailPublisher(emailSender);
export const imageKitStorage = new ImageKitStorageService();

// Parsers (Strategy Pattern)
const fileParserRegistry = new FileParserRegistry([
  new DocxFileParser(contentSanitizer),
  new HtmlFileParser(contentSanitizer),
  new MarkdownFileParser(contentSanitizer),
  new PlainTextFileParser(),
]);

// Application Services (Dependency Injection)
export const userService = new UserService(userRepository);
export const authService = new AuthService(
  userRepository,
  passwordResetTokenRepository,
  emailQueuePublisher
);
export const profileService = new ProfileService(userRepository, imageKitStorage);
export const mediaService = new MediaService(
  documentRepository,
  documentImageRepository,
  imageKitStorage
);
export const healthService = new HealthService(healthRepository);
export const documentService = new DocumentService(
  documentRepository,
  versionRepository,
  contentSanitizer
);
export const folderService = new FolderService(folderRepository);
export const shareService = new ShareService(
  documentRepository,
  shareRepository,
  userRepository,
  emailQueuePublisher
);
export const importService = new ImportService(
  fileParserRegistry,
  documentService
);
export const collaborationService = new CollaborationService(
  documentRepository,
  commentRepository,
  presenceRepository
);
export const collabSyncService = new CollabSyncService(
  documentRepository,
  collabRepository
);
export const aiAssistantService = new AiAssistantService(contentSanitizer);
