"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type {
  DocumentDetailDTO,
  DocumentDTO,
  Role,
  ShareDTO,
  UserDTO,
} from "@/domain/types";
import { validateDocumentTitle } from "@/features/editor/utils/editor-helpers";
import { ApiClientError, documentsApi, usersApi } from "@/lib/api-client";

export type EditorScreenState =
  | "loading"
  | "ready"
  | "not-found"
  | "forbidden"
  | "error";

const VIEWER_ROLE: Role = "VIEWER";

export function useDocumentEditor(documentId: string) {
  const [users, setUsers] = useState<UserDTO[]>([]);
  const [currentUser, setCurrentUser] = useState<UserDTO | null>(null);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);

  const [document, setDocument] = useState<DocumentDetailDTO | null>(null);
  const [effectiveRole, setEffectiveRole] = useState<Role | null>(null);
  const [screenState, setScreenState] = useState<EditorScreenState>("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [contentSyncKey, setContentSyncKey] = useState(0);
  const [accessRevokedNotice, setAccessRevokedNotice] = useState(false);

  const requestIdRef = useRef(0);

  const fetchDocument = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setScreenState("loading");
    setErrorMessage(null);
    setAccessRevokedNotice(false);

    try {
      const data = await documentsApi.getById(documentId);
      if (requestId !== requestIdRef.current) return;

      setDocument(data.document);
      setEffectiveRole(data.effectiveRole);
      setScreenState("ready");
      setContentSyncKey((prev) => prev + 1);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;

      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
        if (err.status === 404) {
          setScreenState("not-found");
          return;
        }
        if (err.status === 403) {
          setScreenState("forbidden");
          return;
        }
      } else {
        setErrorMessage("Unable to load document.");
      }
      setScreenState("error");
    }
  }, [documentId]);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      setIsLoadingUsers(true);
      try {
        const userData = await usersApi.list();
        if (cancelled) return;
        setUsers(userData.users);
        setCurrentUser(userData.currentUser);
      } catch {
        // Proceed to fetch document using cookie fallback
      } finally {
        if (!cancelled) setIsLoadingUsers(false);
      }

      if (!cancelled) {
        await fetchDocument();
      }
    }

    void init();
    return () => {
      cancelled = true;
    };
  }, [fetchDocument]);

  const handleUserSwitched = useCallback(
    async (nextUser: UserDTO) => {
      setCurrentUser(nextUser);
      await fetchDocument();
    },
    [fetchDocument]
  );

  const handleAccessRevoked = useCallback((message?: string) => {
    setEffectiveRole(VIEWER_ROLE);
    setAccessRevokedNotice(true);
    toast.error(
      message || "Your edit access was revoked. Switched to view-only mode."
    );
  }, []);

  const applySavedDocument = useCallback((saved: DocumentDTO) => {
    setDocument((prev) =>
      prev
        ? {
            ...prev,
            title: saved.title,
            content: saved.content,
            updatedAt: saved.updatedAt,
          }
        : prev
    );
  }, []);

  const applyRestoredDocument = useCallback((restored: DocumentDTO) => {
    setDocument((prev) =>
      prev
        ? {
            ...prev,
            title: restored.title,
            content: restored.content,
            updatedAt: restored.updatedAt,
          }
        : prev
    );
    setContentSyncKey((prev) => prev + 1);
  }, []);

  const handleSharesChanged = useCallback((shares: ShareDTO[]) => {
    setDocument((prev) => (prev ? { ...prev, shares } : prev));
  }, []);

  const handleLiveRoleSync = useCallback(
    (nextRole: Role) => {
      setEffectiveRole((prevRole) => {
        if (!prevRole || prevRole === nextRole) return prevRole;

        if (nextRole === VIEWER_ROLE) {
          setAccessRevokedNotice(true);
          toast.info("Your access was changed to view-only.");
        } else {
          setAccessRevokedNotice(false);
          toast.success("You now have edit access.");
        }
        return nextRole;
      });
    },
    []
  );

  const handleAccessLost = useCallback((status: 403 | 404, message: string) => {
    setErrorMessage(message);
    setDocument(null);
    setEffectiveRole(null);
    setScreenState(status === 404 ? "not-found" : "forbidden");
  }, []);

  const saveTitle = useCallback(
    async (rawTitle: string): Promise<boolean> => {
      if (!document) return false;

      const validation = validateDocumentTitle(rawTitle);
      if (!validation.valid) {
        toast.error(validation.error);
        return false;
      }

      if (validation.title === document.title) {
        return true;
      }

      const previousTitle = document.title;
      setDocument((prev) =>
        prev ? { ...prev, title: validation.title } : prev
      );

      try {
        const { document: updated } = await documentsApi.update(document.id, {
          title: validation.title,
        });
        applySavedDocument(updated);
        return true;
      } catch (err) {
        setDocument((prev) => (prev ? { ...prev, title: previousTitle } : prev));
        if (err instanceof ApiClientError && err.status === 403) {
          handleAccessRevoked(err.message);
          return false;
        }
        toast.error(
          err instanceof ApiClientError
            ? err.message
            : "Failed to update document title"
        );
        return false;
      }
    },
    [applySavedDocument, document, handleAccessRevoked]
  );

  return {
    users,
    currentUser,
    isLoadingUsers,
    document,
    effectiveRole,
    screenState,
    errorMessage,
    contentSyncKey,
    accessRevokedNotice,
    retryLoad: fetchDocument,
    handleUserSwitched,
    handleAccessRevoked,
    handleSharesChanged,
    handleLiveRoleSync,
    handleAccessLost,
    applySavedDocument,
    applyRestoredDocument,
    saveTitle,
  };
}
