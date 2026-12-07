"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import type { ShareDTO, ShareRole } from "@/domain/types";
import { ApiClientError, sharesApi } from "@/lib/api-client";

interface UseDocumentSharesOptions {
  documentId: string;
  initialShares: ShareDTO[];
  onSharesChanged?: (shares: ShareDTO[]) => void;
}

export function useDocumentShares({
  documentId,
  initialShares,
  onSharesChanged,
}: UseDocumentSharesOptions) {
  const [shares, setShares] = useState<ShareDTO[]>(initialShares);
  const [isInviting, setIsInviting] = useState(false);
  const [busyUserIds, setBusyUserIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setShares(initialShares);
  }, [initialShares]);

  const setUserBusy = useCallback((userId: string, busy: boolean) => {
    setBusyUserIds((prev) => {
      if (!busy) {
        const next = { ...prev };
        delete next[userId];
        return next;
      }
      return { ...prev, [userId]: true };
    });
  }, []);

  const inviteOrUpdate = useCallback(
    async (
      email: string,
      role: ShareRole,
      options?: { silentToast?: boolean }
    ): Promise<{ ok: true } | { ok: false; error: string }> => {
      setIsInviting(true);
      try {
        const { shares: updated } = await sharesApi.grantOrUpdate(documentId, {
          email,
          role,
        });
        setShares(updated);
        onSharesChanged?.(updated);

        if (!options?.silentToast) {
          const target = updated.find(
            (s) => s.user.email.toLowerCase() === email.trim().toLowerCase()
          );
          toast.success(
            target ? `Shared with ${target.user.name}` : "Sharing updated"
          );
        }
        return { ok: true };
      } catch (err) {
        const message =
          err instanceof ApiClientError
            ? err.status === 404
              ? "No team member with that email."
              : err.message
            : "Failed to update sharing.";
        toast.error(message);
        return { ok: false, error: message };
      } finally {
        setIsInviting(false);
      }
    },
    [documentId, onSharesChanged]
  );

  const changeRole = useCallback(
    async (share: ShareDTO, nextRole: ShareRole): Promise<boolean> => {
      if (share.role === nextRole) return true;

      const previous = shares;
      const optimistic = shares.map((item) =>
        item.userId === share.userId ? { ...item, role: nextRole } : item
      );
      setShares(optimistic);
      setUserBusy(share.userId, true);

      try {
        const { shares: updated } = await sharesApi.grantOrUpdate(documentId, {
          email: share.user.email,
          role: nextRole,
        });
        setShares(updated);
        onSharesChanged?.(updated);
        toast.success(`Updated ${share.user.name} to ${nextRole.toLowerCase()}`);
        return true;
      } catch (err) {
        setShares(previous);
        toast.error(
          err instanceof ApiClientError
            ? err.message
            : "Failed to update member role"
        );
        return false;
      } finally {
        setUserBusy(share.userId, false);
      }
    },
    [documentId, onSharesChanged, setUserBusy, shares]
  );

  const revokeShare = useCallback(
    async (share: ShareDTO): Promise<boolean> => {
      const previous = shares;
      const optimistic = shares.filter((item) => item.userId !== share.userId);
      setShares(optimistic);
      setUserBusy(share.userId, true);

      try {
        const { shares: updated } = await sharesApi.revoke(
          documentId,
          share.userId
        );
        setShares(updated);
        onSharesChanged?.(updated);
        toast.success(`Removed ${share.user.name}`, {
          action: {
            label: "Undo",
            onClick: () => {
              void inviteOrUpdate(share.user.email, share.role);
            },
          },
        });
        return true;
      } catch (err) {
        setShares(previous);
        toast.error(
          err instanceof ApiClientError
            ? err.message
            : "Failed to remove access"
        );
        return false;
      } finally {
        setUserBusy(share.userId, false);
      }
    },
    [documentId, inviteOrUpdate, onSharesChanged, setUserBusy, shares]
  );

  return {
    shares,
    isInviting,
    busyUserIds,
    inviteOrUpdate,
    changeRole,
    revokeShare,
  };
}
