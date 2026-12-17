"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  Check,
  KeyRound,
  Loader2,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import type { UserProfileDTO } from "@/domain/types";
import { AppNavbar } from "@/components/layout/app-navbar";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiClientError, profileApi } from "@/lib/api-client";
import { formatExactDate } from "@/lib/format/date";

const MAX_PROFILE_IMAGE_BYTES = 2 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export function ProfileView() {
  const { update: updateSession } = useSession();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [profile, setProfile] = useState<UserProfileDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isDeletingPhoto, setIsDeletingPhoto] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const fetchProfile = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const { profile: data } = await profileApi.get();
      setProfile(data);
      setName(data.name);
    } catch (err) {
      setLoadError(
        err instanceof ApiClientError
          ? err.message
          : "Unable to load profile details."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchProfile();
  }, [fetchProfile]);

  async function handleSaveDetails(e: React.FormEvent) {
    e.preventDefault();
    if (!profile || isSavingProfile) return;

    const trimmed = name.trim();
    if (trimmed.length < 2) {
      toast.error("Display name must be at least 2 characters.");
      return;
    }

    setIsSavingProfile(true);
    try {
      const { user } = await profileApi.update({ name: trimmed });
      setProfile((prev) => (prev ? { ...prev, name: user.name } : prev));
      await updateSession({ name: user.name });
      toast.success("Profile details updated");
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Failed to update profile"
      );
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handlePhotoSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || isUploadingPhoto) return;

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      toast.error("Only JPG, PNG, and WebP images are allowed.");
      return;
    }
    if (file.size > MAX_PROFILE_IMAGE_BYTES) {
      toast.error("Profile image must be 2MB or smaller.");
      return;
    }

    setIsUploadingPhoto(true);
    try {
      const { user, profilePicture } = await profileApi.uploadPicture(file);
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              image: user.image ?? profilePicture.url,
              imageFileId: profilePicture.fileId,
            }
          : prev
      );
      await updateSession({ image: user.image ?? profilePicture.url });
      toast.success("Profile picture updated");
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Failed to upload profile photo"
      );
    } finally {
      setIsUploadingPhoto(false);
    }
  }

  async function handleRemovePhoto() {
    if (!profile || isDeletingPhoto) return;
    setIsDeletingPhoto(true);
    try {
      const { user } = await profileApi.deletePicture();
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              image: user.image ?? "/avatars/default-user.svg",
              imageFileId: null,
            }
          : prev
      );
      await updateSession({ image: user.image ?? "/avatars/default-user.svg" });
      toast.success("Profile picture removed");
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : "Failed to remove profile photo"
      );
    } finally {
      setIsDeletingPhoto(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (!profile || isChangingPassword) return;

    if (profile.hasPassword && !currentPassword) {
      setPasswordError("Please enter your current password.");
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    setPasswordError(null);
    setIsChangingPassword(true);
    try {
      await profileApi.changePassword({
        ...(profile.hasPassword ? { currentPassword } : {}),
        newPassword,
      });
      setProfile((prev) => (prev ? { ...prev, hasPassword: true } : prev));
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Password updated successfully");
    } catch (err) {
      setPasswordError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to update password."
      );
    } finally {
      setIsChangingPassword(false);
    }
  }

  const hasCustomImage = Boolean(
    profile?.imageFileId ||
      (profile?.image && !profile.image.startsWith("/avatars/default-user"))
  );

  return (
    <div className="min-h-screen bg-background">
      <AppNavbar />

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <Link
              href="/documents"
              className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" />
              Back to documents
            </Link>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Profile &amp; Account Settings
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage your avatar photo, workspace display name, and security.
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            <div className="h-36 animate-pulse rounded-2xl border border-border/70 bg-card" />
            <div className="h-52 animate-pulse rounded-2xl border border-border/70 bg-card" />
          </div>
        ) : loadError || !profile ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-6 py-12 text-center">
            <AlertCircle className="size-7 text-destructive" />
            <p className="text-sm text-muted-foreground">
              {loadError ?? "Unable to load profile."}
            </p>
            <Button variant="outline" size="sm" onClick={() => void fetchProfile()}>
              Retry
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Avatar & ImageKit Upload Card */}
            <section className="rounded-2xl border border-border/80 bg-card p-6 shadow-2xs">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <UserAvatar
                    name={profile.name}
                    image={profile.image}
                    avatarColor={profile.avatarColor}
                    size="lg"
                    className="size-20 ring-2 ring-border"
                  />
                  <div>
                    <h2 className="text-base font-semibold text-foreground">
                      Profile photo
                    </h2>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      JPG, PNG, or WebP up to 2 MB. Shown across cards,
                      comments, and live collaboration presence.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => void handlePhotoSelected(e)}
                  />
                  <Button
                    type="button"
                    size="sm"
                    disabled={isUploadingPhoto || isDeletingPhoto}
                    onClick={() => fileInputRef.current?.click()}
                    className="h-9 gap-1.5"
                  >
                    {isUploadingPhoto ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Camera className="size-3.5" />
                    )}
                    {isUploadingPhoto ? "Uploading..." : "Upload photo"}
                  </Button>

                  {hasCustomImage && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isDeletingPhoto || isUploadingPhoto}
                      onClick={() => void handleRemovePhoto()}
                      className="h-9 gap-1.5 text-destructive hover:text-destructive"
                    >
                      {isDeletingPhoto ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="size-3.5" />
                      )}
                      Remove
                    </Button>
                  )}
                </div>
              </div>
            </section>

            {/* Profile Details Card */}
            <section className="rounded-2xl border border-border/80 bg-card p-6 shadow-2xs">
              <div className="mb-4 flex items-center gap-2 border-b border-border/60 pb-3">
                <UserIcon className="size-4 text-primary" />
                <h2 className="text-base font-semibold text-foreground">
                  Personal details
                </h2>
              </div>

              <form onSubmit={handleSaveDetails} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="profile-name"
                      className="block text-xs font-medium text-foreground"
                    >
                      Display name
                    </label>
                    <Input
                      id="profile-name"
                      type="text"
                      value={name}
                      maxLength={80}
                      onChange={(e) => setName(e.target.value)}
                      disabled={isSavingProfile}
                      className="h-9 text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="profile-email"
                      className="block text-xs font-medium text-foreground"
                    >
                      Email address
                    </label>
                    <Input
                      id="profile-email"
                      type="email"
                      value={profile.email}
                      disabled
                      className="h-9 bg-muted/40 text-sm text-muted-foreground"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="text-xs text-muted-foreground">
                    Member since {formatExactDate(profile.createdAt)}
                  </span>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={isSavingProfile || name.trim() === profile.name}
                    className="h-9 gap-1.5"
                  >
                    {isSavingProfile ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Check className="size-3.5" />
                    )}
                    Save changes
                  </Button>
                </div>
              </form>
            </section>

            {/* Security / Password Card */}
            <section className="rounded-2xl border border-border/80 bg-card p-6 shadow-2xs">
              <div className="mb-4 flex items-center gap-2 border-b border-border/60 pb-3">
                <KeyRound className="size-4 text-primary" />
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    {profile.hasPassword ? "Change password" : "Set a password"}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {profile.hasPassword
                      ? "Update your sign-in password (minimum 8 characters)."
                      : "Add a password so you can also sign in directly with email."}
                  </p>
                </div>
              </div>

              <form onSubmit={handleChangePassword} className="space-y-4">
                {passwordError ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs text-destructive"
                  >
                    <AlertCircle className="mt-0.5 size-4 shrink-0" />
                    <span>{passwordError}</span>
                  </div>
                ) : null}

                {profile.hasPassword && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="current-password"
                      className="block text-xs font-medium text-foreground"
                    >
                      Current password
                    </label>
                    <Input
                      id="current-password"
                      type="password"
                      autoComplete="current-password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      disabled={isChangingPassword}
                      className="h-9 max-w-sm text-sm"
                    />
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="new-password"
                      className="block text-xs font-medium text-foreground"
                    >
                      New password
                    </label>
                    <Input
                      id="new-password"
                      type="password"
                      autoComplete="new-password"
                      placeholder="At least 8 characters"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      disabled={isChangingPassword}
                      className="h-9 text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="confirm-new-password"
                      className="block text-xs font-medium text-foreground"
                    >
                      Confirm new password
                    </label>
                    <Input
                      id="confirm-new-password"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Repeat new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      disabled={isChangingPassword}
                      className="h-9 text-sm"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <Button
                    type="submit"
                    size="sm"
                    variant="outline"
                    disabled={isChangingPassword}
                    className="h-9 gap-1.5"
                  >
                    {isChangingPassword ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : null}
                    {profile.hasPassword ? "Update password" : "Set password"}
                  </Button>
                </div>
              </form>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

