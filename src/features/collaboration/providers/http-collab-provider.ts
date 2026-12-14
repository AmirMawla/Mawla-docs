"use client";

import type { WebsocketProvider } from "y-websocket";
import * as awarenessProtocol from "y-protocols/awareness";
import * as Y from "yjs";
import type { PresenceDTO } from "@/domain/types";
import { ApiClientError, collabApi } from "@/lib/api-client";
import type { RealtimeDocControlEvent } from "@/lib/collab-events";

export type CollabConnectionStatus =
  | "connecting"
  | "connected"
  | "disconnected";

export type CollabProviderLike = WebsocketProvider | HttpCollabProvider;

const HTTP_SYNC_ORIGIN = "mawlio-http-sync";
const PUSH_DEBOUNCE_MS = 140;
const PUSH_MAX_WAIT_MS = 320;
const ACTIVE_POLL_MS = 500;
const IDLE_POLL_MS = 2200;
const RECENT_ACTIVITY_HOLD_MS = 8000;

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function base64ToUint8(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

interface HttpCollabProviderOptions {
  onControlEvent?: (event: RealtimeDocControlEvent) => void;
  onPresenceFallback?: (collaborators: PresenceDTO[]) => void;
}

export class HttpCollabProvider {
  readonly awareness: awarenessProtocol.Awareness;

  private readonly documentId: string;
  private readonly ydoc: Y.Doc;
  private readonly clientId: string;
  private readonly onControlEvent?: (event: RealtimeDocControlEvent) => void;
  private readonly onPresenceFallback?: (collaborators: PresenceDTO[]) => void;

  private readonly statusListeners = new Set<
    (payload: { status: CollabConnectionStatus }) => void
  >();
  private readonly syncListeners = new Set<(synced: boolean) => void>();
  private readonly closedListeners = new Set<
    (event: { code: number; reason: string }) => void
  >();

  private epoch = 0;
  private sinceSeq = 0;
  private seeded: boolean | null = null;
  private canSeed = false;
  private syncedOnce = false;
  private status: CollabConnectionStatus = "disconnected";
  private connected = false;
  private destroyed = false;

  private pendingUpdates: Uint8Array[] = [];
  private hasPendingSeed = false;
  private inFlight = false;
  private queuedSync = false;
  private abortController: AbortController | null = null;

  private pushDebounceTimer: ReturnType<typeof setTimeout> | null = null;
  private pushMaxWaitTimer: ReturnType<typeof setTimeout> | null = null;
  private pollTimer: ReturnType<typeof setTimeout> | null = null;

  private knownRemoteClientIds = new Set<number>();
  private lastKnownCollaboratorCount = 1;
  private lastRemoteDeltaAt = 0;
  private lastKnownTitle: string | null = null;

  constructor(
    documentId: string,
    ydoc: Y.Doc,
    options?: HttpCollabProviderOptions
  ) {
    this.documentId = documentId;
    this.ydoc = ydoc;
    this.clientId = String(ydoc.clientID);
    this.awareness = new awarenessProtocol.Awareness(ydoc);
    this.onControlEvent = options?.onControlEvent;
    this.onPresenceFallback = options?.onPresenceFallback;

    this.handleDocUpdate = this.handleDocUpdate.bind(this);
    this.handleAwarenessUpdate = this.handleAwarenessUpdate.bind(this);
    this.handleVisibilityChange = this.handleVisibilityChange.bind(this);

    this.ydoc.on("update", this.handleDocUpdate);
    this.awareness.on("update", this.handleAwarenessUpdate);
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this.handleVisibilityChange);
    }
  }

  on(
    event: "status",
    cb: (payload: { status: CollabConnectionStatus }) => void
  ): void;
  on(event: "sync", cb: (synced: boolean) => void): void;
  on(
    event: "closed",
    cb: (event: { code: number; reason: string }) => void
  ): void;
  on(
    event: "status" | "sync" | "closed",
    cb:
      | ((payload: { status: CollabConnectionStatus }) => void)
      | ((synced: boolean) => void)
      | ((event: { code: number; reason: string }) => void)
  ): void {
    if (event === "status") {
      this.statusListeners.add(
        cb as (payload: { status: CollabConnectionStatus }) => void
      );
    } else if (event === "sync") {
      this.syncListeners.add(cb as (synced: boolean) => void);
    } else {
      this.closedListeners.add(
        cb as (event: { code: number; reason: string }) => void
      );
    }
  }

  off(
    event: "status",
    cb: (payload: { status: CollabConnectionStatus }) => void
  ): void;
  off(event: "sync", cb: (synced: boolean) => void): void;
  off(
    event: "closed",
    cb: (event: { code: number; reason: string }) => void
  ): void;
  off(
    event: "status" | "sync" | "closed",
    cb:
      | ((payload: { status: CollabConnectionStatus }) => void)
      | ((synced: boolean) => void)
      | ((event: { code: number; reason: string }) => void)
  ): void {
    if (event === "status") {
      this.statusListeners.delete(
        cb as (payload: { status: CollabConnectionStatus }) => void
      );
    } else if (event === "sync") {
      this.syncListeners.delete(cb as (synced: boolean) => void);
    } else {
      this.closedListeners.delete(
        cb as (event: { code: number; reason: string }) => void
      );
    }
  }

  private emit(
    event: "status",
    payload: { status: CollabConnectionStatus }
  ): void;
  private emit(event: "sync", payload: boolean): void;
  private emit(
    event: "closed",
    payload: { code: number; reason: string }
  ): void;
  private emit(
    event: "status" | "sync" | "closed",
    payload:
      | { status: CollabConnectionStatus }
      | boolean
      | { code: number; reason: string }
  ): void {
    if (event === "status") {
      const p = payload as { status: CollabConnectionStatus };
      for (const cb of this.statusListeners) cb(p);
    } else if (event === "sync") {
      const p = payload as boolean;
      for (const cb of this.syncListeners) cb(p);
    } else {
      const p = payload as { code: number; reason: string };
      for (const cb of this.closedListeners) cb(p);
    }
  }

  private setStatus(next: CollabConnectionStatus): void {
    if (this.status === next) return;
    this.status = next;
    this.emit("status", { status: next });
  }

  connect(): void {
    if (this.destroyed || this.connected) return;
    this.connected = true;
    this.setStatus("connecting");
    void this.runSync();
  }

  disconnect(): void {
    if (!this.connected) return;
    this.connected = false;
    this.clearTimers();
    this.abortController?.abort();
    this.abortController = null;
    void collabApi.leave(this.documentId, this.clientId, true);
    this.setStatus("disconnected");
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.disconnect();
    this.ydoc.off("update", this.handleDocUpdate);
    this.awareness.off("update", this.handleAwarenessUpdate);
    if (typeof document !== "undefined") {
      document.removeEventListener(
        "visibilitychange",
        this.handleVisibilityChange
      );
    }
    this.awareness.destroy();
    this.statusListeners.clear();
    this.syncListeners.clear();
    this.closedListeners.clear();
  }

  private clearPushTimers(): void {
    if (this.pushDebounceTimer) {
      clearTimeout(this.pushDebounceTimer);
      this.pushDebounceTimer = null;
    }
    if (this.pushMaxWaitTimer) {
      clearTimeout(this.pushMaxWaitTimer);
      this.pushMaxWaitTimer = null;
    }
  }

  private clearTimers(): void {
    this.clearPushTimers();
    if (this.pollTimer) {
      clearTimeout(this.pollTimer);
      this.pollTimer = null;
    }
  }

  private schedulePush(immediate = false): void {
    if (!this.connected || this.destroyed) return;

    if (this.pollTimer) {
      clearTimeout(this.pollTimer);
      this.pollTimer = null;
    }

    if (immediate) {
      this.clearPushTimers();
      this.pushDebounceTimer = setTimeout(() => {
        this.clearPushTimers();
        void this.runSync();
      }, 20);
      return;
    }

    if (this.pushDebounceTimer) {
      clearTimeout(this.pushDebounceTimer);
    }
    this.pushDebounceTimer = setTimeout(() => {
      this.clearPushTimers();
      void this.runSync();
    }, PUSH_DEBOUNCE_MS);

    if (!this.pushMaxWaitTimer) {
      this.pushMaxWaitTimer = setTimeout(() => {
        this.clearPushTimers();
        void this.runSync();
      }, PUSH_MAX_WAIT_MS);
    }
  }

  private scheduleNextPoll(): void {
    if (!this.connected || this.destroyed) return;
    if (typeof document !== "undefined" && document.visibilityState === "hidden") {
      return;
    }
    if (this.pollTimer) {
      clearTimeout(this.pollTimer);
    }
    const isActiveRoom =
      this.lastKnownCollaboratorCount > 1 ||
      Date.now() - this.lastRemoteDeltaAt < RECENT_ACTIVITY_HOLD_MS;
    const delay = isActiveRoom ? ACTIVE_POLL_MS : IDLE_POLL_MS;

    this.pollTimer = setTimeout(() => {
      this.pollTimer = null;
      void this.runSync();
    }, delay);
  }

  private handleVisibilityChange(): void {
    if (!this.connected || this.destroyed) return;
    if (document.visibilityState === "hidden") {
      if (this.pollTimer) {
        clearTimeout(this.pollTimer);
        this.pollTimer = null;
      }
      if (this.pendingUpdates.length > 0) {
        void this.runSync();
      }
    } else {
      void this.runSync();
    }
  }

  private handleDocUpdate(update: Uint8Array, origin: unknown): void {
    if (origin === HTTP_SYNC_ORIGIN || this.destroyed) return;
    if (origin === "mawlio-seed") {
      this.hasPendingSeed = true;
    }
    this.pendingUpdates.push(update);
    this.schedulePush(origin === "mawlio-seed");
  }

  private handleAwarenessUpdate(
    changed: { added: number[]; updated: number[]; removed: number[] },
    origin: unknown
  ): void {
    if (origin === HTTP_SYNC_ORIGIN || this.destroyed) return;
    const touchedSelf =
      changed.added.includes(this.ydoc.clientID) ||
      changed.updated.includes(this.ydoc.clientID);
    if (touchedSelf) {
      this.schedulePush(false);
    }
  }

  private encodeLocalAwareness(): string | undefined {
    if (this.awareness.getLocalState() === null) {
      return undefined;
    }
    const bytes = awarenessProtocol.encodeAwarenessUpdate(this.awareness, [
      this.ydoc.clientID,
    ]);
    return uint8ToBase64(bytes);
  }

  private async runSync(): Promise<void> {
    if (!this.connected || this.destroyed) return;
    if (this.inFlight) {
      this.queuedSync = true;
      return;
    }

    this.inFlight = true;
    this.clearPushTimers();

    const batch = this.pendingUpdates;
    const mergedUpdate = batch.length > 0 ? Y.mergeUpdates(batch) : null;
    const sendingSeed = this.hasPendingSeed;
    this.pendingUpdates = [];
    this.hasPendingSeed = false;

    const controller = new AbortController();
    this.abortController = controller;

    try {
      const awarenessBase64 = this.encodeLocalAwareness();
      const res = await collabApi.sync(
        this.documentId,
        {
          clientId: this.clientId,
          epoch: this.epoch,
          sinceSeq: this.sinceSeq,
          updateBase64: mergedUpdate ? uint8ToBase64(mergedUpdate) : undefined,
          awarenessBase64,
          isSeed: sendingSeed,
        },
        controller.signal
      );

      if (this.destroyed || !this.connected) return;

      this.setStatus("connected");
      this.lastKnownCollaboratorCount = res.collaborators.length;

      const epochChanged = this.epoch !== 0 && res.epoch !== this.epoch;
      this.epoch = res.epoch;

      if (epochChanged) {
        this.sinceSeq = 0;
        this.onControlEvent?.({
          type: "version-restored",
          title: res.title,
          content: "",
          updatedAt: new Date(res.updatedAt).toISOString(),
          versionId: "",
          actorId: "",
        });
      }

      const seedMetaChanged =
        this.seeded !== res.seeded || this.canSeed !== res.canSeed;
      this.seeded = res.seeded;
      this.canSeed = res.canSeed;

      if (seedMetaChanged) {
        this.onControlEvent?.({
          type: "room-init",
          seeded: res.seeded,
          canSeed: res.canSeed,
        });
      }

      if (res.snapshotBase64 || res.updates.length > 0) {
        let receivedRemote = false;
        this.ydoc.transact(() => {
          if (res.snapshotBase64) {
            Y.applyUpdate(
              this.ydoc,
              base64ToUint8(res.snapshotBase64),
              HTTP_SYNC_ORIGIN
            );
            receivedRemote = true;
          }
          for (const delta of res.updates) {
            Y.applyUpdate(
              this.ydoc,
              base64ToUint8(delta.updateBase64),
              HTTP_SYNC_ORIGIN
            );
            if (delta.clientId !== this.clientId) {
              receivedRemote = true;
            }
          }
        }, HTTP_SYNC_ORIGIN);

        if (receivedRemote) {
          this.lastRemoteDeltaAt = Date.now();
        }
      }

      this.sinceSeq = Math.max(this.sinceSeq, res.latestSeq);

      // Sync remote live cursor carets & user awareness states
      const seenRemoteClientIds = new Set<number>();
      for (const remote of res.awareness) {
        const parsedId = Number(remote.clientId);
        if (Number.isFinite(parsedId)) {
          seenRemoteClientIds.add(parsedId);
        }
        try {
          awarenessProtocol.applyAwarenessUpdate(
            this.awareness,
            base64ToUint8(remote.awarenessBase64),
            HTTP_SYNC_ORIGIN
          );
        } catch {
          // Ignore malformed awareness payload
        }
      }

      const goneClientIds = Array.from(this.knownRemoteClientIds).filter(
        (id) => !seenRemoteClientIds.has(id)
      );
      if (goneClientIds.length > 0) {
        awarenessProtocol.removeAwarenessStates(
          this.awareness,
          goneClientIds,
          HTTP_SYNC_ORIGIN
        );
      }
      this.knownRemoteClientIds = seenRemoteClientIds;

      this.onPresenceFallback?.(res.collaborators);
      this.onControlEvent?.({
        type: "role-changed",
        role: res.effectiveRole,
      });

      if (this.lastKnownTitle !== null && res.title !== this.lastKnownTitle) {
        this.onControlEvent?.({
          type: "title-updated",
          title: res.title,
          updatedAt: new Date(res.updatedAt).toISOString(),
          actorId: "",
        });
      }
      this.lastKnownTitle = res.title;

      if (!this.syncedOnce) {
        this.syncedOnce = true;
        this.emit("sync", true);
      }
    } catch (err) {
      if (controller.signal.aborted || this.destroyed) return;

      // Restore unsent updates on transient failure so zero keystrokes are lost
      if (mergedUpdate) {
        this.pendingUpdates.unshift(mergedUpdate);
      }
      if (sendingSeed) {
        this.hasPendingSeed = true;
      }

      if (
        err instanceof ApiClientError &&
        (err.status === 403 || err.status === 404)
      ) {
        this.setStatus("disconnected");
        this.emit("closed", {
          code: 4403,
          reason: err.message,
        });
        return;
      }
    } finally {
      if (this.abortController === controller) {
        this.abortController = null;
      }
      this.inFlight = false;

      if (this.connected && !this.destroyed) {
        if (this.queuedSync || this.pendingUpdates.length > 0) {
          this.queuedSync = false;
          void this.runSync();
        } else {
          this.scheduleNextPoll();
        }
      }
    }
  }
}
