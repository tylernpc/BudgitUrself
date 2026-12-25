"use client";

import { useState } from "react";
import { CreditCard as CreditCardIcon, Delete, Landmark, Shapes } from "lucide-react";
import { spendingSchema, type SpendingInput } from "@/lib/budget/schemas";
import type { CreditCard, MonthlyExpense } from "@/lib/budget/types";
import { cleanAmount, showAmount } from "../lib/money-input";
import { EXPENSE_ICON_MAP } from "./expense-icon";
import { CircleOption, PrimaryButton, Sheet, SheetError, type SectionTheme } from "./sheet";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0"];

interface SpendSheetProps {
  open: boolean;
  onClose: () => void;
  theme: SectionTheme;
  expenses: MonthlyExpense[];
  cards: CreditCard[];
  /** What to start on when opened from a budget or a card. */
  initial?: { expenseId?: string; cardId?: string };
  onLog: (input: SpendingInput) => void;
}

/** One purchase: how much, which budget it counts against, and what paid for it. */
export function SpendSheet({
  open,
  onClose,
  theme,
  expenses,
  cards,
  initial,
  onLog,
}: SpendSheetProps) {
  const [amount, setAmount] = useState("");
  // `undefined` until chosen: guessing would quietly file spending in the wrong
  // budget. `null` is a purchase that belongs to none.
  const [expenseId, setExpenseId] = useState<string | null | undefined>(
    initial?.expenseId ?? (expenses.length === 0 ? null : undefined),
  );
  const [cardId, setCardId] = useState<string | null>(initial?.cardId ?? null);
  const [error, setError] = useState<string>();

  const press = (key: string) => setAmount((current) => cleanAmount(current + key));
  const erase = () => setAmount((current) => current.slice(0, -1));

  const submit = () => {
    const parsed = spendingSchema.safeParse({ amount, expenseId, cardId });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter an amount");
      return;
    }
    onLog(parsed.data);
    onClose();
  };

  // The keypad is for thumbs; a real keyboard types straight into it.
  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }
    if (KEYS.includes(event.key)) {
      press(event.key);
    } else if (event.key === "Backspace") {
      erase();
    }
  };

  const ready = Number(amount) > 0 && expenseId !== undefined;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Log spending"
      hideTitle
      theme={theme}
      onKeyDown={handleKeyDown}
    >
      <p
        aria-live="polite"
        className="pt-2 pb-5 text-center font-display text-[84px] leading-none [@media(max-height:700px)]:text-[64px]"
      >
        {amount === "" ? <span className="text-ink-ghost/50">$0</span> : showAmount(amount)}
      </p>

      {expenses.length > 0 && (
        <div
          role="radiogroup"
          aria-label="Budget"
          className="no-scrollbar -mx-[18px] flex overflow-x-auto px-3 pt-1"
        >
          {expenses.map((expense) => {
            const Icon = EXPENSE_ICON_MAP[expense.icon];
            return (
              <CircleOption
                key={expense.id}
                icon={<Icon />}
                label={expense.name}
                selected={expenseId === expense.id}
                onClick={() => setExpenseId(expense.id)}
              />
            );
          })}
          <CircleOption
            icon={<Shapes />}
            label="Other"
            selected={expenseId === null}
            onClick={() => setExpenseId(null)}
          />
        </div>
      )}

      {cards.length > 0 && (
        <div
          role="radiogroup"
          aria-label="Paid with"
          className="no-scrollbar -mx-[18px] mt-3 flex overflow-x-auto border-t border-hairline px-3 pt-4"
        >
          <CircleOption
            icon={<Landmark />}
            label="Bank"
            selected={cardId === null}
            onClick={() => setCardId(null)}
          />
          {cards.map((card) => (
            <CircleOption
              key={card.id}
              icon={<CreditCardIcon />}
              label={card.name}
              selected={cardId === card.id}
              onClick={() => setCardId(card.id)}
            />
          ))}
        </div>
      )}

      <div className="my-3 grid grid-cols-3 font-display text-[32px]">
        {KEYS.map((key) => (
          <PadKey key={key} label={key === "." ? "Point" : key} onClick={() => press(key)}>
            {key}
          </PadKey>
        ))}
        <PadKey label="Erase" onClick={erase}>
          <Delete className="size-7" />
        </PadKey>
      </div>

      <SheetError message={error} />
      <PrimaryButton type="button" disabled={!ready} onClick={submit}>
        Add
      </PrimaryButton>
    </Sheet>
  );
}

function PadKey({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid h-[54px] touch-manipulation place-items-center rounded-2xl transition-colors select-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none active:bg-chip [@media(max-height:700px)]:h-11"
    >
      {children}
    </button>
  );
}
