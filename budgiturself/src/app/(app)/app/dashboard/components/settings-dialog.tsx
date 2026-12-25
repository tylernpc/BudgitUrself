"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AVATAR_TYPES, nameSchema } from "@/lib/profile/schemas";
import { removeAvatarAction, updateAvatarAction, updateNameAction } from "../lib/actions";
import { AvatarCropper } from "@/components/ui/avatar-cropper";
import { DeleteButton, PrimaryButton, SecondaryButton, Sheet, TextField, Fields } from "./sheet";
import { FieldError } from "@/components/ui/field-error";
import { ProfileAvatar } from "@/components/ui/profile-avatar";

interface SettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  firstName: string | null;
  lastName: string | null;
  email: string;
  avatarUrl: string | null;
}

export function SettingsDialog({
  open,
  onOpenChange,
  firstName,
  lastName,
  email,
  avatarUrl,
}: SettingsDialogProps) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [avatarError, setAvatarError] = useState<string>();
  // The file waiting in the cropper; null shows the ordinary settings form.
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [isAvatarPending, startAvatarTransition] = useTransition();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const parsed = nameSchema.safeParse(Object.fromEntries(form));

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid name");
      return;
    }

    setError(undefined);
    updateNameAction(parsed.data).then((result) => {
      if (result.error) {
        setError(result.error);
        return;
      }
      onOpenChange(false);
    });
  };

  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) {
      setAvatarError(undefined);
      setCropFile(file);
    }
  };

  // The avatar saves on its own, independent of the name form, so a photo
  // change never waits on (or gets lost behind) the Save button.
  const handleAvatarSave = (avatar: File) => {
    startAvatarTransition(async () => {
      const formData = new FormData();
      formData.set("avatar", avatar);
      const result = await updateAvatarAction(formData);
      if (result.error) {
        setAvatarError(result.error);
      }
      setCropFile(null);
    });
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setCropFile(null);
    }
    onOpenChange(nextOpen);
  };

  const handleAvatarRemove = () => {
    setAvatarError(undefined);
    startAvatarTransition(async () => {
      const result = await removeAvatarAction();
      if (result.error) {
        setAvatarError(result.error);
      }
    });
  };

  return (
    <Sheet
      open={open}
      onClose={() => handleOpenChange(false)}
      title={cropFile ? "Crop photo" : "You"}
      theme="theme-horizon"
      action={
        !cropFile && (
          <a
            href="/auth/logout"
            className="-mr-2 shrink-0 rounded-full px-2 py-2 font-medium text-ink-faint focus-visible:ring-2 focus-visible:ring-focus/40 focus-visible:outline-none"
          >
            Log out
          </a>
        )
      }
    >
      {cropFile ? (
        <AvatarCropper
          file={cropFile}
          pending={isAvatarPending}
          onCancel={() => setCropFile(null)}
          onSave={handleAvatarSave}
        />
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="flex items-center gap-4 py-3">
            <ProfileAvatar
              avatarUrl={avatarUrl}
              firstName={firstName}
              lastName={lastName}
              email={email}
              className="size-[72px] text-xl sm:size-[72px]"
            />
            <Button
              type="button"
              variant="outline"
              disabled={isAvatarPending}
              onClick={() => fileInputRef.current?.click()}
            >
              {isAvatarPending && <Loader2 className="animate-spin" />}
              {avatarUrl ? "Change photo" : "Add photo"}
            </Button>
            {avatarUrl && !isAvatarPending && (
              <DeleteButton label="Delete photo" onClick={handleAvatarRemove} />
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept={AVATAR_TYPES.join(",")}
              onChange={handleAvatarChange}
              className="sr-only"
              aria-label="Choose a profile photo"
            />
          </div>
          <FieldError message={avatarError} />

          <Fields>
            <TextField
              label="First name"
              name="firstName"
              autoComplete="given-name"
              defaultValue={firstName ?? ""}
              required
            />
            <TextField
              label="Last name"
              name="lastName"
              autoComplete="family-name"
              defaultValue={lastName ?? ""}
              required
            />
          </Fields>
          <p className="truncate border-t border-hairline py-4 text-center text-[15px] text-ink-faint">
            {email}
          </p>
          <FieldError message={error} />
          <div className="mt-1 flex gap-2.5">
            <SecondaryButton onClick={() => router.push("/app/onboarding?replay=1")}>
              Tour
            </SecondaryButton>
            <PrimaryButton>Save</PrimaryButton>
          </div>
        </form>
      )}
    </Sheet>
  );
}
