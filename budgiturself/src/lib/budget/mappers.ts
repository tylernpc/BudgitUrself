import "server-only";

import type { Prisma } from "@prisma/client";
import type {
  Bill as BillRow,
  BillType as BillTypeRow,
  CreditCard as CreditCardRow,
  MonthlyExpense as MonthlyExpenseRow,
  Transaction as TransactionRow,
  TransactionKind as TransactionKindRow,
} from "@prisma/client";
import type {
  BillInput,
  BillUpdateInput,
  CreditCardInput,
  CreditCardUpdateInput,
  MonthlyExpenseInput,
  MonthlyExpenseUpdateInput,
} from "@/lib/budget/schemas";
import type {
  Bill,
  Budget,
  CreditCard,
  ExpenseColorKey,
  ExpenseIconKey,
  MonthlyExpense,
  Transaction,
  TransactionKind,
} from "@/lib/budget/types";

/**
 * A journal entry on its way into the database. `id` and `occurredAt` are the
 * database's to assign, and nothing outside the repository builds one of
 * these — entries are derived from a mutation, never accepted from a client.
 */
export type TransactionEntry = Omit<Transaction, "id" | "occurredAt" | "detail"> & {
  detail?: string | null;
};

const transactionKindToDomain: Record<TransactionKindRow, TransactionKind> = {
  CARD_CHARGE: "cardCharge",
  EXPENSE_SPEND: "expenseSpend",
  BANK_ADJUST: "bankAdjust",
  INCOME_ADJUST: "incomeAdjust",
  BILL_ADDED: "billAdded",
  BILL_REMOVED: "billRemoved",
  BANK_SPEND: "bankSpend",
  BILL_PAID: "billPaid",
  CARD_PAYMENT: "cardPayment",
  INCOME_RECEIVED: "incomeReceived",
};

const transactionKindToRow: Record<TransactionKind, TransactionKindRow> = {
  cardCharge: "CARD_CHARGE",
  expenseSpend: "EXPENSE_SPEND",
  bankAdjust: "BANK_ADJUST",
  incomeAdjust: "INCOME_ADJUST",
  billAdded: "BILL_ADDED",
  billRemoved: "BILL_REMOVED",
  bankSpend: "BANK_SPEND",
  billPaid: "BILL_PAID",
  cardPayment: "CARD_PAYMENT",
  incomeReceived: "INCOME_RECEIVED",
};

/**
 * Explicit, two-way mapping between Prisma's generated row shapes and the
 * pure domain entities in `@/lib/budget/types`. This is the *only* file (with
 * `prisma-budget-repository.ts`) allowed to import `@prisma/client` types.
 * Nothing here is re-exported, so a schema-generator change can never widen
 * into a breaking change for a Server/Client Component.
 */

// ---------------------------------------------------------------------------
// Database row -> Domain entity
// ---------------------------------------------------------------------------

export function toDomainCreditCard(row: CreditCardRow): CreditCard {
  return {
    id: row.id,
    name: row.name,
    balance: row.balance.toNumber(),
    limit: row.limit.toNumber(),
  };
}

export function toDomainMonthlyExpense(row: MonthlyExpenseRow): MonthlyExpense {
  return {
    id: row.id,
    name: row.name,
    amount: row.amount.toNumber(),
    spent: row.spent.toNumber(),
    trackSpending: row.trackSpending,
    // Written only through `monthlyExpenseSchema`, which restricts these to
    // `EXPENSE_ICON_KEYS`/`EXPENSE_COLOR_KEYS` — safe to widen back from the
    // DB's plain `TEXT` columns.
    icon: row.icon as ExpenseIconKey,
    color: row.color as ExpenseColorKey,
  };
}

/**
 * Prisma has no discriminated-union column type, so a `Bill` row carries all
 * of `cardId` / `category` / `owedTo` as nullable columns. The DB enforces the
 * pairing via a CHECK constraint (see the migration); this function re-checks
 * it at the boundary so a malformed row fails loudly here instead of handing
 * the UI a `Bill` that satisfies neither branch of the domain union.
 */
