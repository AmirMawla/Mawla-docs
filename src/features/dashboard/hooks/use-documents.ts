"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { DocumentListItemDTO, FolderDTO } from "@/domain/types";
import { ApiClientError, documentsApi, foldersApi } from "@/lib/api-client";

interface CreateDocumentInput {
  title?: string;
  content?: string;
  folderId?: string | null;
  tags?: string[];
}

interface UseDocumentsResult {
  owned: DocumentListItemDTO[];
  shared: DocumentListItemDTO[];
  trashed: DocumentListItemDTO[];
  folders: FolderDTO[];
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  createDocument: (
    input?: CreateDocumentInput | string
  ) => Promise<(DocumentListItemDTO & { content: string }) | null>;
  renameDocument: (id: string, nextTitle: string) => Promise<boolean>;
  deleteDocument: (id: string, permanent?: boolean) => Promise<boolean>;
  restoreDocument: (doc: DocumentListItemDTO) => Promise<boolean>;
  toggleStar: (doc: DocumentListItemDTO) => Promise<boolean>;
  moveToFolder: (
    doc: DocumentListItemDTO,
    folderId: string | null
  ) => Promise<boolean>;
  updateTags: (doc: DocumentListItemDTO, tags: string[]) => Promise<boolean>;
  createFolder: (
    name: string,
    parentId?: string | null
  ) => Promise<FolderDTO | null>;
  deleteFolder: (id: string) => Promise<boolean>;
  prependOwnedDocument: (doc: DocumentListItemDTO) => void;
}

