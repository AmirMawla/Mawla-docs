"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { DocumentDTO } from "@/domain/types";
import { ApiClientError, documentsApi } from "@/lib/api-client";

export type SaveStatus = "saved" | "saving" | "unsaved" | "error";

const AUTOSAVE_DEBOUNCE_MS = 1500;
const AUTO_SNAPSHOT_INTERVAL_MS = 2 * 60 * 1000;
const RETRY_BACKOFF_MS = 1200;

interface UseDocumentAutosaveOptions {
  documentId: string;
  canEdit: boolean;
  onSaved?: (document: DocumentDTO) => void;
  onForbidden?: (message: string) => void;
}

export function useDocumentAutosave({
  documentId,
  canEdit,
  onSaved,
  onForbidden,
}: UseDocumentAutosaveOptions) {
  const [status, setStatus] = useState<SaveStatus>("saved");

  const canEditRef = useRef(canEdit);
  const onSavedRef = useRef(onSaved);
  const onForbiddenRef = useRef(onForbidden);
  canEditRef.current = canEdit;
  onSavedRef.current = onSaved;
  onForbiddenRef.current = onForbidden;

  const latestContentRef = useRef<string>("");
  const lastSavedContentRef = useRef<string>("");
  const lastSnapshotAtRef = useRef<number>(Date.now());
  const inFlightRef = useRef(false);
  const inFlightPromiseRef = useRef<Promise<boolean> | null>(null);
  const queuedSnapshotRef = useRef(false);
  const hasQueuedFollowUpRef = useRef(false);
  const autoRetriedRef = useRef(false);

  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  const clearTimers = useCallback(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  }, []);

  const syncBaseline = useCallback(
    (html: string) => {
      clearTimers();
      latestContentRef.current = html;
      lastSavedContentRef.current = html;
      lastSnapshotAtRef.current = Date.now();
      hasQueuedFollowUpRef.current = false;
      queuedSnapshotRef.current = false;
      autoRetriedRef.current = false;
      if (mountedRef.current) {
        setStatus("saved");
      }
    },
    [clearTimers]
  );

  const executeSave = useCallback(
    async (manualSnapshot: boolean): Promise<boolean> => {
      if (!canEditRef.current) return false;

      if (inFlightRef.current) {
        hasQueuedFollowUpRef.current = true;
        if (manualSnapshot) {
          queuedSnapshotRef.current = true;
        }
        return (await inFlightPromiseRef.current) ?? true;
      }

      const contentToSave = latestContentRef.current;
      if (!manualSnapshot && contentToSave === lastSavedContentRef.current) {
        if (mountedRef.current) setStatus("saved");
        return true;
      }

      const dueForAutoCheckpoint =
        !manualSnapshot &&
        contentToSave !== lastSavedContentRef.current &&
        Date.now() - lastSnapshotAtRef.current >= AUTO_SNAPSHOT_INTERVAL_MS;
      const shouldCreateSnapshot = manualSnapshot || dueForAutoCheckpoint;
      const snapshotSummary = manualSnapshot
        ? "Saved changes"
        : dueForAutoCheckpoint
          ? "Auto-saved checkpoint"
          : undefined;

      inFlightRef.current = true;
      if (mountedRef.current) {
        setStatus("saving");
      }

      let followUpSnapshot: boolean | null = null;
      let succeeded = false;

      const runPromise = (async (): Promise<boolean> => {
        try {
          const { document } = await documentsApi.update(documentId, {
            content: contentToSave,
            createSnapshot: shouldCreateSnapshot,
            ...(snapshotSummary ? { summary: snapshotSummary } : {}),
          });

          lastSavedContentRef.current = contentToSave;
          if (shouldCreateSnapshot) {
            lastSnapshotAtRef.current = Date.now();
          }
          autoRetriedRef.current = false;
          onSavedRef.current?.(document);

          if (manualSnapshot) {
            toast.success("Saved");
          }

          if (hasQueuedFollowUpRef.current) {
            followUpSnapshot = queuedSnapshotRef.current;
            hasQueuedFollowUpRef.current = false;
            queuedSnapshotRef.current = false;
          } else if (mountedRef.current) {
            setStatus(
              latestContentRef.current === lastSavedContentRef.current
                ? "saved"
                : "unsaved"
            );
          }
          succeeded = true;
          return true;
        } catch (err) {
          hasQueuedFollowUpRef.current = false;
          queuedSnapshotRef.current = false;

          if (err instanceof ApiClientError && err.status === 403) {
            if (mountedRef.current) setStatus("error");
            onForbiddenRef.current?.(err.message);
            return false;
          }

          if (!autoRetriedRef.current && mountedRef.current) {
            autoRetriedRef.current = true;
            setStatus("saving");
            retryTimerRef.current = setTimeout(() => {
              void executeSave(manualSnapshot);
            }, RETRY_BACKOFF_MS);
          } else if (mountedRef.current) {
            setStatus("error");
            if (manualSnapshot) {
              toast.error("Failed to save document");
            }
          }
          return false;
        } finally {
          inFlightRef.current = false;
          inFlightPromiseRef.current = null;
        }
      })();

      inFlightPromiseRef.current = runPromise;
      const result = await runPromise;

      if (followUpSnapshot !== null) {
        return executeSave(followUpSnapshot);
      }
      return succeeded ? result : false;
    },
    [documentId]
  );

  const handleContentChange = useCallback(
    (nextHtml: string) => {
      if (!canEditRef.current) return;
      latestContentRef.current = nextHtml;

      if (nextHtml === lastSavedContentRef.current && !inFlightRef.current) {
        clearTimers();
        setStatus("saved");
        return;
      }

      autoRetriedRef.current = false;
      if (!inFlightRef.current) {
        setStatus("unsaved");
      }

      clearTimers();
      debounceTimerRef.current = setTimeout(() => {
        void executeSave(false);
      }, AUTOSAVE_DEBOUNCE_MS);
    },
    [clearTimers, executeSave]
  );

  const saveNow = useCallback(async () => {
    if (!canEditRef.current) return;
    clearTimers();
    autoRetriedRef.current = false;
    await executeSave(true);
  }, [clearTimers, executeSave]);

  const retrySave = useCallback(async () => {
    if (!canEditRef.current) return;
    clearTimers();
    autoRetriedRef.current = true;
    await executeSave(false);
  }, [clearTimers, executeSave]);

  const flushPending = useCallback(async (): Promise<boolean> => {
    if (!canEditRef.current) return true;
    clearTimers();
    if (inFlightPromiseRef.current) {
      await inFlightPromiseRef.current;
    }
    if (latestContentRef.current === lastSavedContentRef.current) {
      return true;
    }
    return executeSave(false);
  }, [clearTimers, executeSave]);

  useEffect(() => {
    if (!canEdit) {
      clearTimers();
    }
  }, [canEdit, clearTimers]);

  useEffect(() => {
    mountedRef.current = true;

    function handleVisibilityChange() {
      if (document.visibilityState === "hidden") {
        flushPending();
      }
    }

    function handleBeforeUnload(event: BeforeUnloadEvent) {
      if (
        canEditRef.current &&
        latestContentRef.current !== lastSavedContentRef.current
      ) {
        event.preventDefault();
        event.returnValue = "";
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      mountedRef.current = false;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      flushPending();
      clearTimers();
    };
  }, [clearTimers, flushPending]);

  const syncRemoteBaseline = useCallback((html: string) => {
    // Only sync baseline cleanly if user has no local pending unsaved edits
    if (!inFlightRef.current && !debounceTimerRef.current) {
      latestContentRef.current = html;
      lastSavedContentRef.current = html;
      if (mountedRef.current) {
        setStatus("saved");
      }
    }
  }, []);

  return {
    status,
    syncBaseline,
    syncRemoteBaseline,
    handleContentChange,
    saveNow,
    retrySave,
    flushPending,
  };
}
