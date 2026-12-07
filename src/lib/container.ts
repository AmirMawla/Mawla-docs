import { PrismaCommentRepository } from "@/infrastructure/persistence/repositories/prisma-comment.repository";
import { PrismaDocumentRepository } from "@/infrastructure/persistence/repositories/prisma-document.repository";
import { PrismaHealthRepository } from "@/infrastructure/persistence/repositories/prisma-health.repository";
import { PrismaPresenceRepository } from "@/infrastructure/persistence/repositories/prisma-presence.repository";
import { PrismaShareRepository } from "@/infrastructure/persistence/repositories/prisma-share.repository";
import { PrismaUserRepository } from "@/infrastructure/persistence/repositories/prisma-user.repository";
import { PrismaVersionRepository } from "@/infrastructure/persistence/repositories/prisma-version.repository";
import { SanitizeHtmlContentSanitizer } from "@/infrastructure/security/sanitize-html.sanitizer";
import { CollaborationService } from "@/services/collaboration.service";
import { DocumentService } from "@/services/document.service";
import { HealthService } from "@/services/health.service";
import { ImportService } from "@/services/import.service";
import { FileParserRegistry } from "@/services/parsers/file-parser.registry";
import { MarkdownFileParser } from "@/services/parsers/markdown-file.parser";
import { PlainTextFileParser } from "@/services/parsers/plain-text-file.parser";
import { ShareService } from "@/services/share.service";
import { UserService } from "@/services/user.service";

// Repositories & Security (Infrastructure)
const userRepository = new PrismaUserRepository();
const documentRepository = new PrismaDocumentRepository();
const shareRepository = new PrismaShareRepository();
const versionRepository = new PrismaVersionRepository();
const commentRepository = new PrismaCommentRepository();
const presenceRepository = new PrismaPresenceRepository();
const healthRepository = new PrismaHealthRepository();
const contentSanitizer = new SanitizeHtmlContentSanitizer();

// Parsers (Strategy Pattern)
const fileParserRegistry = new FileParserRegistry([
  new MarkdownFileParser(contentSanitizer),
  new PlainTextFileParser(),
]);

// Application Services (Dependency Injection)
export const userService = new UserService(userRepository);
export const healthService = new HealthService(healthRepository);
export const documentService = new DocumentService(
  documentRepository,
  versionRepository,
  contentSanitizer
);
export const shareService = new ShareService(
  documentRepository,
  shareRepository,
  userRepository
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
