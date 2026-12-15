"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as decoding from "lib0/decoding";
import { WebsocketProvider } from "y-websocket";
import * as Y from "yjs";
import type { PresenceDTO, UserDTO } from "@/domain/types";
import {
  type CollabConnectionStatus,
  type CollabProviderLike,
  HttpCollabProvider,
} from "@/features/collaboration/providers/http-collab-provider";
import type { LivePresenceCollaborator } from "@/features/collaboration/utils/presence-helpers";
import {
  type RealtimeDocControlEvent,
  WS_COLLAB_BASE_PATH,
  WS_MESSAGE_CONTROL,
} from "@/lib/collab-events";

export type { CollabConnectionStatus, CollabProviderLike };
export type CollabSyncMode = "websocket" | "http" | "none";

const TYPING_TIMEOUT_MS = 2500;
const WS_CONNECT_TIMEOUT_MS = 3200;

interface AwarenessUserState {
  id?: string;
  name?: string;
  email?: string;
  color?: string;
  image?: string | null;
  lastTypedAt?: number;
  viewportTopRatio?: number;
}

interface UseRealtimeDocumentOptions {
  documentId: string;
  currentUser: UserDTO | null;
  enabled: boolean;
  wsAvailable: boolean | null;
  onControlEvent?: (event: RealtimeDocControlEvent) => void;
}

function buildPresenceFromAwareness(
  provider: CollabProviderLike,
  fallbackPresence: PresenceDTO[],
  nowMs: number
): LivePresenceCollaborator[] {
  const states = provider.awareness.getStates();
  const byUser = new Map<string, LivePresenceCollaborator>();

  states.forEach((rawState) => {
    const user = (rawState as { user?: AwarenessUserState } | null)?.user;
    if (!user?.id || !user.name) return;

    const isTyping =
      typeof user.lastTypedAt === "number" &&
      nowMs - user.lastTypedAt < TYPING_TIMEOUT_MS;
    const viewportTopRatio =
      typeof user.viewportTopRatio === "number" &&
      Number.isFinite(user.viewportTopRatio)
        ? Math.max(0, Math.min(1, user.viewportTopRatio))
        : null;

    const existing = byUser.get(user.id);
    if (!existing) {
      byUser.set(user.id, {
        id: user.id,
        name: user.name,
        email: user.email ?? "",
        avatarColor: user.color || "#0f766e",
        image: user.image ?? null,
        lastSeenAt: new Date(nowMs),
        isTyping,
        viewportTopRatio,
      });
    } else {
      byUser.set(user.id, {
        ...existing,
        isTyping: existing.isTyping || isTyping,
        viewportTopRatio: viewportTopRatio ?? existing.viewportTopRatio ?? null,
      });
    }
  });

  for (const person of fallbackPresence) {
    if (!byUser.has(person.id)) {
      byUser.set(person.id, { ...person, isTyping: false });
    }
  }

  return Array.from(byUser.values());
}

function resolveWsEndpoint(): string {
  const explicit = process.env.NEXT_PUBLIC_COLLAB_WS_URL?.trim();
  if (explicit) {
    return explicit.replace(/\/+$/, "");
  }
  const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${wsProtocol}//${window.location.host}${WS_COLLAB_BASE_PATH}`;
}

