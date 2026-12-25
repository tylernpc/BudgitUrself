"use client";

import { transactionAmount } from "@/lib/budget/transaction-log";
import type { Transaction } from "@/lib/budget/types";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { transactionNote } from "./activity-screen";
import { DeleteButton, PrimaryButton, Sheet } from "./sheet";

interface ActivitySheetProps {
  open: boolean;
  onClose: () => void;
  transaction: Transaction;
  onRemove: (id: string) => void;
}

/** Deleting here drops the record. The balances it changed stay as they are. */
export function ActivitySheet({ open, onClose, transaction, onRemove }: ActivitySheetProps) {
  const { id, label, kind, amount, occurredAt } = transaction;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={label}
      theme="theme-activity"
      action={
        <DeleteButton
          label={`Delete ${label} entry`}
          onClick={() => {
            onRemove(id);
            onClose();
          }}
        />
      }
    >
      <p className="mt-4 text-center font-display text-[72px] leading-none">
        {transactionAmount(kind).prefix}
        {formatCurrency(amount)}
      </p>
      <p className="mt-3 mb-7 text-center text-[17px] font-medium text-ink-faint">
        {transactionNote(transaction)}, {formatDateTime(occurredAt)}
      </p>
      <PrimaryButton type="button" onClick={onClose}>
        Done
      </PrimaryButton>
    </Sheet>
  );
}

interface ClearActivitySheetProps {
  open: boolean;
  onClose: () => void;
  count: number;
  onClear: () => void;
}

export function ClearActivitySheet({ open, onClose, count, onClear }: ClearActivitySheetProps) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={count === 1 ? "Clear 1 entry?" : `Clear all ${count} entries?`}
      theme="theme-activity"
    >
      <p className="mb-6 text-[17px] text-ink-faint">Your balances won&apos;t change.</p>
      <PrimaryButton
        type="button"
        onClick={() => {
          onClear();
          onClose();
        }}
        className="bg-alert text-white"
      >
        Clear
      </PrimaryButton>
    </Sheet>
  );
}
