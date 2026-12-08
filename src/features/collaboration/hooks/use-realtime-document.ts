"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as decoding from "lib0/decoding";
import { WebsocketProvider } from "y-websocket";
import * as Y from "yjs";
import type { PresenceDTO, UserDTO } from "@/domain/types";
import type { LivePresenceCollaborator } from "@/features/collaboration/utils/presence-helpers";
import {
  type RealtimeDocControlEvent,
  WS_COLLAB_BASE_PATH,
  WS_MESSAGE_CONTROL,
} from "@/lib/collab-events";

export type CollabConnectionStatus =
  | "connecting"
  | "connected"
  | "disconnected";

const TYPING_TIMEOUT_MS = 2500;

interface AwarenessUserState {
  id?: string;
  name?: string;
  email?: string;
  color?: string;
  image?: string | null;
  lastTypedAt?: number;
}

interface UseRealtimeDocumentOptions {
  documentId: string;
  currentUser: UserDTO | null;
  enabled: boolean;
  onControlEvent?: (event: RealtimeDocControlEvent) => void;
}

function buildPresenceFromAwareness(
  provider: WebsocketProvider,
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
      });
    } else if (isTyping && !existing.isTyping) {
      byUser.set(user.id, { ...existing, isTyping: true });
    }
  });

  return Array.from(byUser.values());
}

export function useRealtimeDocument({
  documentId,
  currentUser,
  enabled,
  onControlEvent,
}: UseRealtimeDocumentOptions) {
  const [wsStatus, setWsStatus] =
    useState<CollabConnectionStatus>("disconnected");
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
    provider: WebsocketProvider;
  } | null>(null);

  const onControlEventRef = useRef(onControlEvent);
  onControlEventRef.current = onControlEvent;

  const userRef = useRef(currentUser);
  userRef.current = currentUser;

  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const providerRef = useRef<WebsocketProvider | null>(null);

  useEffect(() => {
    const wsDisabled =
      process.env.NEXT_PUBLIC_COLLAB_WS_ENABLED === "false";

    if (!enabled || !currentUser?.id || typeof window === "undefined" || wsDisabled) {
      setSessionState(null);
      providerRef.current = null;
      setCollaborators([]);
      setIsSynced(false);
      setRoomSeedState(null);
      setHasYjsContent(false);
      setWsStatus("disconnected");
      return;
    }

    const ydoc = new Y.Doc();
    const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${wsProtocol}//${window.location.host}${WS_COLLAB_BASE_PATH}`;

    const provider = new WebsocketProvider(wsUrl, documentId, ydoc, {
      connect: false,
      disableBc: false,
      maxBackoffTime: 3000,
    });

    // Register custom server control frame handler before opening the socket
    provider.messageHandlers[WS_MESSAGE_CONTROL] = (
      _encoder,
      decoder
    ) => {
      try {
        const rawJson = decoding.readVarString(decoder);
        const event = JSON.parse(rawJson) as RealtimeDocControlEvent;
        if (event.type === "room-init") {
          setRoomSeedState({ seeded: event.seeded, canSeed: event.canSeed });
          if (event.seeded) {
            setHasYjsContent(true);
          }
          return;
        }
        onControlEventRef.current?.(event);
      } catch {
        // Ignore malformed control payload
      }
    };

    const syncDocPopulation = () => {
      const seeded =
        ydoc.getMap("ajaia_meta").get("seeded") === true ||
        ydoc.getXmlFragment("default").length > 0;
      if (seeded) {
        setHasYjsContent(true);
        setRoomSeedState((prev) =>
          prev ? { ...prev, seeded: true } : { seeded: true, canSeed: false }
        );
      }
    };

    ydoc.on("update", syncDocPopulation);

    const syncAwarenessList = () => {
      const list = buildPresenceFromAwareness(provider, Date.now());
      setCollaborators(list);
    };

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
    provider.connect();
    providerRef.current = provider;
    setSessionState({ docId: documentId, ydoc, provider });
    syncAwarenessList();

    return () => {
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
      setSessionState(null);
    };
    // Intentionally recreate room only on documentId, active user id, or enabled toggle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documentId, currentUser?.id, enabled]);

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
    provider.awareness.setLocalStateField("user", {
      id: user.id,
      name: user.name,
      email: user.email,
      color: user.avatarColor || "#0f766e",
      image: user.image ?? null,
      lastTypedAt: now,
    });

    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
    }
    typingTimerRef.current = setTimeout(() => {
      const activeProvider = providerRef.current;
      const activeUser = userRef.current;
      if (!activeProvider || !activeUser) return;
      activeProvider.awareness.setLocalStateField("user", {
        id: activeUser.id,
        name: activeUser.name,
        email: activeUser.email,
        color: activeUser.avatarColor || "#0f766e",
        image: activeUser.image ?? null,
        lastTypedAt: 0,
      });
    }, TYPING_TIMEOUT_MS);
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
    isSynced,
    roomSeedState,
    hasYjsContent,
    collaborators:
      collaborators.length > 0 ? collaborators : fallbackUserPresence,
    markTyping,
  };
}
