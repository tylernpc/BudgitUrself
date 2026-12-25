"use client";

import { CalendarDays, Compass, Plus, ReceiptText, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

export type DashboardPage = "overview" | "flow" | "bills" | "activity";

type Tab = { id: DashboardPage; label: string; icon: typeof Compass };

const LEFT: Tab[] = [
  { id: "overview", label: "Overview", icon: Compass },
  { id: "flow", label: "Flow", icon: TrendingUp },
];
const RIGHT: Tab[] = [
  { id: "bills", label: "Bills", icon: CalendarDays },
  { id: "activity", label: "Activity", icon: ReceiptText },
];

interface MobileDashboardNavProps {
  active: DashboardPage;
  onChange: (page: DashboardPage) => void;
  onSpend: () => void;
}

/** Pages the dashboard below `lg`, where everything lives on one page. */
export function MobileDashboardNav({ active, onChange, onSpend }: MobileDashboardNavProps) {
  const tab = ({ id, label, icon: Icon }: Tab) => (
    <button
      key={id}
      type="button"
      aria-current={id === active ? "page" : undefined}
      onClick={() => onChange(id)}
      className={cn(
        "flex w-[66px] flex-col items-center gap-1 rounded-xl pt-1 text-[11px] focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none",
        id === active ? "font-medium text-ink" : "text-ink-faint",
      )}
    >
      <Icon className="size-6" />
      {label}
    </button>
  );

  return (
    <nav
      aria-label="Dashboard sections"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-canvas pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <div className="mx-auto flex h-[66px] max-w-xl items-start justify-around px-2 pt-2">
        {LEFT.map(tab)}
        <button
          type="button"
          aria-label="Log spending"
          onClick={onSpend}
          className="grid size-[46px] place-items-center rounded-full bg-chip text-ink transition-[background-color,scale] hover:bg-chip-hover focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none active:scale-90"
        >
          <Plus className="size-[26px]" />
        </button>
        {RIGHT.map(tab)}
      </div>
    </nav>
  );
}
