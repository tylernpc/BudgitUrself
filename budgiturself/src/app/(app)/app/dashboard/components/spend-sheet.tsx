"use client";

import { useState } from "react";
import { CreditCard as CreditCardIcon, Landmark, Shapes } from "lucide-react";
import { spendingSchema, type SpendingInput } from "@/lib/budget/schemas";
import type { CreditCard, MonthlyExpense } from "@/lib/budget/types";
import { showAmount } from "../lib/money-input";
import { EXPENSE_ICON_MAP } from "./expense-icon";
import { Keypad, typeAmount } from "./keypad";
import { CircleOption, PrimaryButton, Sheet, SheetError, type SectionTheme } from "./sheet";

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

  const submit = () => {
    const parsed = spendingSchema.safeParse({ amount, expenseId, cardId });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter an amount");
      return;
    }
    onLog(parsed.data);
    onClose();
  };

  const ready = Number(amount) > 0 && expenseId !== undefined;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Log spending"
      hideTitle
      theme={theme}
      onKeyDown={(event) => typeAmount(event, setAmount)}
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

      <Keypad setAmount={setAmount} />

      <SheetError message={error} />
      <PrimaryButton type="button" disabled={!ready} onClick={submit}>
        Add
      </PrimaryButton>
    </Sheet>
  );
}
