"use client";

import {
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { DialogOverlay } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { cleanAmount, showAmount } from "../lib/money-input";

export type SectionTheme =
  | "theme-horizon"
  | "theme-short"
  | "theme-empty"
  | "theme-flow"
  | "theme-bills"
  | "theme-activity"
  | "theme-math";

const DISMISS_DISTANCE = 90;

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** For sheets whose content already says what they are. */
  hideTitle?: boolean;
  theme: SectionTheme;
  /** Sits opposite the title. */
  action?: ReactNode;
  onKeyDown?: (event: KeyboardEvent) => void;
  children: ReactNode;
}

/** Slides up from the bottom on a phone; sits in the middle of the page at `lg`. */
export function Sheet({
  open,
  onClose,
  title,
  hideTitle,
  theme,
  action,
  onKeyDown,
  children,
}: SheetProps) {
  const [drag, setDrag] = useState(0);
  const dragStart = useRef<number | null>(null);

  const handleMove = (event: PointerEvent) => {
    if (dragStart.current !== null) {
      setDrag(Math.max(event.clientY - dragStart.current, 0));
    }
  };

  const handleRelease = () => {
    dragStart.current = null;
    if (drag > DISMISS_DISTANCE) {
      onClose();
    }
    setDrag(0);
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogPrimitive.Portal>
        <DialogOverlay className="bg-black/60" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          onKeyDown={onKeyDown}
          onOpenAutoFocus={(event) => {
            // Focusing a field would throw the keyboard up over the sheet.
            event.preventDefault();
            (event.currentTarget as HTMLElement).focus();
          }}
          style={{ marginBottom: -drag }}
          className={cn(
            theme,
            "no-scrollbar fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[94dvh] max-w-xl overflow-y-auto overscroll-contain rounded-t-[28px] bg-sheet px-[18px] pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-ink outline-none",
            "duration-250 data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom",
            "lg:top-1/2 lg:bottom-auto lg:w-[420px] lg:-translate-y-1/2 lg:rounded-[28px] lg:data-[state=closed]:fade-out-0 lg:data-[state=closed]:slide-out-to-bottom-4 lg:data-[state=open]:fade-in-0 lg:data-[state=open]:slide-in-from-bottom-4",
          )}
        >
          <div
            aria-hidden
            onPointerDown={(event) => {
              dragStart.current = event.clientY;
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={handleMove}
            onPointerUp={handleRelease}
            onPointerCancel={handleRelease}
            className="-mx-[18px] flex h-7 cursor-grab touch-none justify-center pt-2.5 lg:invisible"
          >
            <span className="h-[5px] w-10 rounded-full bg-hairline-strong" />
          </div>
          <div className={cn("flex items-center justify-between gap-4", !hideTitle && "mb-2")}>
            <DialogPrimitive.Title
              className={cn("min-w-0 truncate font-display text-[32px]", hideTitle && "sr-only")}
            >
              {title}
            </DialogPrimitive.Title>
            {action}
          </div>
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function DeleteButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="-mr-2 shrink-0 rounded-full px-2 py-2 font-medium text-alert focus-visible:ring-2 focus-visible:ring-focus/40 focus-visible:outline-none"
    >
      Delete
    </button>
  );
}

/** The one thing a sheet is for. */
export function PrimaryButton({ className, type = "submit", ...props }: ComponentProps<"button">) {
  return (
    <button
      type={type}
      className={cn(
        "h-[54px] w-full rounded-full bg-fill text-[17px] font-medium text-on-fill transition-[opacity,scale] focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-panel focus-visible:outline-none active:scale-[0.98] disabled:opacity-35",
        className,
      )}
      {...props}
    />
  );
}

export function SecondaryButton({ className, ...props }: ComponentProps<"button">) {
  return (
    <PrimaryButton
      type="button"
      className={cn("bg-chip text-ink hover:bg-chip-hover", className)}
      {...props}
    />
  );
}

const fieldRow =
  "flex min-h-[62px] items-center justify-between gap-5 border-hairline text-[17px] font-medium not-first:border-t";
const fieldValue =
  "min-w-0 flex-1 bg-transparent text-right font-display text-[28px] text-ink outline-none placeholder:text-ink-ghost/50";

/** A list of label/value rows whose values are edited in place. */
export function Fields({ children }: { children: ReactNode }) {
  return <div>{children}</div>;
}

export function TextField({ label, ...props }: { label: string } & ComponentProps<"input">) {
  return (
    <label className={fieldRow}>
      {label}
      <input autoComplete="off" className={fieldValue} {...props} />
    </label>
  );
}

interface MoneyInputProps {
  /** Plain text as typed, without the dollar sign. */
  value: string;
  onChange: (value: string) => void;
}

export function MoneyField({ label, value, onChange }: { label: string } & MoneyInputProps) {
  return (
    <TextField
      label={label}
      inputMode="decimal"
      placeholder="$0"
      value={showAmount(value)}
      onChange={(event) => onChange(cleanAmount(event.target.value))}
    />
  );
}

/** A sheet's headline amount, edited in place. */
export function MoneyHeadline({ label, value, onChange }: { label: string } & MoneyInputProps) {
  return (
    <input
      aria-label={label}
      inputMode="decimal"
      autoComplete="off"
      placeholder="$0"
      value={showAmount(value)}
      onChange={(event) => onChange(cleanAmount(event.target.value))}
      className="my-4 w-full bg-transparent text-center font-display text-[80px] leading-none text-ink outline-none placeholder:text-ink-ghost/50"
    />
  );
}

export function SwitchField({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(fieldRow, "w-full outline-none focus-visible:ring-2 focus-visible:ring-focus")}
    >
      {label}
      <span
        className={cn(
          "h-8 w-[52px] rounded-full p-[3px] transition-colors",
          checked ? "bg-fill" : "bg-hairline-strong",
        )}
      >
        <span
          className={cn(
            "block size-[26px] rounded-full bg-white shadow-sm transition-transform",
            checked && "translate-x-5",
          )}
        />
      </span>
    </button>
  );
}

export function SelectField({
  label,
  children,
  ...props
}: { label: string } & ComponentProps<"select">) {
  return (
    <label className={fieldRow}>
      {label}
      <select className={cn(fieldValue, "appearance-none [text-align-last:right]")} {...props}>
        {children}
      </select>
    </label>
  );
}

export function SheetError({ message }: { message?: string }) {
  return message ? (
    <p role="alert" className="pt-3 text-center text-[15px] font-medium text-alert">
      {message}
    </p>
  ) : null;
}

/** The app's picker: an icon in a circle over its name, filled in when chosen. */
export function CircleOption({
  icon,
  label,
  selected,
  size = "md",
  ...props
}: {
  icon: ReactNode;
  label: string;
  selected: boolean;
  size?: "md" | "lg";
} & ComponentProps<"button">) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      className={cn(
        "group shrink-0 text-center font-medium transition-colors outline-none disabled:opacity-35",
        size === "lg" ? "w-24 text-sm" : "w-[70px] text-[12.5px]",
        selected ? "text-ink" : "text-ink-faint",
      )}
      {...props}
    >
      <span
        className={cn(
          "mx-auto mb-1.5 grid place-items-center rounded-full transition-colors group-focus-visible:ring-2 group-focus-visible:ring-focus",
          size === "lg" ? "size-[62px] [&_svg]:size-[26px]" : "size-[54px] [&_svg]:size-6",
          selected ? "bg-fill text-on-fill" : "bg-chip text-ink",
        )}
      >
        {icon}
      </span>
      <span className="block truncate">{label}</span>
    </button>
  );
}
