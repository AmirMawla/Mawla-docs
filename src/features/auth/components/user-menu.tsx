"use client";

import Link from "next/link";
import { LogOut, Settings } from "lucide-react";
import { signOut, useSession } from "next-auth/react";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function UserMenu() {
  const { data: session, status } = useSession();

  if (status === "loading") {
    return (
      <div
        aria-label="Loading profile"
        className="h-8 w-28 animate-pulse rounded-lg bg-muted"
      />
    );
  }

  const user = session?.user;
  if (!user) {
    return null;
  }

  const displayName = user.name ?? user.email ?? "Account";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label="Account menu"
            className="h-8 gap-2 rounded-lg border border-transparent px-2 text-xs font-medium hover:border-border/70 hover:bg-muted/60"
          />
        }
      >
        <UserAvatar
          name={displayName}
          image={user.image}
          avatarColor={user.avatarColor}
          size="sm"
        />
        <span className="hidden max-w-28 truncate text-foreground sm:inline">
          {displayName}
        </span>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-60">
        <div className="flex items-center gap-2.5 px-2.5 py-2">
          <UserAvatar
            name={displayName}
            image={user.image}
            avatarColor={user.avatarColor}
            size="default"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-foreground">
              {displayName}
            </p>
            {user.email ? (
              <p className="truncate text-[11px] text-muted-foreground">
                {user.email}
              </p>
            ) : null}
          </div>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          render={<Link href="/profile" />}
          className="cursor-pointer gap-2"
        >
          <Settings className="size-3.5 text-muted-foreground" />
          Profile &amp; settings
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={async () => {
            await signOut({ redirect: false });
            window.location.assign("/login");
          }}
          className="cursor-pointer gap-2 text-destructive focus:text-destructive"
        >
          <LogOut className="size-3.5" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
