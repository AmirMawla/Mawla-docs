"use client";

import { useId, useState } from "react";
import { Loader2, UserPlus } from "lucide-react";
import type { ShareDTO, ShareRole, UserDTO } from "@/domain/types";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  getInviteSuggestions,
  resolveInviteCandidate,
  SHARE_ROLE_LABELS,
} from "@/features/sharing/utils/share-helpers";
import { getInitials } from "@/lib/format/date";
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
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ShareRole>("VIEWER");
  const [error, setError] = useState<string | null>(null);
  const [alreadyShared, setAlreadyShared] = useState<ShareDTO | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const suggestions = getInviteSuggestions({
    query: email,
    users,
    ownerId: owner.id,
    shares,
  });

  const showSuggestions = isOpen && suggestions.length > 0;

  function selectSuggestion(user: UserDTO) {
    setEmail(user.email);
    setError(null);
    setAlreadyShared(null);
    setIsOpen(false);
    setActiveIndex(-1);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isInviting) return;

    const resolution = resolveInviteCandidate({
      rawEmail: email,
      users,
      owner,
      shares,
    });

    if (resolution.status === "already-shared") {
      setAlreadyShared(resolution.share);
      setError(null);
      setIsOpen(false);
      return;
    }

    if (resolution.status !== "ready") {
      setAlreadyShared(null);
      setError(resolution.error);
      return;
    }

    setError(null);
    setAlreadyShared(null);
    const result = await onInvite(resolution.user.email, role);
    if (result.ok) {
      setEmail("");
      setIsOpen(false);
      setActiveIndex(-1);
    } else {
      setError(result.error);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!showSuggestions) {
      if (e.key === "ArrowDown" && suggestions.length > 0) {
        e.preventDefault();
        setIsOpen(true);
        setActiveIndex(0);
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev <= 0 ? suggestions.length - 1 : prev - 1
      );
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      selectSuggestion(suggestions[activeIndex]);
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
          <Input
            type="email"
            role="combobox"
            aria-expanded={showSuggestions}
            aria-controls={listboxId}
            aria-activedescendant={
              activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined
            }
            aria-label="Team member email"
            placeholder="Add team member by email..."
            value={email}
            disabled={isInviting}
            onFocus={() => setIsOpen(true)}
            onBlur={() => setTimeout(() => setIsOpen(false), 150)}
            onChange={(e) => {
              setEmail(e.target.value);
              setError(null);
              setAlreadyShared(null);
              setIsOpen(true);
              setActiveIndex(-1);
            }}
            onKeyDown={handleKeyDown}
            aria-invalid={error ? true : undefined}
            className="h-9"
          />

          {showSuggestions && (
            <ul
              id={listboxId}
              role="listbox"
              aria-label="Team member suggestions"
              className="absolute top-full right-0 left-0 z-50 mt-1 max-h-48 overflow-y-auto rounded-lg border border-border bg-popover p-1 shadow-md"
            >
              {suggestions.map((user, idx) => (
                <li
                  key={user.id}
                  id={`${listboxId}-opt-${idx}`}
                  role="option"
                  aria-selected={idx === activeIndex}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    selectSuggestion(user);
                  }}
                  className={cn(
                    "flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition-colors",
                    idx === activeIndex
                      ? "bg-accent text-accent-foreground"
                      : "hover:bg-muted/70"
                  )}
                >
                  <Avatar size="sm">
                    <AvatarFallback
                      style={{ backgroundColor: user.avatarColor }}
                      className="text-[10px] font-semibold text-white"
                    >
                      {getInitials(user.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-foreground">
                      {user.name}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {user.email}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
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
              <SelectItem value="EDITOR">Editor</SelectItem>
            </SelectContent>
          </Select>

          <Button
            type="submit"
            disabled={isInviting}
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
                  setEmail("");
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
