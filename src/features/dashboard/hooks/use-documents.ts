"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { DocumentListItemDTO } from "@/domain/types";
import { ApiClientError, documentsApi } from "@/lib/api-client";

interface UseDocumentsResult {
  owned: DocumentListItemDTO[];
  shared: DocumentListItemDTO[];
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  createDocument: (
    title?: string
  ) => Promise<(DocumentListItemDTO & { content: string }) | null>;
  renameDocument: (id: string, nextTitle: string) => Promise<boolean>;
  deleteDocument: (id: string) => Promise<boolean>;
  prependOwnedDocument: (doc: DocumentListItemDTO) => void;
}

export function useDocuments(activeUserId: string | null): UseDocumentsResult {
  const [owned, setOwned] = useState<DocumentListItemDTO[]>([]);
  const [shared, setShared] = useState<DocumentListItemDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const fetchDocuments = useCallback(async (silent = false) => {
    const requestId = ++requestIdRef.current;
    if (!silent) {
      setIsLoading(true);
    }
    setError(null);

    try {
      const data = await documentsApi.list();
      if (requestId !== requestIdRef.current) return;
      setOwned(data.owned);
      setShared(data.shared);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      if (!silent) {
        const message =
          err instanceof ApiClientError
            ? err.message
            : "Unable to load documents. Please try again.";
        setError(message);
      }
    } finally {
      if (requestId === requestIdRef.current && !silent) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!activeUserId) return;
    void fetchDocuments(false);
  }, [activeUserId, fetchDocuments]);

  useEffect(() => {
    if (!activeUserId) return;

    function handleFocus() {
      void fetchDocuments(true);
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        void fetchDocuments(true);
      }
    }

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [activeUserId, fetchDocuments]);

  const prependOwnedDocument = useCallback((doc: DocumentListItemDTO) => {
    setOwned((prev) => [doc, ...prev.filter((item) => item.id !== doc.id)]);
  }, []);

  const createDocument = useCallback(
    async (
      title?: string
    ): Promise<(DocumentListItemDTO & { content: string }) | null> => {
      try {
        const { document } = await documentsApi.create(
          title ? { title } : undefined
        );
        prependOwnedDocument(document);
        toast.success("Document created");
        return document;
      } catch (err) {
        const message =
          err instanceof ApiClientError
            ? err.message
            : "Failed to create document";
        toast.error(message);
        return null;
      }
    },
    [prependOwnedDocument]
  );

  const renameDocument = useCallback(
    async (id: string, nextTitle: string): Promise<boolean> => {
      const trimmed = nextTitle.trim();
      if (!trimmed || trimmed.length > 120) {
        toast.error("Title must be between 1 and 120 characters");
        return false;
      }

      const prevOwned = owned;
      const prevShared = shared;
      const now = new Date();

      const updateTitle = (items: DocumentListItemDTO[]) =>
        items.map((item) =>
          item.id === id ? { ...item, title: trimmed, updatedAt: now } : item
        );

      setOwned(updateTitle);
      setShared(updateTitle);

      try {
        const { document } = await documentsApi.update(id, { title: trimmed });
        const syncServer = (items: DocumentListItemDTO[]) =>
          items.map((item) =>
            item.id === id
              ? {
                  ...item,
                  title: document.title,
                  updatedAt: document.updatedAt,
                }
              : item
          );
        setOwned(syncServer);
        setShared(syncServer);
        toast.success("Document renamed");
        return true;
      } catch (err) {
        setOwned(prevOwned);
        setShared(prevShared);
        const message =
          err instanceof ApiClientError
            ? err.message
            : "Failed to rename document";
        toast.error(message);
        return false;
      }
    },
    [owned, shared]
  );

  const deleteDocument = useCallback(
    async (id: string): Promise<boolean> => {
      const prevOwned = owned;
      const prevShared = shared;

      setOwned((items) => items.filter((item) => item.id !== id));
      setShared((items) => items.filter((item) => item.id !== id));

      try {
        await documentsApi.delete(id);
        toast.success("Document deleted");
        return true;
      } catch (err) {
        setOwned(prevOwned);
        setShared(prevShared);
        const message =
          err instanceof ApiClientError
            ? err.message
            : "Failed to delete document";
        toast.error(message);
        return false;
      }
    },
    [owned, shared]
  );

  const refresh = useCallback(() => fetchDocuments(false), [fetchDocuments]);

  return {
    owned,
    shared,
    isLoading,
    error,
    refresh,
    createDocument,
    renameDocument,
    deleteDocument,
    prependOwnedDocument,
  };
}
