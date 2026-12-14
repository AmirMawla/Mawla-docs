import type { Role } from "@/domain/types";

export const WS_COLLAB_BASE_PATH = "/ws/docs";
export const WS_MESSAGE_SYNC = 0;
export const WS_MESSAGE_AWARENESS = 1;
export const WS_MESSAGE_AUTH = 2;
export const WS_MESSAGE_QUERY_AWARENESS = 3;
export const WS_MESSAGE_CONTROL = 4;

export type RealtimeDocControlEvent =
  | {
      type: "room-init";
      seeded: boolean;
      canSeed: boolean;
    }
  | {
      type: "title-updated";
      title: string;
      updatedAt: string;
      actorId: string;
    }
  | {
      type: "doc-saved";
      updatedAt: string;
      actorId: string;
    }
  | {
      type: "version-restored";
      title: string;
      content: string;
      updatedAt: string;
      versionId: string;
      actorId: string;
    }
  | {
      type: "comments-updated";
      actorId: string;
    }
  | {
      type: "shares-updated";
      actorId: string;
    }
  | {
      type: "role-changed";
      role: Role;
    }
  | {
      type: "access-revoked";
      reason: string;
    }
  | {
      type: "read-only";
      reason: string;
    };

export interface CollabHubBridge {
  broadcastControl: (
    documentId: string,
    event: RealtimeDocControlEvent
  ) => void;
  notifyUserRoleChange: (
    documentId: string,
    userId: string,
    nextRole: Role | null
  ) => void;
}

const globalForCollab = globalThis as typeof globalThis & {
  __mawlioCollabHub?: CollabHubBridge;
};

export function registerCollabHub(bridge: CollabHubBridge): void {
  globalForCollab.__mawlioCollabHub = bridge;
}

export function isCollabHubRegistered(): boolean {
  return Boolean(globalForCollab.__mawlioCollabHub);
}

export function broadcastDocControl(
  documentId: string,
  event: RealtimeDocControlEvent
): void {
  globalForCollab.__mawlioCollabHub?.broadcastControl(documentId, event);
}

export function notifyUserRoleChange(
  documentId: string,
  userId: string,
  nextRole: Role | null
): void {
  globalForCollab.__mawlioCollabHub?.notifyUserRoleChange(
    documentId,
    userId,
    nextRole
  );
}
