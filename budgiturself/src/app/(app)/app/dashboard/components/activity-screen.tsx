"use client";

import type { ReactNode } from "react";
import {
  Banknote,
  CalendarDays,
  Calculator,
  CreditCard,
  Hash,
  Landmark,
  ReceiptText,
  X,
  type LucideIcon,
} from "lucide-react";
import { monthKey } from "@/lib/budget/month";
import { TRANSACTION_KIND_LABELS, transactionAmount } from "@/lib/budget/transaction-log";
import type { MonthlyExpense, Transaction, TransactionKind } from "@/lib/budget/types";
import { formatCurrency } from "@/lib/format";
import {
  dropLine,
  formatSigned,
  isEmptyScratch,
  isPickable,
  putLine,
  transactionLine,
  type ScratchLine,
  type ScratchMath,
} from "../lib/scratch-math";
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
  /** Whether rows are being picked for the scratch math instead of opened. */
  calculating: boolean;
  onCalculate: (calculating: boolean) => void;
  math: ScratchMath;
  onChangeMath: (math: ScratchMath) => void;
  onOpenLine: (line: ScratchLine) => void;
}

const headerButton =
  "relative grid size-[34px] place-items-center rounded-full bg-white/20 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none before:absolute before:-inset-1.5";

export function ActivityScreen({
  transactions,
  monthlyExpenses,
  corner,
  onOpen,
  onClear,
  calculating,
  onCalculate,
  math,
  onChangeMath,
  onOpenLine,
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
  for (const transaction of calculating ? transactions.filter(isPickable) : transactions) {
    const name = dayName(transaction.occurredAt, now);
    const last = days.at(-1);
    if (last?.name === name) {
      last.entries.push(transaction);
    } else {
      days.push({ name, entries: [transaction] });
    }
  }

  const picked = new Set(math.lines.map(({ id }) => id));
  // Typed in, or picked from an entry that has since been cleared.
  const listed = new Set(transactions.map(({ id }) => id));
  const ownLines = math.lines.filter(({ id }) => !listed.has(id));

  return (
    <Screen
      theme="theme-activity"
      title="Activity"
      corner={
        calculating ? (
          <button
            type="button"
            aria-label="Close math"
            onClick={() => onCalculate(false)}
            className={headerButton}
          >
            <X className="size-5" />
          </button>
        ) : (
          <div className="flex items-center gap-4">
            <button
              type="button"
              aria-label="Math"
              onClick={() => onCalculate(true)}
              className={headerButton}
            >
              <Calculator className="size-[19px]" />
              {!isEmptyScratch(math) && (
                <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-[#fb923c]" />
              )}
            </button>
            {corner}
          </div>
        )
      }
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
      {calculating && ownLines.length > 0 && (
        <section>
          <h2 className="pt-3.5 text-sm font-medium text-ink-faint">Your numbers</h2>
          <ul className="theme-math">
            {ownLines.map((line) => (
              <Row
                key={line.id}
                icon={<Hash className={SCREEN_ICON} />}
                tone="picked"
                title={line.label || "Number"}
                value={formatSigned(line.amount)}
                onClick={() => onOpenLine(line)}
              />
            ))}
          </ul>
        </section>
      )}
      {days.length === 0 && !(calculating && ownLines.length > 0) && (
        <p className="py-16 text-center text-[17px] font-medium text-ink-faint">Nothing yet</p>
      )}
      {days.map(({ name, entries }, index) => (
        <section key={name}>
          <div className="flex items-baseline justify-between text-sm font-medium">
            <h2 className="pt-3.5 text-ink-faint">{name}</h2>
            {index === 0 && !calculating && (
              <button
                type="button"
                onClick={onClear}
                className="-my-2 -mr-2 rounded-full px-2 py-2 text-alert focus-visible:ring-2 focus-visible:ring-focus focus-visible:outline-none"
              >
                Clear all
              </button>
            )}
          </div>
          <ul className={calculating ? "theme-math" : undefined}>
            {entries.map((transaction) => {
              const { kind, label, amount } = transaction;
              const Icon = (kind === "expenseSpend" && icons.get(label)) || KIND_ICONS[kind];
              const line = transactionLine(transaction);
              const isPicked = picked.has(line.id);
              const toggle = () =>
                onChangeMath(isPicked ? dropLine(math, line.id) : putLine(math, line));
              return (
                <Row
                  key={transaction.id}
                  icon={<Icon className={SCREEN_ICON} />}
                  title={label}
                  sub={<RowNote>{transactionNote(transaction)}</RowNote>}
                  value={
                    calculating
                      ? formatSigned(line.amount)
                      : `${transactionAmount(kind).prefix}${formatCurrency(amount)}`
                  }
                  onClick={calculating ? toggle : () => onOpen(transaction)}
                  check={
                    calculating
                      ? { done: isPicked, label: `Pick ${label}`, onToggle: toggle, picked: true }
                      : undefined
                  }
                />
              );
            })}
          </ul>
        </section>
      ))}
      {/* Room to scroll the last row clear of the total. */}
      {calculating && <div className="h-44" />}
    </Screen>
  );
}
