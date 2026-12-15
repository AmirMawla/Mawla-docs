"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import type { CommentDTO, UserDTO } from "@/domain/types";
import {
  countComments,
  validateCommentBody,
} from "@/features/comments/utils/comment-helpers";
import { ApiClientError, commentsApi } from "@/lib/api-client";

const OPEN_POLL_MS = 5000;
const BACKGROUND_POLL_MS = 10_000;

interface UseCommentsOptions {
  documentId: string;
  initialComments: CommentDTO[];
  isOpen: boolean;
  enabled: boolean;
}

export function useComments({
  documentId,
  initialComments,
  isOpen,
  enabled,
}: UseCommentsOptions) {
  const [comments, setComments] = useState<CommentDTO[]>(initialComments);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const inFlightRef = useRef(false);
  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;

  useEffect(() => {
    setComments(initialComments);
    setError(null);
  }, [initialComments]);

  const clearScheduled = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const fetchComments = useCallback(
    async (showLoader = false) => {
      if (!enabled || inFlightRef.current) return;
      if (document.visibilityState === "hidden") return;

      inFlightRef.current = true;
      const controller = new AbortController();
      abortRef.current = controller;

      if (showLoader) {
        setIsLoading(true);
      }

      try {
        const data = await commentsApi.list(documentId, controller.signal);
        if (controller.signal.aborted) return;
        setComments(data.comments);
        setError(null);
      } catch (err) {
        if (controller.signal.aborted) return;
        if (showLoader) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : "Failed to load comments"
          );
        }
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        inFlightRef.current = false;
        if (showLoader) {
          setIsLoading(false);
        }
      }
    },
    [documentId, enabled]
  );

  useEffect(() => {
    if (!enabled) {
      clearScheduled();
      abortRef.current?.abort();
      return;
    }

    let disposed = false;

    const scheduleNext = () => {
      if (disposed || document.visibilityState === "hidden") return;
      clearScheduled();
      const delay = isOpenRef.current ? OPEN_POLL_MS : BACKGROUND_POLL_MS;
      timerRef.current = setTimeout(() => {
        void tick();
      }, delay);
    };

    const tick = async () => {
      if (disposed) return;
      await fetchComments(false);
      if (!disposed) scheduleNext();
    };

    function handleVisibilityChange() {
      if (disposed) return;
      if (document.visibilityState === "hidden") {
        clearScheduled();
      } else {
        void tick();
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    if (isOpen) {
      void fetchComments(comments.length === 0).then(() => {
        if (!disposed) scheduleNext();
      });
    } else {
      scheduleNext();
    }

    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      clearScheduled();
      abortRef.current?.abort();
      abortRef.current = null;
      inFlightRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documentId, enabled, isOpen, clearScheduled, fetchComments]);

  const addComment = useCallback(
    async (
      rawBody: string,
      author: UserDTO | null,
      options?: { parentId?: string | null; anchorText?: string | null }
    ): Promise<
      { ok: true; comment: CommentDTO } | { ok: false; error: string }
    > => {
      const validation = validateCommentBody(rawBody);
      if (!validation.valid) {
        return { ok: false, error: validation.error };
      }

      const tempId = `temp-${Date.now()}`;
      const optimisticComment: CommentDTO | null = author
        ? {
            id: tempId,
            documentId,
            authorId: author.id,
            parentId: options?.parentId ?? null,
            anchorText: options?.anchorText ?? null,
            body: validation.body,
            resolved: false,
            createdAt: new Date(),
            author,
          }
        : null;

      if (optimisticComment) {
        setComments((prev) => [...prev, optimisticComment]);
      }

      setIsSubmitting(true);
      try {
        const { comment } = await commentsApi.create(
          documentId,
          validation.body,
          options
        );
        setComments((prev) => {
          if (!optimisticComment) return [...prev, comment];
          return prev.map((item) => (item.id === tempId ? comment : item));
        });
        setAnnouncement(options?.parentId ? "Reply added" : "Comment added");
        return { ok: true, comment };
      } catch (err) {
        if (optimisticComment) {
          setComments((prev) => prev.filter((item) => item.id !== tempId));
        }
        const message =
          err instanceof ApiClientError
            ? err.message
            : "Failed to add comment";
        toast.error(message);
        return { ok: false, error: message };
      } finally {
        setIsSubmitting(false);
      }
    },
    [documentId]
  );

  const toggleResolved = useCallback(
    async (comment: CommentDTO): Promise<boolean> => {
      const nextResolved = !comment.resolved;
      const previous = comments;

      setComments((prev) =>
        prev.map((item) =>
          item.id === comment.id ? { ...item, resolved: nextResolved } : item
        )
      );

      try {
        const { comment: updated } = await commentsApi.toggleResolved(
          documentId,
          comment.id,
          nextResolved
        );
        setComments((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
        setAnnouncement(
          updated.resolved ? "Comment resolved" : "Comment reopened"
        );
        return true;
      } catch (err) {
        setComments(previous);
        toast.error(
          err instanceof ApiClientError
            ? err.message
            : "Failed to update comment"
        );
        return false;
      }
    },
    [comments, documentId]
  );

  const counts = useMemo(() => countComments(comments), [comments]);

  return {
    comments,
    counts,
    isLoading,
    isSubmitting,
    error,
    announcement,
    retry: () => fetchComments(true),
    refreshComments: () => fetchComments(false),
    addComment,
    toggleResolved,
  };
}
