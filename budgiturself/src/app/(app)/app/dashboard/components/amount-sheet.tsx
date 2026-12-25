"use client";

import { useState, type FormEvent } from "react";
import { amountText } from "../lib/money-input";
import { MoneyHeadline, PrimaryButton, Sheet, type SectionTheme } from "./sheet";

interface AmountSheetProps {
  open: boolean;
  onClose: () => void;
  theme: SectionTheme;
  title: string;
  value: number;
  onSave: (value: number) => void;
}

/** For the figures that are only a figure: the bank balance and the paycheck. */
export function AmountSheet({ open, onClose, theme, title, value, onSave }: AmountSheetProps) {
  const [amount, setAmount] = useState(value === 0 ? "" : amountText(value));
  const parsed = Number(amount);
  const valid = Number.isFinite(parsed);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (valid) {
      onSave(parsed);
      onClose();
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title={title} theme={theme}>
      <form onSubmit={handleSubmit}>
        <MoneyHeadline label={title} value={amount} onChange={setAmount} />
        <PrimaryButton disabled={!valid} className="mt-4">
          Save
        </PrimaryButton>
      </form>
    </Sheet>
  );
}
