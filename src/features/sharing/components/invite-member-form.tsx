"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, Loader2, Search, UserPlus, X } from "lucide-react";
import type { ShareDTO, ShareRole, UserDTO } from "@/domain/types";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SHARE_ROLE_LABELS } from "@/features/sharing/utils/share-helpers";
import { usersApi } from "@/lib/api-client";
import { cn } from "@/lib/utils";

interface InviteMemberFormProps {
  users: UserDTO[];
  owner: UserDTO;
  shares: ShareDTO[];
  isInviting: boolean;
  onInvite: (
    email: string,
    role: ShareRole
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  onUpdateExistingRole: (share: ShareDTO, role: ShareRole) => Promise<boolean>;
}

export function InviteMemberForm({
  users,
  owner,
  shares,
  isInviting,
  onInvite,
  onUpdateExistingRole,
}: InviteMemberFormProps) {
  const listboxId = useId();
  const [query, setQuery] = useState("");
  const [selectedUser, setSelectedUser] = useState<UserDTO | null>(null);
  const [role, setRole] = useState<ShareRole>("VIEWER");
  const [error, setError] = useState<string | null>(null);
  const [alreadyShared, setAlreadyShared] = useState<ShareDTO | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [remoteUsers, setRemoteUsers] = useState<UserDTO[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const usesStaticList = users.length > 0;

  // Real-time debounced search against platform users when no static user list is passed
  useEffect(() => {
    if (usesStaticList || !isOpen || selectedUser) {
      return;
    }

    const controller = new AbortController();
    abortRef.current?.abort();
    abortRef.current = controller;

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await usersApi.search(query, controller.signal);
        if (!controller.signal.aborted) {
          setRemoteUsers(res.users);
        }
      } catch {
        if (!controller.signal.aborted) {
          setRemoteUsers([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [isOpen, query, selectedUser, usesStaticList]);

  const sharesByUserId = useMemo(() => {
    const map = new Map<string, ShareDTO>();
    for (const s of shares) {
      map.set(s.userId, s);
    }
    return map;
  }, [shares]);

  const candidates = useMemo(() => {
    const pool = usesStaticList
      ? users.filter((u) => {
          const q = query.trim().toLowerCase();
          if (!q) return true;
          return (
            u.name.toLowerCase().includes(q) ||
            u.email.toLowerCase().includes(q)
          );
        })
      : remoteUsers;

    return pool.filter((u) => u.id !== owner.id);
  }, [owner.id, query, remoteUsers, users, usesStaticList]);

  const selectableCandidates = useMemo(
    () => candidates.filter((u) => !sharesByUserId.has(u.id)),
    [candidates, sharesByUserId]
  );

  const showDropdown = isOpen && !selectedUser;

  function selectCandidate(user: UserDTO) {
    const existing = sharesByUserId.get(user.id);
    if (existing) {
      setAlreadyShared(existing);
      setSelectedUser(null);
      setQuery(user.name);
      setError(null);
      setIsOpen(false);
      setActiveIndex(-1);
      return;
    }

    setSelectedUser(user);
    setAlreadyShared(null);
    setError(null);
    setIsOpen(false);
    setActiveIndex(-1);
  }

  function clearSelection() {
    setSelectedUser(null);
    setQuery("");
    setError(null);
    setAlreadyShared(null);
    setIsOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isInviting) return;

    if (!selectedUser) {
      setError(
        "Search and select an existing registered user from the list above."
      );
      setIsOpen(true);
      return;
    }

    const existing = sharesByUserId.get(selectedUser.id);
    if (existing) {
      setAlreadyShared(existing);
      setError(null);
      return;
    }

    setError(null);
    setAlreadyShared(null);
    const result = await onInvite(selectedUser.email, role);
    if (result.ok) {
      setSelectedUser(null);
      setQuery("");
      setIsOpen(false);
      setActiveIndex(-1);
    } else {
      setError(result.error);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!showDropdown) {
      if (e.key === "ArrowDown" && candidates.length > 0) {
        e.preventDefault();
        setIsOpen(true);
        setActiveIndex(0);
      }
      return;
    }

    if (e.key === "ArrowDown" && candidates.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % candidates.length);
    } else if (e.key === "ArrowUp" && candidates.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev <= 0 ? candidates.length - 1 : prev - 1
      );
    } else if (e.key === "Enter" && activeIndex >= 0 && candidates[activeIndex]) {
      e.preventDefault();
      selectCandidate(candidates[activeIndex]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setIsOpen(false);
      setActiveIndex(-1);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          {selectedUser ? (
            <div className="flex h-9 items-center justify-between gap-2 rounded-md border border-primary/40 bg-primary/5 px-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <UserAvatar
                  name={selectedUser.name}
                  image={selectedUser.image}
                  avatarColor={selectedUser.avatarColor}
                  size="sm"
                  className="size-5 shrink-0"
                />
                <div className="flex min-w-0 items-baseline gap-1.5">
                  <span className="truncate text-xs font-medium text-foreground">
                    {selectedUser.name}
                  </span>
                  <span className="hidden truncate text-[11px] text-muted-foreground sm:inline">
                    {selectedUser.email}
                  </span>
                </div>
              </div>
              <button
                type="button"
                aria-label="Clear selected user"
                onClick={clearSelection}
                disabled={isInviting}
                className="inline-flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            </div>
          ) : (
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="text"
                role="combobox"
                aria-expanded={showDropdown}
                aria-controls={listboxId}
                aria-activedescendant={
                  activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined
                }
                aria-label="Search registered users"
                placeholder="Search platform users by name or email..."
                value={query}
                disabled={isInviting}
                onFocus={() => setIsOpen(true)}
                onBlur={() => setTimeout(() => setIsOpen(false), 160)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setError(null);
                  setAlreadyShared(null);
                  setIsOpen(true);
                  setActiveIndex(-1);
                }}
                onKeyDown={handleKeyDown}
                aria-invalid={error ? true : undefined}
                className="h-9 pr-8 pl-8 text-xs"
              />
              {isSearching && (
                <Loader2 className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 animate-spin text-muted-foreground" />
              )}
            </div>
          )}

          {showDropdown && (
            <div
              id={listboxId}
              role="listbox"
              aria-label="Matching platform users"
              className="absolute top-full right-0 left-0 z-50 mt-1 max-h-52 overflow-y-auto rounded-xl border border-border bg-popover p-1 shadow-lg"
            >
              {isSearching && candidates.length === 0 ? (
                <div className="flex items-center gap-2 px-2.5 py-2.5 text-xs text-muted-foreground">
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Searching registered users...</span>
                </div>
              ) : candidates.length === 0 ? (
                <div className="px-2.5 py-2.5 text-xs text-muted-foreground">
                  {query.trim()
                    ? `No registered users match "${query.trim()}". Only existing platform accounts can be added.`
                    : "No other registered users found yet."}
                </div>
              ) : (
                <ul className="space-y-0.5">
                  {candidates.map((user, idx) => {
                    const existingShare = sharesByUserId.get(user.id);
                    return (
                      <li
                        key={user.id}
                        id={`${listboxId}-opt-${idx}`}
                        role="option"
                        aria-selected={idx === activeIndex}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          selectCandidate(user);
                        }}
                        className={cn(
                          "flex cursor-pointer items-center justify-between gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors",
                          idx === activeIndex
                            ? "bg-accent text-accent-foreground"
                            : "hover:bg-muted/70"
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <UserAvatar
                            name={user.name}
                            image={user.image}
                            avatarColor={user.avatarColor}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-foreground">
                              {user.name}
                            </p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {user.email}
                            </p>
                          </div>
                        </div>

                        {existingShare ? (
                          <Badge
                            variant="secondary"
                            className="shrink-0 gap-1 text-[10px]"
                          >
                            <Check className="size-2.5" />
                            {SHARE_ROLE_LABELS[existingShare.role]}
                          </Badge>
                        ) : (
                          <span className="shrink-0 text-[10px] font-medium text-primary">
                            Select
                          </span>
                        )}
                      </li>
                    );
                  })}
                  {selectableCandidates.length === 0 && candidates.length > 0 && (
                    <li className="px-2 py-1 text-[11px] text-muted-foreground">
                      Click a user above to update their permission role.
                    </li>
                  )}
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Select
            value={role}
            onValueChange={(val) => {
              if (val) setRole(val as ShareRole);
            }}
            disabled={isInviting}
          >
            <SelectTrigger
              aria-label="Permission role"
              className="h-9 w-28 text-xs"
            >
              <SelectValue>{SHARE_ROLE_LABELS[role]}</SelectValue>
            </SelectTrigger>
            <SelectContent align="end">
              <SelectItem value="VIEWER">Viewer</SelectItem>
              <SelectItem value="COMMENTER">Commenter</SelectItem>
              <SelectItem value="EDITOR">Editor</SelectItem>
            </SelectContent>
          </Select>

          <Button
            type="submit"
            disabled={isInviting || !selectedUser}
            className="h-9 gap-1.5 px-3.5 text-xs"
          >
            {isInviting ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <UserPlus className="size-3.5" />
            )}
            Invite
          </Button>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}

      {alreadyShared && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs"
        >
          <span className="text-muted-foreground">
            {alreadyShared.user.name} already has{" "}
            <strong className="text-foreground">
              {SHARE_ROLE_LABELS[alreadyShared.role]}
            </strong>{" "}
            access.
          </span>
          {alreadyShared.role !== role && (
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={async () => {
                const ok = await onUpdateExistingRole(alreadyShared, role);
                if (ok) {
                  setAlreadyShared(null);
                  setQuery("");
                }
              }}
            >
              Change to {SHARE_ROLE_LABELS[role]}
            </Button>
          )}
        </div>
      )}
    </form>
  );
}