export function useDocuments(activeUserId: string | null): UseDocumentsResult {
  const [owned, setOwned] = useState<DocumentListItemDTO[]>([]);
  const [shared, setShared] = useState<DocumentListItemDTO[]>([]);
  const [trashed, setTrashed] = useState<DocumentListItemDTO[]>([]);
  const [folders, setFolders] = useState<FolderDTO[]>([]);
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
      const [docsRes, foldersRes] = await Promise.all([
        documentsApi.list(),
        foldersApi.list(),
      ]);
      if (requestId !== requestIdRef.current) return;
      setOwned(docsRes.owned);
      setShared(docsRes.shared);
      setTrashed(docsRes.trashed ?? []);
      setFolders(foldersRes.folders);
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
      input?: CreateDocumentInput | string
    ): Promise<(DocumentListItemDTO & { content: string }) | null> => {
      try {
        const payload = typeof input === "string" ? { title: input } : input;
        const { document } = await documentsApi.create(payload);
        prependOwnedDocument(document);
        void fetchDocuments(true);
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
    [fetchDocuments, prependOwnedDocument]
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
        toast.error(
          err instanceof ApiClientError
            ? err.message
            : "Failed to rename document"
        );
        return false;
      }
    },
    [owned, shared]
  );

  const deleteDocument = useCallback(
    async (id: string, permanent = false): Promise<boolean> => {
      const prevOwned = owned;
      const prevShared = shared;
      const prevTrashed = trashed;
      const movingDoc = owned.find((d) => d.id === id);

      if (permanent) {
        setTrashed((items) => items.filter((item) => item.id !== id));
      } else {
        setOwned((items) => items.filter((item) => item.id !== id));
        setShared((items) => items.filter((item) => item.id !== id));
        if (movingDoc) {
          setTrashed((items) => [
            { ...movingDoc, deletedAt: new Date() },
            ...items,
          ]);
        }
      }

      try {
        await documentsApi.delete(id, permanent);
        toast.success(
          permanent ? "Document permanently deleted" : "Moved to Trash"
        );
        void fetchDocuments(true);
        return true;
      } catch (err) {
        setOwned(prevOwned);
        setShared(prevShared);
        setTrashed(prevTrashed);
        toast.error(
          err instanceof ApiClientError
            ? err.message
            : "Failed to delete document"
        );
        return false;
      }
    },
    [fetchDocuments, owned, shared, trashed]
  );

  const restoreDocument = useCallback(
    async (doc: DocumentListItemDTO): Promise<boolean> => {
      const prevOwned = owned;
      const prevTrashed = trashed;

      setTrashed((items) => items.filter((item) => item.id !== doc.id));
      setOwned((items) => [{ ...doc, deletedAt: null }, ...items]);

      try {
        await documentsApi.updateMetadata(doc.id, { restore: true });
        toast.success("Document restored from Trash");
        void fetchDocuments(true);
        return true;
      } catch (err) {
        setOwned(prevOwned);
        setTrashed(prevTrashed);
        toast.error(
          err instanceof ApiClientError
            ? err.message
            : "Failed to restore document"
        );
        return false;
      }
    },
    [fetchDocuments, owned, trashed]
  );

  const toggleStar = useCallback(
    async (doc: DocumentListItemDTO): Promise<boolean> => {
      const nextStar = !doc.isStarred;
      const patchList = (items: DocumentListItemDTO[]) =>
        items.map((item) =>
          item.id === doc.id ? { ...item, isStarred: nextStar } : item
        );
      setOwned(patchList);
      setShared(patchList);

      try {
        await documentsApi.updateMetadata(doc.id, { isStarred: nextStar });
        return true;
      } catch (err) {
        void fetchDocuments(true);
        toast.error(
          err instanceof ApiClientError
            ? err.message
            : "Failed to update favorite"
        );
        return false;
      }
    },
    [fetchDocuments]
  );

  const moveToFolder = useCallback(
    async (
      doc: DocumentListItemDTO,
      folderId: string | null
    ): Promise<boolean> => {
      setOwned((items) =>
        items.map((item) =>
          item.id === doc.id ? { ...item, folderId } : item
        )
      );
      try {
        await documentsApi.updateMetadata(doc.id, { folderId });
        void fetchDocuments(true);
        toast.success(folderId ? "Moved to folder" : "Removed from folder");
        return true;
      } catch (err) {
        void fetchDocuments(true);
        toast.error(
          err instanceof ApiClientError
            ? err.message
            : "Failed to move document"
        );
        return false;
      }
    },
    [fetchDocuments]
  );

  const updateTags = useCallback(
    async (doc: DocumentListItemDTO, tags: string[]): Promise<boolean> => {
      setOwned((items) =>
        items.map((item) => (item.id === doc.id ? { ...item, tags } : item))
      );
      try {
        await documentsApi.updateMetadata(doc.id, { tags });
        toast.success("Tags updated");
        return true;
      } catch (err) {
        void fetchDocuments(true);
        toast.error(
          err instanceof ApiClientError ? err.message : "Failed to update tags"
        );
        return false;
      }
    },
    [fetchDocuments]
  );

  const createFolder = useCallback(
    async (name: string, parentId?: string | null): Promise<FolderDTO | null> => {
      try {
        const { folder } = await foldersApi.create({ name, parentId });
        setFolders((prev) =>
          [...prev, folder].sort((a, b) => a.name.localeCompare(b.name))
        );
        toast.success(`Folder "${folder.name}" created`);
        return folder;
      } catch (err) {
        toast.error(
          err instanceof ApiClientError
            ? err.message
            : "Failed to create folder"
        );
        return null;
      }
    },
    []
  );

  const deleteFolder = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        await foldersApi.delete(id);
        setFolders((prev) => prev.filter((f) => f.id !== id));
        setOwned((prev) =>
          prev.map((d) => (d.folderId === id ? { ...d, folderId: null } : d))
        );
        toast.success("Folder deleted (documents kept in All Documents)");
        return true;
      } catch (err) {
        toast.error(
          err instanceof ApiClientError
            ? err.message
            : "Failed to delete folder"
        );
        return false;
      }
    },
    []
  );

  const refresh = useCallback(() => fetchDocuments(false), [fetchDocuments]);

  return {
    owned,
    shared,
    trashed,
    folders,
    isLoading,
    error,
    refresh,
    createDocument,
    renameDocument,
    deleteDocument,
    restoreDocument,
    toggleStar,
    moveToFolder,
    updateTags,
    createFolder,
    deleteFolder,
    prependOwnedDocument,
  };
}
