"use client";

import type { ReactNode } from "react";
import { Car, Home, Smartphone, Tv, type LucideIcon } from "lucide-react";
import { byChargeDate, type BudgetSummary } from "@/lib/budget/calculations";
import type { Bill, Budget } from "@/lib/budget/types";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Divider, NewRow, Row, RowNote, Screen, SCREEN_ICON, TodoRow } from "./screen";

const DAYS = Array.from({ length: 31 }, (_, index) => index + 1);

const SUGGESTIONS: { name: string; icon: LucideIcon }[] = [
  { name: "Rent", icon: Home },
  { name: "Phone", icon: Smartphone },
  { name: "Car insurance", icon: Car },
  { name: "Streaming", icon: Tv },
];

/** The month at a glance: tall bars are bill days, dimmed once paid, and red is today. */
function MonthStrip({ bills, today }: { bills: Bill[]; today: number | null }) {
  const due = new Set(bills.filter((bill) => !bill.paid).map((bill) => bill.chargeDate));
  const paid = new Set(bills.filter((bill) => bill.paid).map((bill) => bill.chargeDate));

  return (
    <div aria-hidden>
      <div className="flex h-[38px] items-end gap-1">
        {DAYS.map((day) => (
          <span
            key={day}
            className={cn(
              "flex-1 rounded-[3px]",
              due.has(day) || paid.has(day) ? "h-[34px]" : day === today ? "h-5" : "h-3",
              day === today
                ? "bg-[#ff3355]"
                : due.has(day)
                  ? "bg-white"
                  : paid.has(day)
                    ? "bg-white/45"
                    : "bg-white/25",
            )}
          />
        ))}
      </div>
      <div className="relative mt-1.5 h-4 text-[13px] leading-none">
        {(today === null || today > 2) && <span className="absolute">1</span>}
        {today !== null && (
          <span className="absolute" style={{ left: `${((today - 1) / DAYS.length) * 100}%` }}>
            {today}
          </span>
        )}
      </div>
    </div>
  );
}

interface BillsScreenProps {
  budget: Budget;
  summary: BudgetSummary;
  today: number | null;
  corner: ReactNode;
  onOpenBill: (bill: Bill | null, name?: string) => void;
  onTogglePaid: (bill: Bill) => void;
}

export function BillsScreen({
  budget,
  summary,
  today,
  corner,
  onOpenBill,
  onTogglePaid,
}: BillsScreenProps) {
  const bills = byChargeDate(budget.bills);
  const cardNames = new Map(budget.creditCards.map((card) => [card.id, card.name]));

  const row = (bill: Bill) => {
    const payee =
      bill.type === "digital"
        ? cardNames.get(bill.cardId)
        : bill.type === "personal"
          ? bill.owedTo
          : undefined;

    return (
      <Row
        key={bill.id}
        icon={<span className="font-display text-[22px]">{bill.chargeDate}</span>}
        title={bill.name}
        sub={payee && <RowNote>{payee}</RowNote>}
        value={formatCurrency(bill.amount)}
        onClick={() => onOpenBill(bill)}
        check={{
          done: bill.paid,
          label: `${bill.name} paid`,
          onToggle: () => onTogglePaid(bill),
        }}
      />
    );
  };

  const unpaid = bills.filter((bill) => !bill.paid);
  const paid = bills.filter((bill) => bill.paid);

  return (
    <Screen
      theme="theme-bills"
      title="Bills"
      corner={corner}
      value={summary.unpaidBillsTotal}
      faint={bills.length === 0}
      hero={<MonthStrip bills={bills} today={today} />}
    >
      <ul>
        {unpaid.map(row)}
        {bills.length === 0 &&
          SUGGESTIONS.map(({ name, icon: Icon }) => (
            <TodoRow
              key={name}
              icon={<Icon className={SCREEN_ICON} />}
              title={name}
              onClick={() => onOpenBill(null, name)}
            />
          ))}
        <NewRow title="New bill" onClick={() => onOpenBill(null)} />
        {paid.length > 0 && <Divider />}
        {paid.map(row)}
      </ul>
    </Screen>
  );
}
