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
import type { Bill, Budget, CreditCard, MonthlyExpense, Transaction } from "@/lib/budget/types";

/**
 * Port for the Budget aggregate. Every method is scoped by `userId`; this
 * is the ownership boundary, and callers must resolve the current user (see
 * `requireCurrentUser` in `@/lib/auth/dal`) before reaching this interface.
 *
 * Signatures are expressed purely in domain types (`@/lib/budget/types`,
 * `@/lib/budget/schemas`). No Prisma-generated type may appear here. That
 * keeps this file safe to import from Server Components, Server Actions, or
 * a future non-Prisma implementation (e.g. an in-memory fake for tests)
 * without dragging `@prisma/client` into the bundle.
 */
export interface BudgetRepository {
  getBudget(userId: string): Promise<Budget>;

  setBankBalance(userId: string, bankBalance: number): Promise<void>;
  setMonthlyIncome(userId: string, monthlyIncome: number): Promise<void>;
  setIncomeReceived(userId: string, received: boolean): Promise<void>;

  /**
   * Records one purchase: the budget it counts against fills up, and the card
   * or bank account that paid for it moves with it.
   */
  logSpending(userId: string, input: SpendingInput): Promise<void>;
  undoSpending(userId: string, input: SpendingInput): Promise<void>;

  /** Resets paid bills, budget spending and received income. Balances carry over. */
  startMonth(userId: string, month: string): Promise<void>;

  addCreditCard(userId: string, input: CreditCardInput): Promise<CreditCard>;
  updateCreditCard(userId: string, input: CreditCardUpdateInput): Promise<void>;
  /** Moves money from the bank to the card, so both fall by the amount. */
  payCreditCard(userId: string, input: CreditCardPaymentInput): Promise<void>;
  removeCreditCard(userId: string, id: string): Promise<void>;

  addMonthlyExpense(userId: string, input: MonthlyExpenseInput): Promise<MonthlyExpense>;
  updateMonthlyExpense(userId: string, input: MonthlyExpenseUpdateInput): Promise<void>;
  removeMonthlyExpense(userId: string, id: string): Promise<void>;

  addBill(userId: string, input: BillInput): Promise<Bill>;
  updateBill(userId: string, input: BillUpdateInput): Promise<void>;
  removeBill(userId: string, id: string): Promise<void>;
  /** Also moves the money: out of the bank, or onto the card the bill charges. */
  setBillPaid(userId: string, id: string, paid: boolean): Promise<void>;

  /**
   * The journal, newest first. There is no `addTransaction`: entries are a
   * side effect of the mutations above, written in the same database
   * transaction as the change they describe, so no caller can record a
   * movement that did not happen or skip recording one that did.
   *
   * Removal is the exception — the journal is the only table here that grows
   * without bound, so clearing it has to be something the user can do. It
   * deletes the record, never the balance the record describes.
   */
  listTransactions(userId: string): Promise<Transaction[]>;
  removeTransaction(userId: string, id: string): Promise<void>;
  clearTransactions(userId: string): Promise<void>;
}
