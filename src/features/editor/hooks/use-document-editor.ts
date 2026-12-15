"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import type { DocumentPageSetup } from "@/domain/page-setup";
import type {
  DocumentDetailDTO,
  DocumentDTO,
  LinkAccess,
  Role,
  ShareDTO,
  ShareRole,
  UserDTO,
} from "@/domain/types";
import { validateDocumentTitle } from "@/features/editor/utils/editor-helpers";
import { ApiClientError, documentsApi } from "@/lib/api-client";

export type EditorScreenState =
  | "loading"
  | "ready"
  | "not-found"
  | "forbidden"
  | "error";

const VIEWER_ROLE: Role = "VIEWER";

export function useDocumentEditor(documentId: string) {
  const { data: session } = useSession();

  const currentUser: UserDTO | null = useMemo(() => {
    if (!session?.user?.id) return null;
    return {
      id: session.user.id,
      name: session.user.name ?? session.user.email ?? "User",
      email: session.user.email ?? "",
      avatarColor: session.user.avatarColor ?? "#2563eb",
      image: session.user.image ?? null,
    };
  }, [session?.user]);

  const [document, setDocument] = useState<DocumentDetailDTO | null>(null);
  const [effectiveRole, setEffectiveRole] = useState<Role | null>(null);
  const [screenState, setScreenState] = useState<EditorScreenState>("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [wsCollabAvailable, setWsCollabAvailable] = useState<boolean | null>(
    null
  );
  const [contentSyncKey, setContentSyncKey] = useState(0);
  const [restoreEvent, setRestoreEvent] = useState<{
    key: number;
    content: string;
  } | null>(null);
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
      setWsCollabAvailable(
        typeof data.wsCollabAvailable === "boolean"
          ? data.wsCollabAvailable
          : false
      );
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
    void fetchDocument();
  }, [fetchDocument]);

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
    setContentSyncKey((prev) => {
      const next = prev + 1;
      setRestoreEvent({ key: next, content: restored.content });
      return next;
    });
  }, []);

  const applyRemoteTitle = useCallback(
    (title: string, updatedAt: string) => {
      setDocument((prev) =>
        prev
          ? {
              ...prev,
              title,
              updatedAt: new Date(updatedAt),
            }
          : prev
      );
    },
    []
  );

  const applyRemoteSaved = useCallback((updatedAt: string) => {
    setDocument((prev) =>
      prev
        ? {
            ...prev,
            updatedAt: new Date(updatedAt),
          }
        : prev
    );
  }, []);

  const refreshMetadata = useCallback(async () => {
    try {
      const data = await documentsApi.getById(documentId);
      setDocument((prev) =>
        prev
          ? {
              ...prev,
              title: data.document.title,
              shares: data.document.shares,
              linkAccess: data.document.linkAccess,
              linkRole: data.document.linkRole,
              owner: data.document.owner,
              ownerId: data.document.ownerId,
              updatedAt: data.document.updatedAt,
            }
          : data.document
      );
      setEffectiveRole(data.effectiveRole);
    } catch {
      // Ignore background refresh errors
    }
  }, [documentId]);

  const handleSharesChanged = useCallback((shares: ShareDTO[]) => {
    setDocument((prev) => (prev ? { ...prev, shares } : prev));
  }, []);

  const handleLinkAccessChanged = useCallback(
    (next: { linkAccess: LinkAccess; linkRole: ShareRole }) => {
      setDocument((prev) =>
        prev
          ? { ...prev, linkAccess: next.linkAccess, linkRole: next.linkRole }
          : prev
      );
    },
    []
  );

  const handleOwnershipTransferred = useCallback((detail: DocumentDetailDTO) => {
    setDocument(detail);
    setEffectiveRole("EDITOR");
    toast.info("Ownership transferred — you now have Editor access.");
  }, []);

  const handleLiveRoleSync = useCallback(
    (nextRole: Role) => {
      setEffectiveRole((prevRole) => {
        if (!prevRole || prevRole === nextRole) return prevRole;

    if (nextRole === VIEWER_ROLE) {
          setAccessRevokedNotice(true);
          toast.info("Your access was changed to view-only.");
        } else if (nextRole === "COMMENTER") {
          setAccessRevokedNotice(false);
          toast.info("Your access is now Commenter (Suggesting mode).");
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

  const savePageSetup = useCallback(
    async (nextSetup: DocumentPageSetup): Promise<void> => {
      if (!document) return;
      const previous = document.pageSetup;
      setDocument((prev) => (prev ? { ...prev, pageSetup: nextSetup } : prev));
      try {
        const { document: updated } = await documentsApi.update(document.id, {
          pageSetup: nextSetup,
        });
        setDocument((prev) =>
          prev
            ? {
                ...prev,
                pageSetup: updated.pageSetup ?? nextSetup,
                updatedAt: updated.updatedAt,
              }
            : prev
        );
        toast.success("Page setup updated");
      } catch (err) {
        setDocument((prev) =>
          prev ? { ...prev, pageSetup: previous } : prev
        );
        toast.error(
          err instanceof ApiClientError
            ? err.message
            : "Failed to save page setup"
        );
      }
    },
    [document]
  );

  const refreshDocumentSilently = useCallback(async () => {
    try {
      const data = await documentsApi.getById(documentId);
      setDocument(data.document);
      setEffectiveRole(data.effectiveRole);
    } catch {
      // Ignore silent refresh error
    }
  }, [documentId]);

  return {
    currentUser,
    document,
    effectiveRole,
    wsCollabAvailable,
    screenState,
    errorMessage,
    contentSyncKey,
    restoreEvent,
    accessRevokedNotice,
    retryLoad: fetchDocument,
    refreshDocumentSilently,
    handleAccessRevoked,
    handleSharesChanged,
    handleLinkAccessChanged,
    handleOwnershipTransferred,
    handleLiveRoleSync,
    handleAccessLost,
    applySavedDocument,
    applyRestoredDocument,
    applyRemoteTitle,
    applyRemoteSaved,
    refreshMetadata,
    saveTitle,
    savePageSetup,
  };
}
