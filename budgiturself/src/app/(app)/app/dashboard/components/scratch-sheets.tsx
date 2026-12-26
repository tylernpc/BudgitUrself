"use client";

import { useState } from "react";
import { Banknote, Compass, Hash, Landmark, Minus, Plus } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import { amountText, showAmount } from "../lib/money-input";
import type { ScratchLine, ScratchStart } from "../lib/scratch-math";
import { Keypad, typeAmount } from "./keypad";
import { Row, SCREEN_ICON } from "./screen";
import { DeleteButton, Fields, PrimaryButton, Sheet, TextField } from "./sheet";

export const START_LABELS: Record<ScratchStart["from"], string> = {
  paycheck: "Paycheck",
  bank: "Bank",
  horizon: "Horizon",
  other: "Other amount",
};

const START_ICONS = { paycheck: Banknote, bank: Landmark, horizon: Compass } as const;

function Amount({ value }: { value: string }) {
  return (
    <p
      aria-live="polite"
      className="py-4 text-center font-display text-[84px] leading-none [@media(max-height:700px)]:text-[64px]"
    >
      {value === "" ? <span className="text-ink-ghost/50">$0</span> : showAmount(value)}
    </p>
  );
}

interface ScratchStartSheetProps {
  open: boolean;
  onClose: () => void;
  start: ScratchStart;
  amounts: Record<keyof typeof START_ICONS, number>;
  onPick: (start: ScratchStart) => void;
}

/** What the math counts from. */
export function ScratchStartSheet({
  open,
  onClose,
  start,
  amounts,
  onPick,
}: ScratchStartSheetProps) {
  const [typing, setTyping] = useState(false);
  const [amount, setAmount] = useState(start.from === "other" ? amountText(start.amount) : "");

  const pick = (next: ScratchStart) => {
    onPick(next);
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={typing ? START_LABELS.other : "Start from"}
      theme="theme-math"
      onKeyDown={typing ? (event) => typeAmount(event, setAmount) : undefined}
    >
      {typing ? (
        <>
          <Amount value={amount} />
          <Keypad setAmount={setAmount} />
          <PrimaryButton
            type="button"
            disabled={amount === ""}
            onClick={() => pick({ from: "other", amount: Number(amount) || 0 })}
          >
            Start here
          </PrimaryButton>
        </>
      ) : (
        <ul>
          {(["paycheck", "bank", "horizon"] as const).map((from) => {
            const Icon = START_ICONS[from];
            return (
              <Row
                key={from}
                icon={<Icon className={SCREEN_ICON} />}
                tone={start.from === from ? "picked" : "plain"}
                title={START_LABELS[from]}
                value={formatCurrency(amounts[from])}
                onClick={() => pick({ from })}
              />
            );
          })}
          <Row
            icon={<Hash className={SCREEN_ICON} />}
            tone={start.from === "other" ? "picked" : "todo"}
            title={START_LABELS.other}
            value={start.from === "other" && formatCurrency(start.amount)}
            onClick={() => setTyping(true)}
          />
        </ul>
      )}
    </Sheet>
  );
}

interface ScratchNumberSheetProps {
  open: boolean;
  onClose: () => void;
  /** `null` adds a new one. */
  line: ScratchLine | null;
  onSave: (line: ScratchLine) => void;
  onRemove: (id: string) => void;
}

/** A figure of the user's own, added to the math or taken away. */
export function ScratchNumberSheet({
  open,
  onClose,
  line,
  onSave,
  onRemove,
}: ScratchNumberSheetProps) {
  const [adding, setAdding] = useState(line ? line.amount >= 0 : false);
  const [amount, setAmount] = useState(line ? amountText(Math.abs(line.amount)) : "");
  const [label, setLabel] = useState(line?.label ?? "");
  const size = Number(amount) || 0;

  const save = () => {
    onSave({
      id: line?.id ?? crypto.randomUUID(),
      label: label.trim(),
      amount: adding ? size : -size,
    });
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Number"
      hideTitle={!line}
      theme="theme-math"
      onKeyDown={(event) => typeAmount(event, setAmount)}
      action={
        line && (
          <DeleteButton
            label="Delete number"
            onClick={() => {
              onRemove(line.id);
              onClose();
            }}
          />
        )
      }
    >
      <div role="radiogroup" aria-label="Add or subtract" className="flex justify-center gap-3">
        {[false, true].map((plus) => {
          const Icon = plus ? Plus : Minus;
          return (
            <button
              key={String(plus)}
              type="button"
              role="radio"
              aria-checked={adding === plus}
              aria-label={plus ? "Add" : "Subtract"}
              onClick={() => setAdding(plus)}
              className={cn(
                "grid size-[54px] place-items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none",
                adding === plus ? "bg-fill text-on-fill" : "bg-chip text-ink",
              )}
            >
              <Icon className="size-[26px]" />
            </button>
          );
        })}
      </div>
      <Amount value={amount} />
      <Fields>
        <TextField
          label="Name"
          placeholder="Optional"
          maxLength={40}
          value={label}
          onChange={(event) => setLabel(event.target.value)}
        />
      </Fields>
      <Keypad setAmount={setAmount} />
      <PrimaryButton type="button" disabled={size === 0} onClick={save}>
        {line ? "Save" : adding ? "Add" : "Subtract"}
      </PrimaryButton>
    </Sheet>
  );
}
