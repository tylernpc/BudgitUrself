import type { Bill, Budget } from "@/lib/budget/types";
import type {
  BillInput,
  BillUpdateInput,
  CreditCardInput,
  CreditCardPaymentInput,
  CreditCardUpdateInput,
  MonthlyExpenseInput,
  MonthlyExpenseUpdateInput,
  SpendingInput,
} from "@/lib/budget/schemas";

/**
 * The optimistic-UI counterpart to each Server Action in `actions.ts`. Applied
 * synchronously (via `useOptimistic`) the moment a mutation is fired, before
 * the network round-trip resolves. `id` fields on "add" variants are client-
 * generated placeholders — the real row gets its real id once the action
 * succeeds and `revalidatePath` brings the server's copy back down.
 */
export type OptimisticBudgetAction =
  | { type: "setBankBalance"; bankBalance: number }
  | { type: "setMonthlyIncome"; monthlyIncome: number }
  | { type: "addCreditCard"; id: string; input: CreditCardInput }
  | { type: "updateCreditCard"; input: CreditCardUpdateInput }
  | { type: "payCreditCard"; input: CreditCardPaymentInput }
  | { type: "removeCreditCard"; id: string }
  | { type: "addMonthlyExpense"; id: string; input: MonthlyExpenseInput }
  | { type: "updateMonthlyExpense"; input: MonthlyExpenseUpdateInput }
  | { type: "removeMonthlyExpense"; id: string }
  | { type: "addBill"; id: string; input: BillInput }
  | { type: "updateBill"; input: BillUpdateInput }
  | { type: "removeBill"; id: string }
  | { type: "setBillPaid"; id: string; paid: boolean }
  | { type: "setIncomeReceived"; received: boolean }
  | { type: "logSpending"; input: SpendingInput }
  | { type: "undoSpending"; input: SpendingInput }
  | { type: "startMonth"; month: string };

/** Takes `amount` out of the bank, or puts it on a card. Negative puts it back. */
function moveMoney(budget: Budget, cardId: string | null, amount: number): Budget {
  if (!cardId) {
    return { ...budget, bankBalance: budget.bankBalance - amount };
  }
  return {
    ...budget,
    creditCards: budget.creditCards.map((card) =>
      card.id === cardId ? { ...card, balance: card.balance + amount } : card,
    ),
  };
}

const billCard = (bill: BillInput) => (bill.type === "digital" ? bill.cardId : null);

function spend(budget: Budget, { expenseId, cardId }: SpendingInput, amount: number): Budget {
  return {
    ...moveMoney(budget, cardId, amount),
    monthlyExpenses: budget.monthlyExpenses.map((expense) =>
      expense.id === expenseId ? { ...expense, spent: expense.spent + amount } : expense,
    ),
  };
}

export function budgetReducer(budget: Budget, action: OptimisticBudgetAction): Budget {
  switch (action.type) {
    case "setBankBalance":
      return { ...budget, bankBalance: action.bankBalance };

    case "setMonthlyIncome":
      return {
        ...budget,
        monthlyIncome: action.monthlyIncome,
        bankBalance: budget.incomeReceived
          ? budget.bankBalance + action.monthlyIncome - budget.monthlyIncome
          : budget.bankBalance,
      };

    case "addCreditCard":
      return {
        ...budget,
        creditCards: [...budget.creditCards, { id: action.id, ...action.input }],
      };

    case "updateCreditCard":
      return {
        ...budget,
        creditCards: budget.creditCards.map((card) =>
          card.id === action.input.id ? { ...card, ...action.input } : card,
        ),
      };

    case "payCreditCard":
      return moveMoney(
        moveMoney(budget, action.input.id, -action.input.amount),
        null,
        action.input.amount,
      );

    case "removeCreditCard":
      return {
        ...budget,
        creditCards: budget.creditCards.filter((card) => card.id !== action.id),
        // The database cascades the same way.
        bills: budget.bills.filter((bill) => billCard(bill) !== action.id),
      };

    case "addMonthlyExpense":
      return {
        ...budget,
        monthlyExpenses: [...budget.monthlyExpenses, { id: action.id, ...action.input }],
      };

    case "updateMonthlyExpense":
      return {
        ...budget,
        monthlyExpenses: budget.monthlyExpenses.map((expense) =>
          expense.id === action.input.id ? action.input : expense,
        ),
      };

    case "removeMonthlyExpense":
      return {
        ...budget,
        monthlyExpenses: budget.monthlyExpenses.filter((expense) => expense.id !== action.id),
      };

    case "addBill":
      return {
        ...budget,
        bills: [...budget.bills, { ...action.input, id: action.id, paid: false } as Bill],
      };

    case "updateBill": {
      const { input } = action;
      const before = budget.bills.find((bill) => bill.id === input.id);
      if (!before) {
        return budget;
      }

      const moved = before.paid
        ? moveMoney(
            moveMoney(budget, billCard(before), -before.amount),
            billCard(input),
            input.amount,
          )
        : budget;
      return {
        ...moved,
        bills: budget.bills.map((bill) =>
          bill.id === input.id ? { ...input, paid: before.paid } : bill,
        ),
      };
    }

    case "removeBill":
      return {
        ...budget,
        bills: budget.bills.filter((bill) => bill.id !== action.id),
      };

    case "setBillPaid": {
      const bill = budget.bills.find(({ id }) => id === action.id);
      if (!bill || bill.paid === action.paid) {
        return budget;
      }

      return {
        ...moveMoney(budget, billCard(bill), action.paid ? bill.amount : -bill.amount),
        bills: budget.bills.map((other) =>
          other.id === action.id ? { ...other, paid: action.paid } : other,
        ),
      };
    }

    case "setIncomeReceived": {
      if (budget.incomeReceived === action.received) {
        return budget;
      }

      const amount = action.received ? -budget.monthlyIncome : budget.monthlyIncome;
      return { ...moveMoney(budget, null, amount), incomeReceived: action.received };
    }

    case "logSpending":
      return spend(budget, action.input, action.input.amount);

    case "undoSpending":
      return spend(budget, action.input, -action.input.amount);

    case "startMonth":
      return {
        ...budget,
        month: action.month,
        incomeReceived: false,
        bills: budget.bills.map((bill) => ({ ...bill, paid: false })),
        monthlyExpenses: budget.monthlyExpenses.map((expense) => ({ ...expense, spent: 0 })),
      };
  }
}
