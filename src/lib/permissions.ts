import { Role } from "@/generated/prisma/client";
import { HttpError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";

export type DocumentRole = "OWNER" | "EDITOR" | "VIEWER";

export async function getUserDocumentRole(
  documentId: string,
  userId: string
): Promise<DocumentRole | null> {
  const doc = await prisma.document.findUnique({
    where: { id: documentId },
    select: {
      ownerId: true,
      shares: {
        where: { userId },
        select: { role: true },
        take: 1,
      },
    },
  });

  if (!doc) return null;
  if (doc.ownerId === userId) return "OWNER";

  const share = doc.shares[0];
  if (!share) return null;

  return share.role === Role.EDITOR ? "EDITOR" : "VIEWER";
}

async function resolveDocumentRoleOrThrow(
  documentId: string,
  userId: string
): Promise<DocumentRole> {
  const doc = await prisma.document.findUnique({
    where: { id: documentId },
    select: {
      ownerId: true,
      shares: {
        where: { userId },
        select: { role: true },
        take: 1,
      },
    },
  });

  if (!doc) {
    throw new HttpError(404, "Document not found");
  }

  if (doc.ownerId === userId) return "OWNER";

  const share = doc.shares[0];
  if (!share) {
    throw new HttpError(403, "You do not have access to this document");
  }

  return share.role === Role.EDITOR ? "EDITOR" : "VIEWER";
}

export async function requireAccess(
  documentId: string,
  userId: string
): Promise<DocumentRole> {
  return resolveDocumentRoleOrThrow(documentId, userId);
}

export async function requireEditAccess(
  documentId: string,
  userId: string
): Promise<"OWNER" | "EDITOR"> {
  const role = await resolveDocumentRoleOrThrow(documentId, userId);
  if (role === "VIEWER") {
    throw new HttpError(403, "Viewers cannot edit this document");
  }
  return role;
}

export async function requireOwnerAccess(
  documentId: string,
  userId: string
): Promise<"OWNER"> {
  const role = await resolveDocumentRoleOrThrow(documentId, userId);
  if (role !== "OWNER") {
    throw new HttpError(403, "Only the document owner can perform this action");
  }
  return role;
}
