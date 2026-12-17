"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type {
  DocumentDTO,
  VersionDTO,
  VersionSummaryDTO,
} from "@/domain/types";
import { ApiClientError, versionsApi } from "@/lib/api-client";

interface UseVersionHistoryOptions {
  documentId: string;
  open: boolean;
}

export function useVersionHistory({
  documentId,
  open,
}: UseVersionHistoryOptions) {
  const [versions, setVersions] = useState<VersionSummaryDTO[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedVersion, setSelectedVersion] = useState<VersionDTO | null>(
    null
  );
  const [isLoadingList, setIsLoadingList] = useState(false);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [versionLimit, setVersionLimit] = useState(200);
  const [listError, setListError] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const listAbortRef = useRef<AbortController | null>(null);
  const previewAbortRef = useRef<AbortController | null>(null);
  const previewReqIdRef = useRef(0);

  const loadPreview = useCallback(
    async (versionId: string) => {
      previewAbortRef.current?.abort();
      const controller = new AbortController();
      previewAbortRef.current = controller;
      const reqId = ++previewReqIdRef.current;

      setIsLoadingPreview(true);
      setPreviewError(null);

      try {
        const { version } = await versionsApi.getById(
          documentId,
          versionId,
          controller.signal
        );
        if (reqId !== previewReqIdRef.current || controller.signal.aborted) {
          return;
        }
        setSelectedVersion(version);
      } catch (err) {
        if (controller.signal.aborted || reqId !== previewReqIdRef.current) {
          return;
        }
        setSelectedVersion(null);
        setPreviewError(
          err instanceof ApiClientError
            ? err.message
            : "Failed to load version preview"
        );
      } finally {
        if (reqId === previewReqIdRef.current) {
          setIsLoadingPreview(false);
        }
      }
    },
    [documentId]
  );

  const selectVersion = useCallback(
    (versionId: string) => {
      setSelectedId(versionId);
      void loadPreview(versionId);
    },
    [loadPreview]
  );

  const refreshList = useCallback(
    async (nextLimit = versionLimit) => {
      listAbortRef.current?.abort();
      const controller = new AbortController();
      listAbortRef.current = controller;

      setIsLoadingList(true);
      setListError(null);

      try {
        const { versions: items } = await versionsApi.list(
          documentId,
          controller.signal,
          nextLimit
        );
        if (controller.signal.aborted) return;

        setVersions(items);
        if (items.length > 0) {
          setSelectedId((prev) =>
            prev && items.some((v) => v.id === prev) ? prev : items[0].id
          );
          const initialId = items[0].id;
          void loadPreview(initialId);
        } else {
          setSelectedId(null);
          setSelectedVersion(null);
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        setListError(
          err instanceof ApiClientError
            ? err.message
            : "Unable to load version history"
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingList(false);
        }
      }
    },
    [documentId, loadPreview, versionLimit]
  );

  const loadAllVersions = useCallback(() => {
    setVersionLimit(500);
    void refreshList(500);
  }, [refreshList]);

  useEffect(() => {
    if (!open) {
      listAbortRef.current?.abort();
      previewAbortRef.current?.abort();
      return;
    }
    void refreshList();

    return () => {
      listAbortRef.current?.abort();
      previewAbortRef.current?.abort();
    };
  }, [open, refreshList]);

  const restoreSelected = useCallback(
    async (
      flushPending: () => Promise<boolean>,
      onRestored: (doc: DocumentDTO) => void
    ): Promise<boolean> => {
      if (!selectedId || isRestoring) return false;

      setIsRestoring(true);
      try {
        const flushed = await flushPending();
        if (!flushed) {
          toast.error("Could not save pending changes before restoring");
          return false;
        }

        const { document } = await versionsApi.restore(documentId, selectedId);
        onRestored(document);
        setAnnouncement("Version restored");
        toast.success("Version restored");
        await refreshList();
        return true;
      } catch (err) {
        toast.error(
          err instanceof ApiClientError
            ? err.message
            : "Failed to restore version"
        );
        return false;
      } finally {
        setIsRestoring(false);
      }
    },
    [documentId, isRestoring, refreshList, selectedId]
  );

  const selectedSummary =
    versions.find((v) => v.id === selectedId) ?? null;

  return {
    versions,
    selectedId,
    selectedSummary,
    selectedVersion,
    isLoadingList,
    isLoadingPreview,
    isRestoring,
    listError,
    previewError,
    announcement,
    selectVersion,
    refreshList,
    loadAllVersions,
    versionLimit,
    restoreSelected,
  };
}
