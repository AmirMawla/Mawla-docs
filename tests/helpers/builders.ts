import type {
  CommentDTO,
  DocumentDTO,
  ShareDTO,
  ShareRole,
  UserDTO,
  VersionDTO,
} from "@/domain/types";

export const TEST_USERS = {
  amir: {
    id: "user_amir",
    email: "amir@ajaia.ai",
    name: "Amir Abdelmawla",
    avatarColor: "#2563eb",
  },
  sara: {
    id: "user_sara",
    email: "sara@ajaia.ai",
    name: "Sara Hassan",
    avatarColor: "#16a34a",
  },
  omar: {
    id: "user_omar",
    email: "omar@ajaia.ai",
    name: "Omar Khaled",
    avatarColor: "#9333ea",
  },
} satisfies Record<string, UserDTO>;

export function buildUser(overrides: Partial<UserDTO> = {}): UserDTO {
  return {
    id: "user_custom",
    email: "custom@ajaia.ai",
    name: "Custom User",
    avatarColor: "#0f766e",
    ...overrides,
  };
}

export function buildDocument(
  overrides: Partial<DocumentDTO> = {}
): DocumentDTO {
  const owner = overrides.owner ?? TEST_USERS.amir;
  const now = new Date("2026-12-07T12:00:00.000Z");
  return {
    id: "doc_1",
    title: "Test Document",
    content: "<p>Hello world</p>",
    ownerId: owner.id,
    createdAt: now,
    updatedAt: now,
    owner,
    ...overrides,
  };
}

export function buildShare(
  overrides: Partial<ShareDTO> & { role?: ShareRole } = {}
): ShareDTO {
  const user = overrides.user ?? TEST_USERS.sara;
  return {
    id: "share_1",
    documentId: "doc_1",
    userId: user.id,
    role: "VIEWER",
    createdAt: new Date("2026-12-07T12:00:00.000Z"),
    user,
    ...overrides,
  };
}

export function buildVersion(overrides: Partial<VersionDTO> = {}): VersionDTO {
  const createdBy = overrides.createdBy ?? TEST_USERS.amir;
  return {
    id: "ver_1",
    documentId: "doc_1",
    title: "Test Document",
    content: "<p>Hello world</p>",
    createdById: createdBy.id,
    summary: "Initial version",
    createdAt: new Date("2026-12-07T12:00:00.000Z"),
    createdBy,
    ...overrides,
  };
}

export function buildComment(overrides: Partial<CommentDTO> = {}): CommentDTO {
  const author = overrides.author ?? TEST_USERS.sara;
  return {
    id: "cmt_1",
    documentId: "doc_1",
    authorId: author.id,
    body: "Looks good!",
    resolved: false,
    createdAt: new Date("2026-12-07T12:00:00.000Z"),
    author,
    ...overrides,
  };
}
