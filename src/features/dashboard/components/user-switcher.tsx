"use client";

import { useState } from "react";
import { Check, ChevronDown, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { UserDTO } from "@/domain/types";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getInitials } from "@/lib/format/date";
import { ApiClientError, usersApi } from "@/lib/api-client";

interface UserSwitcherProps {
  users: UserDTO[];
  currentUser: UserDTO | null;
  isLoading?: boolean;
  onUserSwitched: (user: UserDTO) => Promise<void> | void;
}

export function UserSwitcher({
  users,
  currentUser,
  isLoading = false,
  onUserSwitched,
}: UserSwitcherProps) {
  const [isSwitching, setIsSwitching] = useState(false);

  async function handleSelectUser(user: UserDTO) {
    if (!currentUser || user.id === currentUser.id || isSwitching) return;

    setIsSwitching(true);
    try {
      const { currentUser: nextUser } = await usersApi.switchSession(user.id);
      toast.success(`Switched to ${nextUser.name}`);
      await onUserSwitched(nextUser);
    } catch (error) {
      const message =
        error instanceof ApiClientError
          ? error.message
          : "Failed to switch user";
      toast.error(message);
    } finally {
      setIsSwitching(false);
    }
  }

  if (isLoading || !currentUser) {
    return (
      <div
        aria-label="Loading active user"
        className="flex h-8 w-36 animate-pulse items-center gap-2 rounded-lg border border-border/70 bg-muted/40 px-2.5"
      />
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            disabled={isSwitching}
            aria-label={`Switch demo account, current user ${currentUser.name}`}
            className="h-8 gap-2 rounded-lg border-border/80 bg-background px-2 font-normal transition-colors duration-150 hover:bg-muted/60"
          />
        }
      >
        <Avatar size="sm">
          <AvatarFallback
            style={{ backgroundColor: currentUser.avatarColor }}
            className="text-[10px] font-semibold text-white"
          >
            {getInitials(currentUser.name)}
          </AvatarFallback>
        </Avatar>
        <span className="hidden max-w-[120px] truncate text-xs font-medium sm:inline">
          {currentUser.name}
        </span>
        <span className="hidden rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground md:inline">
          Demo account
        </span>
        {isSwitching ? (
          <Loader2 className="size-3.5 animate-spin text-muted-foreground" />
        ) : (
          <ChevronDown className="size-3.5 text-muted-foreground" />
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-64 p-1.5">
        <DropdownMenuLabel className="flex flex-col gap-0.5 px-2 py-1.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Demo account
          </span>
          <span className="truncate text-xs font-medium text-foreground">
            {currentUser.email}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {users.map((user) => {
          const isCurrent = user.id === currentUser.id;
          return (
            <DropdownMenuItem
              key={user.id}
              onClick={() => handleSelectUser(user)}
              className="flex cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1.5"
            >
              <div className="flex min-w-0 items-center gap-2.5">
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
              </div>
              {isCurrent && <Check className="size-3.5 shrink-0 text-primary" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
