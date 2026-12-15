import { ForbiddenError } from "@/domain/errors/app.errors";
import type { LinkAccess, Role, ShareRole } from "@/domain/types";

const ROLE_WEIGHT: Record<Role, number> = {
  VIEWER: 1,
  COMMENTER: 2,
  EDITOR: 3,
  OWNER: 4,
};

export function resolveHighestRole(
  memberRole: Role | null,
  linkAccess: LinkAccess,
  linkRole: ShareRole
): Role | null {
  if (linkAccess !== "ANYONE_WITH_LINK") {
    return memberRole;
  }
  if (!memberRole) {
    return linkRole;
  }
  return ROLE_WEIGHT[memberRole] >= ROLE_WEIGHT[linkRole]
    ? memberRole
    : linkRole;
}

export function canView(role: Role | null): boolean {
  return role !== null;
}

export function canEdit(role: Role | null): role is "OWNER" | "EDITOR" {
  return role === "OWNER" || role === "EDITOR";
}

export function canSuggest(
  role: Role | null
): role is "OWNER" | "EDITOR" | "COMMENTER" {
  return role === "OWNER" || role === "EDITOR" || role === "COMMENTER";
}

export function canDelete(role: Role | null): role is "OWNER" {
  return role === "OWNER";
}

export function canManageShares(role: Role | null): role is "OWNER" {
  return role === "OWNER";
}

export function canComment(role: Role | null): boolean {
  return role !== null;
}

export function assertCanView(role: Role | null): asserts role is Role {
  if (!canView(role)) {
    throw new ForbiddenError("You do not have access to this document");
  }
}

export function assertCanEdit(
  role: Role | null
): asserts role is "OWNER" | "EDITOR" {
  assertCanView(role);
  if (!canEdit(role)) {
    throw new ForbiddenError("Viewers and commenters cannot edit directly");
  }
}

export function assertCanSuggest(
  role: Role | null
): asserts role is "OWNER" | "EDITOR" | "COMMENTER" {
  assertCanView(role);
  if (!canSuggest(role)) {
    throw new ForbiddenError("Viewers cannot suggest edits");
  }
}

export function assertCanDelete(role: Role | null): asserts role is "OWNER" {
  assertCanView(role);
  if (!canDelete(role)) {
    throw new ForbiddenError("Only the document owner can delete this document");
  }
}

export function assertCanManageShares(
  role: Role | null
): asserts role is "OWNER" {
  assertCanView(role);
  if (!canManageShares(role)) {
    throw new ForbiddenError("Only the document owner can manage sharing");
  }
}

export function assertCanComment(role: Role | null): asserts role is Role {
  assertCanView(role);
}
