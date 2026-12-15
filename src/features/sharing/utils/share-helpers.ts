import type { ShareDTO, ShareRole, UserDTO } from "@/domain/types";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateShareEmail(rawEmail: string): string | null {
  const trimmed = rawEmail.trim();
  if (!trimmed) {
    return "Please enter a team member's email.";
  }
  if (!EMAIL_PATTERN.test(trimmed)) {
    return "Please enter a valid email address.";
  }
  return null;
}

export function getInviteSuggestions(params: {
  query: string;
  users: UserDTO[];
  ownerId: string;
  shares: ShareDTO[];
}): UserDTO[] {
  const sharedUserIds = new Set(params.shares.map((s) => s.userId));
  const normalized = params.query.trim().toLowerCase();

  return params.users.filter((user) => {
    if (user.id === params.ownerId || sharedUserIds.has(user.id)) {
      return false;
    }
    if (!normalized) return true;
    return (
      user.name.toLowerCase().includes(normalized) ||
      user.email.toLowerCase().includes(normalized)
    );
  });
}

export type InviteResolution =
  | { status: "invalid"; error: string }
  | { status: "owner"; error: string }
  | { status: "unknown"; error: string }
  | { status: "already-shared"; share: ShareDTO }
  | { status: "ready"; user: UserDTO };

export function resolveInviteCandidate(params: {
  rawEmail: string;
  users: UserDTO[];
  owner: UserDTO;
  shares: ShareDTO[];
}): InviteResolution {
  const validationError = validateShareEmail(params.rawEmail);
  if (validationError) {
    return { status: "invalid", error: validationError };
  }

  const normalized = params.rawEmail.trim().toLowerCase();
  if (params.owner.email.toLowerCase() === normalized) {
    return {
      status: "owner",
      error: "That person already owns this document.",
    };
  }

  const existingShare = params.shares.find(
    (s) => s.user.email.toLowerCase() === normalized
  );
  if (existingShare) {
    return { status: "already-shared", share: existingShare };
  }

  const matchedUser = params.users.find(
    (u) => u.email.toLowerCase() === normalized
  );
  if (!matchedUser) {
    return {
      status: "unknown",
      error: "No team member with that email.",
    };
  }

  return { status: "ready", user: matchedUser };
}

export const SHARE_ROLE_LABELS: Record<ShareRole, string> = {
  EDITOR: "Editor",
  COMMENTER: "Commenter",
  VIEWER: "Viewer",
};
