"use client";

import type { ReactNode } from "react";
import { Banknote, CalendarDays, ChevronRight } from "lucide-react";
import { utilization, type BudgetSummary } from "@/lib/budget/calculations";
import type { Budget, ExpenseColorKey, ExpenseIconKey, MonthlyExpense } from "@/lib/budget/types";
import { formatCurrency, formatWholeCurrency } from "@/lib/format";
import { EXPENSE_ICON_MAP } from "./expense-icon";
import { HeroStats, Meter, NewRow, Row, Screen, SCREEN_ICON, TodoRow } from "./screen";

/** A budget this close to its limit turns red. */
const NEARLY_SPENT = 0.8;

export interface BudgetDraft {
  name: string;
  icon: ExpenseIconKey;
  color: ExpenseColorKey;
}

const SUGGESTIONS: BudgetDraft[] = [
  { name: "Groceries", icon: "shopping-cart", color: "emerald" },
  { name: "Eating out", icon: "utensils", color: "amber" },
  { name: "Gas", icon: "fuel", color: "sky" },
];

interface FlowScreenProps {
  budget: Budget;
  summary: BudgetSummary;
  corner: ReactNode;
  onEditIncome: () => void;
  onToggleIncome: () => void;
  onOpenBudget: (expense: MonthlyExpense | null, draft?: BudgetDraft) => void;
  onShowBills: () => void;
}

export function FlowScreen({
  budget,
  summary,
  corner,
  onEditIncome,
  onToggleIncome,
  onOpenBudget,
  onShowBills,
}: FlowScreenProps) {
  const { monthlyExpenses, monthlyIncome, incomeReceived } = budget;

  return (
    <Screen
      theme="theme-flow"
      title="Flow"
      corner={corner}
      value={summary.safeToSpend}
      faint={monthlyIncome === 0 && summary.fixedExpensesTotal === 0}
      hero={
        <HeroStats
          stats={[
            { label: "In", value: monthlyIncome },
            { label: "Out", value: summary.fixedExpensesTotal },
          ]}
        />
      }
    >
      <ul>
        {monthlyIncome === 0 ? (
          <TodoRow
            icon={<Banknote className={SCREEN_ICON} />}
            title="Paycheck"
            onClick={onEditIncome}
          />
        ) : (
          <Row
            icon={<Banknote className={SCREEN_ICON} />}
            title="Paycheck"
            value={formatCurrency(monthlyIncome)}
            onClick={onEditIncome}
            check={{
              done: incomeReceived,
              label: "Paycheck received",
              onToggle: onToggleIncome,
            }}
          />
        )}
        {budget.bills.length > 0 && (
          <Row
            icon={<CalendarDays className={SCREEN_ICON} />}
            title="Bills"
            value={
              <span className="flex items-center gap-1.5">
                {formatCurrency(summary.monthlyBillsTotal)}
                <ChevronRight className="-mr-1.5 size-5 text-ink-faint" />
              </span>
            }
            onClick={onShowBills}
          />
        )}
        {monthlyExpenses.map((expense) => {
          const Icon = EXPENSE_ICON_MAP[expense.icon];
          const used = utilization(expense.spent, expense.amount);
          const hot = expense.trackSpending && used > NEARLY_SPENT;
          return (
            <Row
              key={expense.id}
              icon={<Icon className={SCREEN_ICON} />}
              tone={hot ? "alert" : "plain"}
              title={expense.name}
              sub={expense.trackSpending && <Meter used={used} hot={hot} />}
              value={
                expense.trackSpending ? (
                  <>
                    {formatWholeCurrency(expense.spent)}
                    <span className="text-lg text-ink-faint">
                      {" "}
                      / {formatWholeCurrency(expense.amount).slice(1)}
                    </span>
                  </>
                ) : (
                  formatCurrency(expense.amount)
                )
              }
              onClick={() => onOpenBudget(expense)}
            />
          );
        })}
        {monthlyExpenses.length === 0 &&
          SUGGESTIONS.map((draft) => {
            const Icon = EXPENSE_ICON_MAP[draft.icon];
            return (
              <TodoRow
                key={draft.name}
                icon={<Icon className={SCREEN_ICON} />}
                title={draft.name}
                onClick={() => onOpenBudget(null, draft)}
              />
            );
          })}
        <NewRow title="New budget" onClick={() => onOpenBudget(null)} />
      </ul>
    </Screen>
  );
}
