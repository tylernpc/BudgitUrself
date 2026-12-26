"use client";

import { useState, type ReactNode } from "react";
import { BudgetWorkspace } from "@/app/(app)/app/dashboard/components/budget-workspace";
import type { Profile } from "@/app/(app)/app/dashboard/components/settings-button";
import {
  budgetReducer,
  type OptimisticBudgetAction,
} from "@/app/(app)/app/dashboard/lib/budget-reducer";
import { transactionsReducer } from "@/app/(app)/app/dashboard/lib/transactions-reducer";
import type { Budget, Transaction } from "@/lib/budget/types";

/** The journal entry the repository would write for this change, if it writes one. */
function journalEntry(
  budget: Budget,
  action: OptimisticBudgetAction,
): (Pick<Transaction, "kind" | "label" | "amount"> & { detail?: string }) | undefined {
  switch (action.type) {
    case "setBankBalance":
      return { kind: "bankAdjust", label: "Bank balance", amount: action.bankBalance };
    case "setMonthlyIncome":
      return { kind: "incomeAdjust", label: "Monthly income", amount: action.monthlyIncome };
    case "logSpending": {
      const { amount, expenseId, cardId } = action.input;
      const expense = budget.monthlyExpenses.find(({ id }) => id === expenseId);
      const card = budget.creditCards.find(({ id }) => id === cardId);
      const source = card?.name ?? "Bank";
      return expense
        ? { kind: "expenseSpend", label: expense.name, detail: source, amount }
        : { kind: card ? "cardCharge" : "bankSpend", label: source, amount };
    }
    case "payCreditCard": {
      const card = budget.creditCards.find(({ id }) => id === action.input.id);
      return card && { kind: "cardPayment", label: card.name, amount: action.input.amount };
    }
    case "setBillPaid": {
      const bill = budget.bills.find(({ id }) => id === action.id);
      return bill && action.paid
        ? {
            kind: "billPaid",
            label: bill.name,
            detail:
              budget.creditCards.find(({ id }) => bill.type === "digital" && id === bill.cardId)
                ?.name ?? "Bank",
            amount: bill.amount,
          }
        : undefined;
    }
    case "setIncomeReceived":
      return action.received
        ? { kind: "incomeReceived", label: "Paycheck", amount: budget.monthlyIncome }
        : undefined;
    case "addBill":
      return { kind: "billAdded", label: action.input.name, amount: action.input.amount };
    case "removeBill": {
      const bill = budget.bills.find(({ id }) => id === action.id);
      return bill && { kind: "billRemoved", label: bill.name, amount: bill.amount };
    }
  }
}

/** The real dashboard, with component state standing in for the database. */
export function PreviewDashboard({
  initialBudget,
  initialTransactions,
  profile,
  desktopHeader,
}: {
  initialBudget: Budget;
  initialTransactions: Transaction[];
  profile: Profile;
  desktopHeader: ReactNode;
}) {
  const [budget, setBudget] = useState(initialBudget);
  const [transactions, setTransactions] = useState(initialTransactions);

  const handleBudgetAction = (action: OptimisticBudgetAction) => {
    const entry = journalEntry(budget, action);
    setBudget((current) => budgetReducer(current, action));
    if (action.type === "undoSpending") {
      setTransactions((current) => current.slice(1));
    }
    if (entry) {
      const transaction = {
        detail: null,
        ...entry,
        id: crypto.randomUUID(),
        occurredAt: new Date(),
      };
      setTransactions((current) => [transaction, ...current]);
    }
  };

  return (
    <BudgetWorkspace
      userId="preview"
      budget={budget}
      transactions={transactions}
      profile={profile}
      desktopHeader={desktopHeader}
      preview={{
        onBudgetAction: handleBudgetAction,
        onTransactionAction: (action) =>
          setTransactions((current) => transactionsReducer(current, action)),
      }}
    />
  );
}
