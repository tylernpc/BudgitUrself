"use client";

import type { ReactNode } from "react";
import {
  Banknote,
  CalendarDays,
  CreditCard,
  Landmark,
  ReceiptText,
  type LucideIcon,
} from "lucide-react";
import { monthKey } from "@/lib/budget/month";
import { TRANSACTION_KIND_LABELS, transactionAmount } from "@/lib/budget/transaction-log";
import type { MonthlyExpense, Transaction, TransactionKind } from "@/lib/budget/types";
import { formatCurrency } from "@/lib/format";
import { EXPENSE_ICON_MAP } from "./expense-icon";
import { HeroStats, Row, RowNote, Screen, SCREEN_ICON } from "./screen";

const KIND_ICONS: Record<TransactionKind, LucideIcon> = {
  cardCharge: CreditCard,
  cardPayment: CreditCard,
  expenseSpend: ReceiptText,
  bankSpend: Landmark,
  bankAdjust: Landmark,
  incomeAdjust: Banknote,
  incomeReceived: Banknote,
  billAdded: CalendarDays,
  billRemoved: CalendarDays,
  billPaid: CalendarDays,
};

const dayLabel = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

function dayName(date: Date, now: Date): string {
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  if (date.toDateString() === now.toDateString()) {
    return "Today";
  }
  return date.toDateString() === yesterday.toDateString() ? "Yesterday" : dayLabel.format(date);
}

/** The label usually says enough; this adds the card that paid, or what kind of change it was. */
export function transactionNote({ kind, detail }: Transaction): string {
  return detail ?? TRANSACTION_KIND_LABELS[kind];
}

interface ActivityScreenProps {
  transactions: Transaction[];
  monthlyExpenses: MonthlyExpense[];
  corner: ReactNode;
  onOpen: (transaction: Transaction) => void;
  onClear: () => void;
}

export function ActivityScreen({
  transactions,
  monthlyExpenses,
  corner,
  onOpen,
  onClear,
}: ActivityScreenProps) {
  const now = new Date();
  const icons = new Map(monthlyExpenses.map(({ name, icon }) => [name, EXPENSE_ICON_MAP[icon]]));

  const spent = (...kinds: TransactionKind[]) =>
    transactions
      .filter(
        ({ kind, occurredAt }) => kinds.includes(kind) && monthKey(occurredAt) === monthKey(now),
      )
      .reduce((total, { amount }) => total + amount, 0);
  const planned = spent("expenseSpend");
  const other = spent("cardCharge", "bankSpend");

  const days: { name: string; entries: Transaction[] }[] = [];
  for (const transaction of transactions) {
    const name = dayName(transaction.occurredAt, now);
    const last = days.at(-1);
    if (last?.name === name) {
      last.entries.push(transaction);
    } else {
      days.push({ name, entries: [transaction] });
    }
  }

  return (
    <Screen
      theme="theme-activity"
      title="Activity"
      corner={corner}
      value={planned + other}
      faint={transactions.length === 0}
      hero={
        <HeroStats
          stats={[
            { label: "Budgets", value: planned },
            { label: "Other", value: other },
          ]}
        />
      }
    >
      {days.length === 0 && (
        <p className="py-16 text-center text-[17px] font-medium text-ink-faint">Nothing yet</p>
      )}
      {days.map(({ name, entries }) => (
        <section key={name}>
          <h2 className="pt-3.5 text-sm font-medium text-ink-faint">{name}</h2>
          <ul>
            {entries.map((transaction) => {
              const { kind, label, amount } = transaction;
              const Icon = (kind === "expenseSpend" && icons.get(label)) || KIND_ICONS[kind];
              return (
                <Row
                  key={transaction.id}
                  icon={<Icon className={SCREEN_ICON} />}
                  title={label}
                  sub={<RowNote>{transactionNote(transaction)}</RowNote>}
                  value={`${transactionAmount(kind).prefix}${formatCurrency(amount)}`}
                  onClick={() => onOpen(transaction)}
                />
              );
            })}
          </ul>
        </section>
      ))}
      {transactions.length > 0 && (
        <button
          type="button"
          onClick={onClear}
          className="mx-auto mt-4 block rounded-full px-4 py-2.5 text-[15px] font-medium text-ink-faint"
        >
          Clear all
        </button>
      )}
    </Screen>
  );
}