export function toDomainBill(row: BillRow): Bill {
  const base = {
    id: row.id,
    name: row.name,
    amount: row.amount.toNumber(),
    chargeDate: row.chargeDate,
    paid: row.paid,
  };

  if (row.type === "DIGITAL") {
    if (row.cardId === null || row.category === null) {
      throw new Error(`Bill ${row.id} is DIGITAL but missing cardId/category`);
    }
    return { ...base, type: "digital", cardId: row.cardId, category: row.category };
  }

  if (row.type === "RECURRING") {
    return { ...base, type: "recurring" };
  }

  if (row.owedTo === null) {
    throw new Error(`Bill ${row.id} is PERSONAL but missing owedTo`);
  }
  return { ...base, type: "personal", owedTo: row.owedTo };
}

export function toDomainTransaction(row: TransactionRow): Transaction {
  return {
    id: row.id,
    kind: transactionKindToDomain[row.kind],
    label: row.label,
    detail: row.detail,
    amount: row.amount.toNumber(),
    occurredAt: row.occurredAt,
  };
}

/** Shape returned by `db.user.findUniqueOrThrow` with the budget `select`, see prisma-budget-repository.ts. */
export interface BudgetRow {
  bankBalance: Prisma.Decimal;
  monthlyIncome: Prisma.Decimal;
  incomeReceived: boolean;
  budgetMonth: string;
  creditCards: CreditCardRow[];
  monthlyExpenses: MonthlyExpenseRow[];
  bills: BillRow[];
}

export function toDomainBudget(row: BudgetRow): Budget {
  return {
    bankBalance: row.bankBalance.toNumber(),
    monthlyIncome: row.monthlyIncome.toNumber(),
    incomeReceived: row.incomeReceived,
    month: row.budgetMonth,
    creditCards: row.creditCards.map(toDomainCreditCard),
    monthlyExpenses: row.monthlyExpenses.map(toDomainMonthlyExpense),
    bills: row.bills.map(toDomainBill),
  };
}

// ---------------------------------------------------------------------------
// Domain input -> Prisma write payload
// ---------------------------------------------------------------------------

export function toCreditCardCreateData(
  userId: string,
  input: CreditCardInput,
): Prisma.CreditCardUncheckedCreateInput {
  return { userId, name: input.name, balance: input.balance, limit: input.limit };
}

export function toCreditCardUpdateData(
  input: CreditCardUpdateInput,
): Prisma.CreditCardUncheckedUpdateInput {
  return { name: input.name, balance: input.balance, limit: input.limit };
}

export function toMonthlyExpenseCreateData(
  userId: string,
  input: MonthlyExpenseInput,
): Prisma.MonthlyExpenseUncheckedCreateInput {
  return {
    userId,
    name: input.name,
    amount: input.amount,
    spent: input.spent,
    trackSpending: input.trackSpending,
    icon: input.icon,
    color: input.color,
  };
}

export function toMonthlyExpenseUpdateData(
  input: MonthlyExpenseUpdateInput,
): Prisma.MonthlyExpenseUncheckedUpdateInput {
  return {
    name: input.name,
    amount: input.amount,
    spent: input.spent,
    trackSpending: input.trackSpending,
    icon: input.icon,
    color: input.color,
  };
}

const billTypeToRow: Record<Bill["type"], BillTypeRow> = {
  digital: "DIGITAL",
  personal: "PERSONAL",
  recurring: "RECURRING",
};

/**
 * The branch columns are always written as a pair: the active branch set, the
 * other explicitly nulled. `Bill_type_fields_check` rejects any row where a
 * leftover `cardId` or `owedTo` survives a change of type.
 */
function toBillColumns(input: BillInput) {
  const base = {
    name: input.name,
    amount: input.amount,
    chargeDate: input.chargeDate,
    type: billTypeToRow[input.type],
  };

  if (input.type === "digital") {
    return { ...base, cardId: input.cardId, category: input.category, owedTo: null };
  }

  if (input.type === "recurring") {
    return { ...base, cardId: null, category: null, owedTo: null };
  }

  return { ...base, owedTo: input.owedTo, cardId: null, category: null };
}

export function toBillCreateData(
  userId: string,
  input: BillInput,
): Prisma.BillUncheckedCreateInput {
  return { userId, ...toBillColumns(input) };
}

export function toBillUpdateData({
  id: _id,
  ...input
}: BillUpdateInput): Prisma.BillUncheckedUpdateInput {
  return toBillColumns(input);
}

export function toTransactionCreateData(
  userId: string,
  entry: TransactionEntry,
): Prisma.TransactionUncheckedCreateInput {
  return {
    userId,
    kind: transactionKindToRow[entry.kind],
    label: entry.label,
    detail: entry.detail ?? null,
    amount: entry.amount,
  };
}
