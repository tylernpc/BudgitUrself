"use client";

import { useState, type FormEvent } from "react";
import { monthlyExpenseSchema, type MonthlyExpenseInput } from "@/lib/budget/schemas";
import { EXPENSE_ICON_KEYS, type ExpenseIconKey, type MonthlyExpense } from "@/lib/budget/types";
import { cn } from "@/lib/utils";
import { amountText } from "../lib/money-input";
import { EXPENSE_ICON_MAP } from "./expense-icon";
import type { BudgetDraft } from "./flow-screen";
import {
  DeleteButton,
  Fields,
  MoneyField,
  PrimaryButton,
  Sheet,
  SheetError,
  SwitchField,
  TextField,
} from "./sheet";

interface BudgetSheetProps {
  open: boolean;
  onClose: () => void;
  /** `null` adds a new one. */
  expense: MonthlyExpense | null;
  draft?: BudgetDraft;
  onSave: (input: MonthlyExpenseInput) => void;
  onRemove: (expense: MonthlyExpense) => void;
}

export function BudgetSheet({ open, onClose, expense, draft, onSave, onRemove }: BudgetSheetProps) {
  const [name, setName] = useState(expense?.name ?? draft?.name ?? "");
  const [amount, setAmount] = useState(expense ? amountText(expense.amount) : "");
  const [spent, setSpent] = useState(expense ? amountText(expense.spent) : "");
  const [trackSpending, setTrackSpending] = useState(expense?.trackSpending ?? true);
  const [icon, setIcon] = useState<ExpenseIconKey>(expense?.icon ?? draft?.icon ?? "home");
  const [error, setError] = useState<string>();

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = monthlyExpenseSchema.safeParse({
      name,
      amount,
      spent: spent || 0,
      trackSpending,
      icon,
      color: expense?.color ?? draft?.color ?? "violet",
    });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setError(issue?.path[0] === "name" ? "Give it a name" : issue?.message);
      return;
    }
    onSave(parsed.data);
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={expense?.name ?? "New budget"}
      theme="theme-flow"
      action={
        expense && (
          <DeleteButton
            label={`Delete ${expense.name}`}
            onClick={() => {
              onRemove(expense);
              onClose();
            }}
          />
        )
      }
    >
      <form onSubmit={handleSubmit}>
        <Fields>
          <TextField
            label="Name"
            placeholder="Groceries"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <MoneyField label="Each month" value={amount} onChange={setAmount} />
          <SwitchField label="Track spending" checked={trackSpending} onChange={setTrackSpending} />
          {trackSpending && <MoneyField label="Spent" value={spent} onChange={setSpent} />}
        </Fields>
        <div
          role="radiogroup"
          aria-label="Icon"
          className="no-scrollbar -mx-[18px] grid grid-flow-col grid-rows-2 justify-start gap-2 overflow-x-auto border-t border-hairline px-[18px] pt-4 pb-1"
        >
          {EXPENSE_ICON_KEYS.map((key) => {
            const Icon = EXPENSE_ICON_MAP[key];
            return (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={key === icon}
                aria-label={key}
                onClick={() => setIcon(key)}
                className={cn(
                  "grid size-12 place-items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none",
                  key === icon ? "bg-fill text-on-fill" : "bg-chip text-ink",
                )}
              >
                <Icon className="size-[22px]" />
              </button>
            );
          })}
        </div>
        <SheetError message={error} />
        <PrimaryButton className="mt-4">{expense ? "Save" : "Add budget"}</PrimaryButton>
      </form>
    </Sheet>
  );
}
