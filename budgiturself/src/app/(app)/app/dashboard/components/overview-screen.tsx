"use client";

import type { ReactNode } from "react";
import { Banknote, CalendarDays, CreditCard as CreditCardIcon, Landmark } from "lucide-react";
import { utilization, type BudgetSummary } from "@/lib/budget/calculations";
import type { Budget, CreditCard } from "@/lib/budget/types";
import { formatCurrency, formatPercent } from "@/lib/format";
import { Divider, HeroStats, NewRow, Row, Screen, SCREEN_ICON, TodoRow } from "./screen";
import type { SectionTheme } from "./sheet";

/** A card carrying more of its limit than this is worth pointing out. */
export const HIGH_USE = 0.7;

export function isEmptyBudget(budget: Budget): boolean {
  return (
    budget.bankBalance === 0 &&
    budget.monthlyIncome === 0 &&
    budget.creditCards.length === 0 &&
    budget.bills.length === 0 &&
    budget.monthlyExpenses.length === 0
  );
}

/** Horizon's colour says whether the month works before the number does. */
export function horizonTheme(budget: Budget, summary: BudgetSummary): SectionTheme {
  if (isEmptyBudget(budget)) {
    return "theme-empty";
  }
  return summary.horizonView < 0 ? "theme-short" : "theme-horizon";
}

interface OverviewScreenProps {
  budget: Budget;
  summary: BudgetSummary;
  corner: ReactNode;
  onEditBank: () => void;
  onEditIncome: () => void;
  onOpenCard: (card: CreditCard | null) => void;
  onAddBill: () => void;
}

export function OverviewScreen({
  budget,
  summary,
  corner,
  onEditBank,
  onEditIncome,
  onOpenCard,
  onAddBill,
}: OverviewScreenProps) {
  const empty = isEmptyBudget(budget);
  const { creditCards } = budget;

  return (
    <Screen
      theme={horizonTheme(budget, summary)}
      title="Horizon"
      corner={corner}
      value={summary.horizonView}
      size="lg"
      faint={empty}
      hero={
        <HeroStats
          stats={[
            { label: "In", value: summary.totalIn },
            { label: "Out", value: summary.totalOut },
          ]}
        />
      }
    >
      <ul>
        {empty ? (
          <TodoRow icon={<Landmark className={SCREEN_ICON} />} title="Bank" onClick={onEditBank} />
        ) : (
          <Row
            icon={<Landmark className={SCREEN_ICON} />}
            tone="good"
            title="Bank"
            value={formatCurrency(budget.bankBalance)}
            onClick={onEditBank}
          />
        )}
        {budget.monthlyIncome === 0 && (
          <TodoRow
            icon={<Banknote className={SCREEN_ICON} />}
            title="Paycheck"
            onClick={onEditIncome}
          />
        )}
        {creditCards.map((card) => {
          const used = utilization(card.balance, card.limit);
          const high = used > HIGH_USE;
          return (
            <Row
              key={card.id}
              icon={<CreditCardIcon className={SCREEN_ICON} />}
              tone={high ? "alert" : "plain"}
              title={
                <>
                  {card.name}
                  {high && <span className="ml-2 text-sm text-alert">{formatPercent(used)}</span>}
                </>
              }
              value={formatCurrency(card.balance)}
              onClick={() => onOpenCard(card)}
            />
          );
        })}
        {creditCards.length === 0 ? (
          <TodoRow
            icon={<CreditCardIcon className={SCREEN_ICON} />}
            title="Card"
            onClick={() => onOpenCard(null)}
          />
        ) : (
          <NewRow title="New card" onClick={() => onOpenCard(null)} />
        )}
        {budget.bills.length === 0 && (
          <TodoRow
            icon={<CalendarDays className={SCREEN_ICON} />}
            title="Bill"
            onClick={onAddBill}
          />
        )}
        {creditCards.length > 0 && (
          <>
            <Divider />
            <li className="flex min-h-[62px] items-center justify-between text-[17px] font-medium">
              Owed
              <span className="font-display text-[27px]">
                {formatCurrency(summary.creditCardDebt)}
              </span>
            </li>
          </>
        )}
      </ul>
    </Screen>
  );
}
