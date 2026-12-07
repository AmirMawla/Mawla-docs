"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PresenceDTO, Role } from "@/domain/types";
import { ApiClientError, presenceApi } from "@/lib/api-client";

const NORMAL_POLL_MS = 3000;
const BACKOFF_POLL_MS = 10_000;
const FAILURE_BACKOFF_THRESHOLD = 3;

interface UseDocumentPresenceOptions {
  documentId: string;
  activeUserId: string | null;
  enabled: boolean;
  onRoleChanged?: (nextRole: Role) => void;
  onAccessLost?: (status: 403 | 404, message: string) => void;
}

export function useDocumentPresence({
  documentId,
  activeUserId,
  enabled,
  onRoleChanged,
  onAccessLost,
}: UseDocumentPresenceOptions) {
  const [collaborators, setCollaborators] = useState<PresenceDTO[]>([]);

  const onRoleChangedRef = useRef(onRoleChanged);
  const onAccessLostRef = useRef(onAccessLost);
  onRoleChangedRef.current = onRoleChanged;
  onAccessLostRef.current = onAccessLost;

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const inFlightRef = useRef(false);
  const failuresRef = useRef(0);
  const stoppedRef = useRef(false);

  const clearScheduled = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    setCollaborators([]);
    failuresRef.current = 0;
    stoppedRef.current = false;

    if (!enabled || !activeUserId) {
      return;
    }

    let disposed = false;

    const scheduleNext = () => {
      if (disposed || stoppedRef.current) return;
      if (document.visibilityState === "hidden") return;

      clearScheduled();
      const delay =
        failuresRef.current >= FAILURE_BACKOFF_THRESHOLD
          ? BACKOFF_POLL_MS
          : NORMAL_POLL_MS;

      timerRef.current = setTimeout(() => {
        void sendHeartbeat();
      }, delay);
    };

    const sendHeartbeat = async () => {
      if (disposed || stoppedRef.current || inFlightRef.current) {
        return;
      }
      if (document.visibilityState === "hidden") {
        return;
      }

      inFlightRef.current = true;
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const data = await presenceApi.heartbeat(documentId, controller.signal);
        if (disposed || stoppedRef.current) return;

        failuresRef.current = 0;
        setCollaborators(data.collaborators);
        onRoleChangedRef.current?.(data.effectiveRole);
      } catch (err) {
        if (disposed || controller.signal.aborted) return;

        if (
          err instanceof ApiClientError &&
          (err.status === 403 || err.status === 404)
        ) {
          stoppedRef.current = true;
          clearScheduled();
          onAccessLostRef.current?.(err.status, err.message);
          return;
        }

        failuresRef.current += 1;
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        inFlightRef.current = false;
        if (!disposed && !stoppedRef.current) {
          scheduleNext();
        }
      }
    };

    function handleVisibilityChange() {
      if (disposed || stoppedRef.current) return;
      if (document.visibilityState === "hidden") {
        clearScheduled();
      } else {
        void sendHeartbeat();
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    void sendHeartbeat();

    return () => {
      disposed = true;
      stoppedRef.current = true;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      clearScheduled();
      abortRef.current?.abort();
      abortRef.current = null;
      inFlightRef.current = false;
    };
  }, [activeUserId, clearScheduled, documentId, enabled]);

  return { collaborators };
}
