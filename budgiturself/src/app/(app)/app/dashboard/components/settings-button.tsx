"use client";

import { useState } from "react";
import { Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProfileAvatar } from "@/components/ui/profile-avatar";
import { SettingsDialog } from "./settings-dialog";

export interface Profile {
  firstName: string | null;
  lastName: string | null;
  email: string;
  avatarUrl: string | null;
}

/** The account button: a photo or initials on the coloured screens, a gear in the desktop header. */
export function SettingsButton({ profile, asAvatar }: { profile: Profile; asAvatar?: boolean }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {asAvatar ? (
        <button
          type="button"
          aria-label="Your account"
          onClick={() => setOpen(true)}
          className="-m-1.5 rounded-full p-1.5 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
        >
          <ProfileAvatar
            {...profile}
            className="size-[34px] border-0 bg-white/20 text-[13px] font-medium text-white sm:size-[34px]"
          />
        </button>
      ) : (
        <Button variant="outline" size="icon" onClick={() => setOpen(true)} className="size-8">
          <Settings className="size-4" />
          <span className="sr-only">Settings</span>
        </Button>
      )}

      <SettingsDialog open={open} onOpenChange={setOpen} {...profile} />
    </>
  );
}
