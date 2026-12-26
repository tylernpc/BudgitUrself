"use client";

import type { ReactNode } from "react";
import { Check, Plus } from "lucide-react";
import { formatWholeCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AnimatedCurrency } from "./animated-number";
import type { SectionTheme } from "./sheet";

export const SCREEN_ICON = "size-[22px]";

interface ScreenProps {
  theme: SectionTheme;
  title: string;
  /** Opposite the title: the account button, on every screen that has one. */
  corner?: ReactNode;
  /** Large text above the headline number. */
  eyebrow?: string;
  value: number;
  size?: "md" | "lg";
  /** Nothing to count yet. */
  faint?: boolean;
  hero?: ReactNode;
  children: ReactNode;
}

/** One section: a block of colour holding the number that matters, over a sheet of rows. */
export function Screen({
  theme,
  title,
  corner,
  eyebrow,
  value,
  size = "md",
  faint,
  hero,
  children,
}: ScreenProps) {
  const max = size === "lg" ? 124 : 104;
  // A condensed digit is about 0.42em wide, so long figures shrink to stay on one line.
  const ems = formatWholeCurrency(value).length * 0.42;

  return (
    <div className={cn(theme, "flex min-h-dvh flex-col bg-hero text-white")}>
      {/* What iOS shows below the page when it is pulled past the end; above it, the page's own colour shows. */}
      <div aria-hidden className="fixed inset-x-0 bottom-0 -z-10 h-1/2 bg-canvas" />
      {/* Keeps the clock on the screen's colour once the rows scroll up under it. */}
      <div
        aria-hidden
        className="fixed inset-x-0 top-0 z-30 h-[env(safe-area-inset-top)] bg-hero"
      />
      <header className="mx-auto w-full max-w-xl px-[18px] pt-[env(safe-area-inset-top)] pb-[58px]">
        <div className="flex h-16 items-center justify-between">
          <h1 className="font-display text-xl">{title}</h1>
          {corner}
        </div>
        {eyebrow && <p className="mt-6 font-display text-[46px] leading-none">{eyebrow}</p>}
        <p
          className={cn(
            "-ml-[3px] font-display leading-none",
            eyebrow ? "mt-1" : "mt-6",
            faint && "opacity-45",
          )}
          style={{ fontSize: `min(${max}px, calc((100vw - 36px) / ${ems}))` }}
        >
          <AnimatedCurrency value={value} format={formatWholeCurrency} duration={700} />
        </p>
        {hero && <div className="mt-6">{hero}</div>}
      </header>
      <main className="-mt-7 flex-1 rounded-t-[28px] bg-canvas pt-3 pb-[calc(6.5rem+env(safe-area-inset-bottom))] text-ink">
        <div className="reveal mx-auto w-full max-w-xl px-[18px]">{children}</div>
      </main>
    </div>
  );
}

export function HeroStats({ stats }: { stats: { label: string; value: number }[] }) {
  return (
    <dl className="flex gap-11 text-[15px] font-medium">
      {stats.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd className="mt-0.5 font-display text-[30px] leading-tight">
            {formatWholeCurrency(value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

const circle = "grid size-11 shrink-0 place-items-center rounded-full";

const circleTones = {
  plain: "bg-chip",
  good: "bg-good-wash text-brand",
  alert: "bg-alert-wash text-alert",
  todo: "border-2 border-dashed border-hairline-strong",
  picked: "bg-fill text-on-fill",
} as const;

interface RowProps {
  icon: ReactNode;
  tone?: keyof typeof circleTones;
  title: ReactNode;
  sub?: ReactNode;
  /** The figure on the right. */
  value?: ReactNode;
  onClick: () => void;
  /**
   * Makes the circle its own button, checked once this has happened. The row
   * then fades, unless it is `picked`: chosen rather than over with.
   */
  check?: { done: boolean; label: string; onToggle: () => void; picked?: boolean };
}

export function Row({ icon, tone = "plain", title, sub, value, onClick, check }: RowProps) {
  const done = check?.done ?? false;
  const faded = done && !check?.picked;

  return (
    <li className="flex items-center gap-3.5">
      {check && (
        <button
          type="button"
          role="checkbox"
          aria-checked={done}
          aria-label={check.label}
          onClick={check.onToggle}
          className={cn(
            circle,
            "transition-[background-color,scale] focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none active:scale-90",
            done ? "bg-fill text-on-fill" : circleTones[tone],
          )}
        >
          {done ? <Check className="size-6" /> : icon}
        </button>
      )}
      <button
        type="button"
        onClick={onClick}
        className="flex min-h-[68px] min-w-0 flex-1 items-center gap-3.5 rounded-lg text-left focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none"
      >
        {!check && <span className={cn(circle, circleTones[tone])}>{icon}</span>}
        <span className={cn("min-w-0 flex-1 text-[17px] font-medium", faded && "text-ink-faint")}>
          <span className="block truncate">{title}</span>
          {sub}
        </span>
        <span className={cn("shrink-0 font-display text-[27px]", faded && "text-ink-faint")}>
          {value}
        </span>
      </button>
    </li>
  );
}

export function RowNote({ children }: { children: ReactNode }) {
  return (
    <span className="mt-0.5 block truncate text-sm font-normal text-ink-faint">{children}</span>
  );
}

/** Something that could be here and is not yet. */
export function TodoRow({
  icon,
  title,
  onClick,
}: {
  icon: ReactNode;
  title: string;
  onClick: () => void;
}) {
  return (
    <Row
      icon={icon}
      tone="todo"
      title={title}
      value={<Plus className={cn(SCREEN_ICON, "text-ink-faint")} />}
      onClick={onClick}
    />
  );
}

/** Ends a list with the way to add to it. */
export function NewRow({ title, onClick }: { title: string; onClick: () => void }) {
  return (
    <Row
      icon={<Plus className={cn(SCREEN_ICON, "text-ink-faint")} />}
      tone="todo"
      title={<span className="text-ink-faint">{title}</span>}
      onClick={onClick}
    />
  );
}

export function Divider() {
  return <li role="separator" className="my-1.5 h-px bg-hairline" />;
}

export function Meter({ used, hot }: { used: number; hot: boolean }) {
  return (
    <span className="mt-2 block h-1 max-w-[150px] overflow-hidden rounded-full bg-chip">
      <span
        className={cn(
          "meter block h-full rounded-full transition-[width] duration-500",
          hot ? "meter-fill-hot" : "meter-fill",
        )}
        style={{ width: `${used * 100}%` }}
      />
    </span>
  );
}
