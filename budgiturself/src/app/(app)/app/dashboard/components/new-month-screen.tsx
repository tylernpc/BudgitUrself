"use client";

import { Banknote, CalendarDays, CreditCard, Landmark, ShoppingCart } from "lucide-react";
import { summarizeBudget } from "@/lib/budget/calculations";
import { monthName } from "@/lib/budget/month";
import type { Budget } from "@/lib/budget/types";
import { formatCurrency, formatWholeCurrency } from "@/lib/format";
import { budgetReducer } from "../lib/budget-reducer";
import { horizonTheme } from "./overview-screen";
import { Row, Screen, SCREEN_ICON } from "./screen";
import { PrimaryButton } from "./sheet";

interface NewMonthScreenProps {
  budget: Budget;
  month: string;
  onEditBank: () => void;
  onEditIncome: () => void;
  onStart: () => void;
}

/** Takes over the first time the app is opened in a new month, until it is started. */
export function NewMonthScreen({
  budget,
  month,
  onEditBank,
  onEditIncome,
  onStart,
}: NewMonthScreenProps) {
  const next = budgetReducer(budget, { type: "startMonth", month });
  const summary = summarizeBudget(next);

  const total = (icon: React.ReactNode, title: string, value: React.ReactNode) => (
    <li className="flex min-h-[68px] items-center gap-3.5 text-[17px] font-medium">
      <span className="grid size-11 place-items-center rounded-full bg-chip">{icon}</span>
      <span className="flex-1">{title}</span>
      <span className="font-display text-[27px]">{value}</span>
    </li>
  );

  return (
    <Screen
      theme={horizonTheme(next, summary)}
      title="Horizon"
      eyebrow={monthName(month)}
      value={summary.horizonView}
      size="lg"
    >
      <ul>
        <Row
          icon={<Landmark className={SCREEN_ICON} />}
          tone="good"
          title="Bank"
          value={formatCurrency(next.bankBalance)}
          onClick={onEditBank}
        />
        <Row
          icon={<Banknote className={SCREEN_ICON} />}
          title="Paycheck"
          value={formatCurrency(next.monthlyIncome)}
          onClick={onEditIncome}
        />
        {total(
          <CreditCard className={SCREEN_ICON} />,
          "Cards",
          formatCurrency(summary.creditCardDebt),
        )}
        {total(
          <CalendarDays className={SCREEN_ICON} />,
          "Bills",
          formatCurrency(summary.monthlyBillsTotal),
        )}
        {total(
          <ShoppingCart className={SCREEN_ICON} />,
          "Budgets",
          <>
            $0
            <span className="text-lg text-ink-faint">
              {" "}
              / {formatWholeCurrency(summary.monthlyExpensesTotal).slice(1)}
            </span>
          </>,
        )}
      </ul>
      <PrimaryButton type="button" onClick={onStart} className="mt-6">
        Start {monthName(month)}
      </PrimaryButton>
    </Screen>
  );
}
