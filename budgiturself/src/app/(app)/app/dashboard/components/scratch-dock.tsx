"use client";

import { useState } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import {
  EMPTY_SCRATCH,
  formatSigned,
  isEmptyScratch,
  scratchTotal,
  sumLines,
  type ScratchMath,
} from "../lib/scratch-math";
import { START_LABELS } from "./scratch-sheets";

interface ScratchDockProps {
  math: ScratchMath;
  /** What the chosen starting point is worth now. */
  start: number;
  onChange: (math: ScratchMath) => void;
  onEditStart: () => void;
  onAddNumber: () => void;
}

const button =
  "flex h-12 flex-1 items-center justify-center gap-1.5 rounded-full bg-on-fill/15 font-medium transition-[opacity,scale] focus-visible:ring-2 focus-visible:ring-on-fill focus-visible:outline-none active:scale-[0.98] disabled:opacity-40";

/** The running total, in place of the tab bar while the math is up. */
export function ScratchDock({ math, start, onChange, onEditStart, onAddNumber }: ScratchDockProps) {
  // What Clear threw away, until something new is started.
  const [cleared, setCleared] = useState<ScratchMath | null>(null);
  const empty = isEmptyScratch(math);
  const total = formatCurrency(scratchTotal(start, math.lines));

  return (
    <section
      aria-label="Math"
      className="theme-math fixed inset-x-0 bottom-0 z-40 rounded-t-[28px] bg-fill text-on-fill lg:hidden"
    >
      <div className="mx-auto max-w-xl px-[18px] pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <button
          type="button"
          aria-label={`Start from ${START_LABELS[math.start.from]}`}
          onClick={onEditStart}
          className="flex h-10 w-full items-center gap-1 rounded-lg font-medium focus-visible:ring-2 focus-visible:ring-on-fill focus-visible:outline-none"
        >
          {START_LABELS[math.start.from]}
          <ChevronDown className="size-[18px]" />
          <span className="ml-auto font-display text-[27px]">{formatCurrency(start)}</span>
        </button>
        <p className="flex items-center justify-between font-medium">
          {math.lines.length} picked
          <span className="font-display text-[27px]">{formatSigned(sumLines(math.lines))}</span>
        </p>
        <p
          aria-live="polite"
          className="mt-1 mb-3 -ml-0.5 font-display leading-none"
          style={{ fontSize: `min(72px, calc((100vw - 36px) / ${total.length * 0.42}))` }}
        >
          {total}
        </p>
        <div className="flex gap-2.5">
          <button type="button" onClick={onAddNumber} className={button}>
            <Plus className="size-5" />
            Number
          </button>
          {empty && cleared ? (
            <button
              type="button"
              onClick={() => {
                onChange(cleared);
                setCleared(null);
              }}
              className={button}
            >
              Undo
            </button>
          ) : (
            <button
              type="button"
              disabled={empty}
              onClick={() => {
                setCleared(math);
                onChange(EMPTY_SCRATCH);
              }}
              className={button}
            >
              Clear
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
