import { ProfileAvatar } from "@/components/ui/profile-avatar";
import { DashboardHeader } from "./dashboard-header";
import { Reveal } from "./reveal";
import type { Profile } from "./settings-button";

const monthLabel = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });

/** The top of the page at `lg`. Below that, each screen brings its own. */
export function DesktopHeader({ profile }: { profile: Profile }) {
  return (
    <>
      <DashboardHeader profile={profile} />
      <Reveal className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-8 pt-12 pb-10">
        <div>
          <p className="text-sm font-medium text-ink-faint">{monthLabel.format(new Date())}</p>
          <h1 className="mt-1.5 font-display text-5xl text-ink">
            {profile.firstName ? `Welcome back, ${profile.firstName}` : "Welcome back"}
          </h1>
        </div>
        <ProfileAvatar {...profile} />
      </Reveal>
    </>
  );
}
