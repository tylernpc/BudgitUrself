import type { Bill, Budget, DigitalBill, PersonalBill, RecurringBill } from "@/lib/budget/types";

export interface BudgetSummary {
  creditCardDebt: number;
  digitalBills: DigitalBill[];
  personalBills: PersonalBill[];
  recurringBills: RecurringBill[];
  digitalBillsTotal: number;
  personalBillsTotal: number;
  recurringBillsTotal: number;
  monthlyBillsTotal: number;
  monthlyExpensesTotal: number;
  /** What the month's budgets and bills cost in full, settled or not. */
  fixedExpensesTotal: number;
  safeToSpend: number;
  /** Income that has not reached the bank yet. */
  pendingIncome: number;
  budgetsRemaining: number;
  unpaidBillsTotal: number;
  totalIn: number;
  totalOut: number;
  horizonView: number;
}

const sum = (values: readonly { amount: number }[]) =>
  values.reduce((total, value) => total + value.amount, 0);

export function isDigitalBill(bill: Bill): bill is DigitalBill {
  return bill.type === "digital";
}

export function isPersonalBill(bill: Bill): bill is PersonalBill {
  return bill.type === "personal";
}

export function isRecurringBill(bill: Bill): bill is RecurringBill {
  return bill.type === "recurring";
}

export function byChargeDate<T extends Bill>(bills: readonly T[]): T[] {
  return [...bills].sort((a, b) => a.chargeDate - b.chargeDate);
}

export function summarizeBudget(budget: Budget): BudgetSummary {
  const creditCardDebt = budget.creditCards.reduce((total, card) => total + card.balance, 0);

  const digitalBills = byChargeDate(budget.bills.filter(isDigitalBill));
  const personalBills = byChargeDate(budget.bills.filter(isPersonalBill));
  const recurringBills = byChargeDate(budget.bills.filter(isRecurringBill));
  const digitalBillsTotal = sum(digitalBills);
  const personalBillsTotal = sum(personalBills);
  const recurringBillsTotal = sum(recurringBills);
  const monthlyBillsTotal = digitalBillsTotal + personalBillsTotal + recurringBillsTotal;

  // A budget costs what was planned, or what was really spent once that is more.
  const monthlyExpensesTotal = budget.monthlyExpenses.reduce(
    (total, { amount, spent }) => total + Math.max(amount, spent),
    0,
  );
  const fixedExpensesTotal = monthlyExpensesTotal + monthlyBillsTotal;

  // Horizon only counts money that has yet to move. Paying a bill, receiving
  // income or spending from a budget changes the bank or a card by the same
  // amount it drops out of here, so none of them move Horizon.
  const pendingIncome = budget.incomeReceived ? 0 : budget.monthlyIncome;
  const budgetsRemaining = budget.monthlyExpenses.reduce(
    (total, { amount, spent }) => total + Math.max(amount - spent, 0),
    0,
  );
  const unpaidBillsTotal = sum(budget.bills.filter((bill) => !bill.paid));
  const totalIn = budget.bankBalance + pendingIncome;
  const totalOut = creditCardDebt + budgetsRemaining + unpaidBillsTotal;

  return {
    creditCardDebt,
    digitalBills,
    personalBills,
    recurringBills,
    digitalBillsTotal,
    personalBillsTotal,
    recurringBillsTotal,
    monthlyBillsTotal,
    monthlyExpensesTotal,
    fixedExpensesTotal,
    safeToSpend: budget.monthlyIncome - fixedExpensesTotal,
    pendingIncome,
    budgetsRemaining,
    unpaidBillsTotal,
    totalIn,
    totalOut,
    horizonView: totalIn - totalOut,
  };
}

/** Shared by credit card usage and expense-contribution tracking — both are "used out of a cap." */
export function utilization(used: number, limit: number): number {
  if (limit <= 0) {
    return 0;
  }

  return Math.min(used / limit, 1);
}