export function useRealtimeDocument({
  documentId,
  currentUser,
  enabled,
  wsAvailable,
  onControlEvent,
}: UseRealtimeDocumentOptions) {
  const [wsStatus, setWsStatus] =
    useState<CollabConnectionStatus>("disconnected");
  const [syncMode, setSyncMode] = useState<CollabSyncMode>("none");
  const [wsTimedOut, setWsTimedOut] = useState(false);
  const [roomEpochReset, setRoomEpochReset] = useState(0);
  const [isSynced, setIsSynced] = useState(false);
  const [roomSeedState, setRoomSeedState] = useState<{
    seeded: boolean;
    canSeed: boolean;
  } | null>(null);
  const [hasYjsContent, setHasYjsContent] = useState(false);
  const [collaborators, setCollaborators] = useState<
    LivePresenceCollaborator[]
  >([]);
  const [sessionState, setSessionState] = useState<{
    docId: string;
    ydoc: Y.Doc;
    provider: CollabProviderLike;
  } | null>(null);

  const onControlEventRef = useRef(onControlEvent);
  onControlEventRef.current = onControlEvent;

  const userRef = useRef(currentUser);
  userRef.current = currentUser;

  const fallbackPresenceRef = useRef<PresenceDTO[]>([]);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const providerRef = useRef<CollabProviderLike | null>(null);

  const resetRealtimeRoom = useCallback(() => {
    setRoomEpochReset((prev) => prev + 1);
  }, []);

  useEffect(() => {
    setWsTimedOut(false);
  }, [documentId, wsAvailable]);

  useEffect(() => {
    const wsExplicitlyDisabled =
      process.env.NEXT_PUBLIC_COLLAB_WS_ENABLED === "false";

    if (
      !enabled ||
      !currentUser?.id ||
      wsAvailable === null ||
      typeof window === "undefined"
    ) {
      setSessionState(null);
      providerRef.current = null;
      fallbackPresenceRef.current = [];
      setCollaborators([]);
      setIsSynced(false);
      setRoomSeedState(null);
      setHasYjsContent(false);
      setWsStatus("disconnected");
      setSyncMode("none");
      return;
    }

    const shouldUseWs = wsAvailable && !wsTimedOut && !wsExplicitlyDisabled;
    const activeMode: CollabSyncMode = shouldUseWs ? "websocket" : "http";
    setSyncMode(activeMode);

    const ydoc = new Y.Doc();
    let provider: CollabProviderLike;
    let wsFallbackTimer: ReturnType<typeof setTimeout> | null = null;
    let connectedViaWs = false;

    const handleIncomingControl = (event: RealtimeDocControlEvent) => {
      if (event.type === "room-init") {
        setRoomSeedState({ seeded: event.seeded, canSeed: event.canSeed });
        if (event.seeded) {
          setHasYjsContent(true);
        }
        return;
      }
      if (
        event.type === "version-restored" &&
        activeMode === "http" &&
        event.content === ""
      ) {
        onControlEventRef.current?.(event);
        setRoomEpochReset((prev) => prev + 1);
        return;
      }
      onControlEventRef.current?.(event);
    };

    const syncAwarenessList = () => {
      const list = buildPresenceFromAwareness(
        provider,
        fallbackPresenceRef.current,
        Date.now()
      );
      setCollaborators(list);
    };

    if (shouldUseWs) {
      const wsProvider = new WebsocketProvider(
        resolveWsEndpoint(),
        documentId,
        ydoc,
        {
          connect: false,
          disableBc: false,
          maxBackoffTime: 3000,
        }
      );

      wsProvider.messageHandlers[WS_MESSAGE_CONTROL] = (
        _encoder,
        decoder
      ) => {
        try {
          const rawJson = decoding.readVarString(decoder);
          const event = JSON.parse(rawJson) as RealtimeDocControlEvent;
          handleIncomingControl(event);
        } catch {
          // Ignore malformed control payload
        }
      };

      provider = wsProvider;
      wsFallbackTimer = setTimeout(() => {
        if (!connectedViaWs) {
          setWsTimedOut(true);
        }
      }, WS_CONNECT_TIMEOUT_MS);
    } else {
      provider = new HttpCollabProvider(documentId, ydoc, {
        onControlEvent: handleIncomingControl,
        onPresenceFallback: (presenceList) => {
          fallbackPresenceRef.current = presenceList;
          syncAwarenessList();
        },
      });
    }

    const syncDocPopulation = () => {
      const seeded =
        ydoc.getMap("mawlio_meta").get("seeded") === true ||
        ydoc.getXmlFragment("default").length > 0;
      if (seeded) {
        setHasYjsContent(true);
        setRoomSeedState((prev) =>
          prev ? { ...prev, seeded: true } : { seeded: true, canSeed: false }
        );
      }
    };

    ydoc.on("update", syncDocPopulation);

    provider.awareness.setLocalStateField("user", {
      id: currentUser.id,
      name: currentUser.name,
      email: currentUser.email,
      color: currentUser.avatarColor || "#0f766e",
      image: currentUser.image ?? null,
      lastTypedAt: 0,
    });

    const handleStatus = ({ status }: { status: CollabConnectionStatus }) => {
      setWsStatus(status);
      if (status === "connected" && shouldUseWs) {
        connectedViaWs = true;
        if (wsFallbackTimer) {
          clearTimeout(wsFallbackTimer);
          wsFallbackTimer = null;
        }
      }
      if (status === "disconnected") {
        setIsSynced(false);
      }
    };

    const handleSync = (synced: boolean) => {
      setIsSynced(synced);
      syncAwarenessList();
    };

    const handleClosed = (event: { code: number; reason: string }) => {
      if (event.code === 4403) {
        onControlEventRef.current?.({
          type: "access-revoked",
          reason: event.reason || "Your access to this document was revoked.",
        });
      }
    };

    provider.on("status", handleStatus);
    provider.on("sync", handleSync);
    provider.on("closed", handleClosed);
    provider.awareness.on("change", syncAwarenessList);

    const typingDecayInterval = setInterval(() => {
      syncAwarenessList();
    }, 1500);

    const handlePageHide = () => {
      try {
        provider.awareness.setLocalState(null);
        provider.disconnect();
      } catch {
        // Ignore cleanup errors on unload
      }
    };

    window.addEventListener("pagehide", handlePageHide);
    window.addEventListener("beforeunload", handlePageHide);

    setWsStatus("connecting");
    setIsSynced(false);
    setRoomSeedState(null);
    setHasYjsContent(false);
    provider.connect();
    providerRef.current = provider;
    setSessionState({ docId: documentId, ydoc, provider });
    syncAwarenessList();

    return () => {
      if (wsFallbackTimer) {
        clearTimeout(wsFallbackTimer);
      }
      window.removeEventListener("pagehide", handlePageHide);
      window.removeEventListener("beforeunload", handlePageHide);
      clearInterval(typingDecayInterval);
      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
        typingTimerRef.current = null;
      }

      provider.off("status", handleStatus);
      provider.off("sync", handleSync);
      provider.off("closed", handleClosed);
      provider.awareness.off("change", syncAwarenessList);
      ydoc.off("update", syncDocPopulation);

      try {
        provider.awareness.setLocalState(null);
      } catch {
        // Ignore
      }
      provider.destroy();
      ydoc.destroy();
      providerRef.current = null;
      fallbackPresenceRef.current = [];
      setSessionState(null);
    };
    // Intentionally recreate room only on documentId, active user id, transport mode, epoch reset, or enabled toggle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documentId, currentUser?.id, enabled, wsAvailable, wsTimedOut, roomEpochReset]);

  // Keep user display name / avatar synced in Awareness without reconnecting socket
  useEffect(() => {
    const provider = providerRef.current;
    if (!provider || !currentUser) return;

    const currentField = (
      provider.awareness.getLocalState() as { user?: AwarenessUserState } | null
    )?.user;

    provider.awareness.setLocalStateField("user", {
      id: currentUser.id,
      name: currentUser.name,
      email: currentUser.email,
      color: currentUser.avatarColor || "#0f766e",
      image: currentUser.image ?? null,
      lastTypedAt: currentField?.lastTypedAt ?? 0,
    });
  }, [currentUser]);

  const markTyping = useCallback(() => {
    const provider = providerRef.current;
    const user = userRef.current;
    if (!provider || !user) return;

    const now = Date.now();
    const prevUserField = (
      provider.awareness.getLocalState() as { user?: AwarenessUserState } | null
    )?.user;
    provider.awareness.setLocalStateField("user", {
      id: user.id,
      name: user.name,
      email: user.email,
      color: user.avatarColor || "#0f766e",
      image: user.image ?? null,
      lastTypedAt: now,
      viewportTopRatio: prevUserField?.viewportTopRatio,
    });

    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
    }
    typingTimerRef.current = setTimeout(() => {
      const activeProvider = providerRef.current;
      const activeUser = userRef.current;
      if (!activeProvider || !activeUser) return;
      const latestField = (
        activeProvider.awareness.getLocalState() as {
          user?: AwarenessUserState;
        } | null
      )?.user;
      activeProvider.awareness.setLocalStateField("user", {
        id: activeUser.id,
        name: activeUser.name,
        email: activeUser.email,
        color: activeUser.avatarColor || "#0f766e",
        image: activeUser.image ?? null,
        lastTypedAt: 0,
        viewportTopRatio: latestField?.viewportTopRatio,
      });
    }, TYPING_TIMEOUT_MS);
  }, []);

  const updateViewportRatio = useCallback((ratio: number) => {
    const provider = providerRef.current;
    const user = userRef.current;
    if (!provider || !user) return;
    const clamped = Math.max(0, Math.min(1, Number(ratio.toFixed(4))));
    const prevUserField = (
      provider.awareness.getLocalState() as { user?: AwarenessUserState } | null
    )?.user;
    if (
      prevUserField?.viewportTopRatio !== undefined &&
      Math.abs(prevUserField.viewportTopRatio - clamped) < 0.01
    ) {
      return;
    }
    provider.awareness.setLocalStateField("user", {
      id: user.id,
      name: user.name,
      email: user.email,
      color: user.avatarColor || "#0f766e",
      image: user.image ?? null,
      lastTypedAt: prevUserField?.lastTypedAt ?? 0,
      viewportTopRatio: clamped,
    });
  }, []);

  const fallbackUserPresence = useMemo<PresenceDTO[]>(() => {
    if (!currentUser) return [];
    return [
      {
        id: currentUser.id,
        name: currentUser.name,
        email: currentUser.email,
        avatarColor: currentUser.avatarColor,
        image: currentUser.image,
        lastSeenAt: new Date(),
      },
    ];
  }, [currentUser]);

  const activeSession =
    sessionState && sessionState.docId === documentId ? sessionState : null;

  return {
    ydoc: activeSession?.ydoc ?? null,
    provider: activeSession?.provider ?? null,
    wsStatus,
    syncMode,
    isSynced,
    roomSeedState,
    hasYjsContent,
    collaborators:
      collaborators.length > 0 ? collaborators : fallbackUserPresence,
    markTyping,
    updateViewportRatio,
    resetRealtimeRoom,
  };
}
