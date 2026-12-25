import "server-only";

import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import {
  toBillCreateData,
  toBillUpdateData,
  toCreditCardCreateData,
  toCreditCardUpdateData,
  toDomainBill,
  toDomainBudget,
  toDomainCreditCard,
  toDomainMonthlyExpense,
  toDomainTransaction,
  toMonthlyExpenseCreateData,
  toMonthlyExpenseUpdateData,
  toTransactionCreateData,
  type TransactionEntry,
} from "@/lib/budget/mappers";
import type { BudgetRepository } from "@/lib/budget/repository";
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

const budgetSelect = {
  bankBalance: true,
  monthlyIncome: true,
  incomeReceived: true,
  budgetMonth: true,
  creditCards: { orderBy: { createdAt: "asc" } },
  monthlyExpenses: { orderBy: { createdAt: "asc" } },
  bills: { orderBy: { chargeDate: "asc" } },
} satisfies Prisma.UserSelect;

type Tx = Prisma.TransactionClient;

/** Takes `amount` out of the bank, or puts it on a card. Negative puts it back. */
async function moveMoney(tx: Tx, userId: string, cardId: string | null, amount: number) {
  if (cardId) {
    await tx.creditCard.updateMany({
      where: { id: cardId, userId },
      data: { balance: { increment: amount } },
    });
    return;
  }

  await tx.user.update({ where: { id: userId }, data: { bankBalance: { decrement: amount } } });
}

async function record(tx: Tx, userId: string, entry: TransactionEntry) {
  await tx.transaction.create({ data: toTransactionCreateData(userId, entry) });
}

/**
 * Drops the newest entry matching one being reversed, and says whether there was
 * one. `anyAmount` is for bills and income, whose figure may be edited in between.
 */
async function unrecord(tx: Tx, userId: string, entry: TransactionEntry, anyAmount = false) {
  const { amount, ...where } = toTransactionCreateData(userId, entry);
  const match = await tx.transaction.findFirst({
    where: anyAmount ? where : { ...where, amount },
    orderBy: { occurredAt: "desc" },
    select: { id: true },
  });

  if (!match) {
    return false;
  }

  const { count } = await tx.transaction.deleteMany({ where: { id: match.id } });
  return count > 0;
}

/**
 * Prisma implementation of the `BudgetRepository` port. Every method takes
 * `userId` as its first argument and threads it into the `WHERE` clause:
 * for reads that means selecting through the `User` relation, for
 * mutations on child rows it means `updateMany`/`deleteMany` scoped by
 * `{ id, userId }` rather than `id` alone, so one user can never touch
 * another user's row even given its id (no ownership check would otherwise
 * exist between the Server Action boundary and the database).
 */
class PrismaBudgetRepository implements BudgetRepository {
  async getBudget(userId: string) {
    const user = await db.user.findUniqueOrThrow({
      where: { id: userId },
      select: budgetSelect,
    });

    return toDomainBudget(user);
  }

  async setBankBalance(userId: string, bankBalance: number) {
    await db.$transaction([
      db.user.update({ where: { id: userId }, data: { bankBalance } }),
      db.transaction.create({
        data: toTransactionCreateData(userId, {
          kind: "bankAdjust",
          label: "Bank balance",
          amount: bankBalance,
        }),
      }),
    ]);
  }

  /** Income already in the bank takes the bank with it, so Horizon sees the new figure. */
  async setMonthlyIncome(userId: string, monthlyIncome: number) {
    await db.$transaction(async (tx) => {
      const user = await tx.user.findUniqueOrThrow({
        where: { id: userId },
        select: { monthlyIncome: true, incomeReceived: true },
      });

      if (user.incomeReceived) {
        await moveMoney(tx, userId, null, user.monthlyIncome.toNumber() - monthlyIncome);
      }

      await tx.user.update({ where: { id: userId }, data: { monthlyIncome } });
      await record(tx, userId, {
        kind: "incomeAdjust",
        label: "Monthly income",
        amount: monthlyIncome,
      });
    });
  }

  /** The `updateMany` guard makes a double tap a no-op rather than a second paycheck. */
  async setIncomeReceived(userId: string, received: boolean) {
    await db.$transaction(async (tx) => {
      const { count } = await tx.user.updateMany({
        where: { id: userId, incomeReceived: !received },
        data: { incomeReceived: received },
      });

      if (count === 0) {
        return;
      }

      const user = await tx.user.findUniqueOrThrow({
        where: { id: userId },
        select: { monthlyIncome: true },
      });
      const amount = user.monthlyIncome.toNumber();
      const entry: TransactionEntry = { kind: "incomeReceived", label: "Paycheck", amount };

      await moveMoney(tx, userId, null, received ? -amount : amount);
      await (received ? record(tx, userId, entry) : unrecord(tx, userId, entry, true));
    });
  }

  /** The journal entry a purchase writes, or null when it names a row the caller does not own. */
  private async spendingEntry(
    tx: Tx,
    userId: string,
    { amount, expenseId, cardId }: SpendingInput,
  ): Promise<TransactionEntry | null> {
    const [expense, card] = await Promise.all([
      expenseId
        ? tx.monthlyExpense.findFirst({
            where: { id: expenseId, userId },
            select: { name: true },
          })
        : null,
      cardId
        ? tx.creditCard.findFirst({ where: { id: cardId, userId }, select: { name: true } })
        : null,
    ]);

    if ((expenseId && !expense) || (cardId && !card)) {
      return null;
    }

    const source = card?.name ?? "Bank";
    if (expense) {
      return { kind: "expenseSpend", label: expense.name, detail: source, amount };
    }
    return { kind: card ? "cardCharge" : "bankSpend", label: source, amount };
  }

  async logSpending(userId: string, input: SpendingInput) {
    await db.$transaction(async (tx) => {
      const entry = await this.spendingEntry(tx, userId, input);
      if (!entry) {
        return;
      }

      if (input.expenseId) {
        await tx.monthlyExpense.updateMany({
          where: { id: input.expenseId, userId },
          data: { spent: { increment: input.amount } },
        });
      }
      await moveMoney(tx, userId, input.cardId, input.amount);
      await record(tx, userId, entry);
    });
  }

  /** Reverses only a purchase that is still in the journal, so undoing twice changes nothing. */
  async undoSpending(userId: string, input: SpendingInput) {
    await db.$transaction(async (tx) => {
      const entry = await this.spendingEntry(tx, userId, input);
      if (!entry || !(await unrecord(tx, userId, entry))) {
        return;
      }

      if (input.expenseId) {
        await tx.monthlyExpense.updateMany({
          where: { id: input.expenseId, userId },
          data: { spent: { decrement: input.amount } },
        });
      }
      await moveMoney(tx, userId, input.cardId, -input.amount);
    });
  }

  /** Only ever moves forward, so a second tab starting the same month cannot reset it twice. */
  async startMonth(userId: string, month: string) {
    await db.$transaction(async (tx) => {
      const { count } = await tx.user.updateMany({
        where: { id: userId, budgetMonth: { lt: month } },
        data: { budgetMonth: month, incomeReceived: false },
      });

      if (count === 0) {
        return;
      }

      await tx.bill.updateMany({ where: { userId }, data: { paid: false } });
      await tx.monthlyExpense.updateMany({ where: { userId }, data: { spent: 0 } });
    });
  }

  async addCreditCard(userId: string, input: CreditCardInput) {
    const row = await db.creditCard.create({ data: toCreditCardCreateData(userId, input) });
    return toDomainCreditCard(row);
  }

  async updateCreditCard(userId: string, input: CreditCardUpdateInput) {
    await db.creditCard.updateMany({
      where: { id: input.id, userId },
      data: toCreditCardUpdateData(input),
    });
  }

  /** Never pays off more than the card carries. */
  async payCreditCard(userId: string, input: CreditCardPaymentInput) {
    await db.$transaction(async (tx) => {
      const { count } = await tx.creditCard.updateMany({
        where: { id: input.id, userId, balance: { gte: input.amount } },
        data: { balance: { decrement: input.amount } },
      });

      if (count === 0) {
        return;
      }

      const card = await tx.creditCard.findUniqueOrThrow({
        where: { id: input.id },
        select: { name: true },
      });
      await moveMoney(tx, userId, null, input.amount);
      await record(tx, userId, { kind: "cardPayment", label: card.name, amount: input.amount });
    });
  }

  async removeCreditCard(userId: string, id: string) {
    await db.creditCard.deleteMany({ where: { id, userId } });
  }

  async addMonthlyExpense(userId: string, input: MonthlyExpenseInput) {
    const row = await db.monthlyExpense.create({ data: toMonthlyExpenseCreateData(userId, input) });
    return toDomainMonthlyExpense(row);
  }

  async updateMonthlyExpense(userId: string, input: MonthlyExpenseUpdateInput) {
    await db.monthlyExpense.updateMany({
      where: { id: input.id, userId },
      data: toMonthlyExpenseUpdateData(input),
    });
  }

  async removeMonthlyExpense(userId: string, id: string) {
    await db.monthlyExpense.deleteMany({ where: { id, userId } });
  }

  /**
   * The `Bill_cardId_fkey` foreign key guarantees `cardId` names a card that
   * exists; it cannot say whose. Bills are only ever written from a picker
   * listing the caller's own cards, so a foreign id is not a user mistake and
   * gets no friendly message — it fails here rather than filing one user's
   * bill against another user's card.
   */
  private async assertOwnsCard(userId: string, input: BillInput) {
    if (input.type !== "digital") {
      return;
    }

    const card = await db.creditCard.findFirst({
      where: { id: input.cardId, userId },
      select: { id: true },
    });

    if (!card) {
      throw new Error(`Credit card ${input.cardId} does not belong to user ${userId}`);
    }
  }

  async addBill(userId: string, input: BillInput) {
    await this.assertOwnsCard(userId, input);

    const row = await db.$transaction(async (tx) => {
      const bill = await tx.bill.create({ data: toBillCreateData(userId, input) });
      await tx.transaction.create({
        data: toTransactionCreateData(userId, {
          kind: "billAdded",
          label: bill.name,
          amount: input.amount,
        }),
      });
      return bill;
    });

    return toDomainBill(row);
  }

  /** A bill already paid moves the difference, or the whole amount if it now charges elsewhere. */
  async updateBill(userId: string, input: BillUpdateInput) {
    await this.assertOwnsCard(userId, input);

    await db.$transaction(async (tx) => {
      const before = await tx.bill.findFirst({
        where: { id: input.id, userId },
        select: { amount: true, cardId: true, paid: true },
      });

      if (!before) {
        return;
      }

      if (before.paid) {
        await moveMoney(tx, userId, before.cardId, -before.amount.toNumber());
        await moveMoney(tx, userId, input.type === "digital" ? input.cardId : null, input.amount);
      }

      await tx.bill.update({ where: { id: input.id }, data: toBillUpdateData(input) });
    });
  }

  /** Guarded like `setIncomeReceived`: the money moves only when the flag does. */
  async setBillPaid(userId: string, id: string, paid: boolean) {
    await db.$transaction(async (tx) => {
      const { count } = await tx.bill.updateMany({
        where: { id, userId, paid: !paid },
        data: { paid },
      });

      if (count === 0) {
        return;
      }

      const bill = await tx.bill.findUniqueOrThrow({
        where: { id },
        select: { name: true, amount: true, cardId: true, card: { select: { name: true } } },
      });
      const amount = bill.amount.toNumber();
      const entry: TransactionEntry = {
        kind: "billPaid",
        label: bill.name,
        detail: bill.card?.name ?? "Bank",
        amount,
      };

      await moveMoney(tx, userId, bill.cardId, paid ? amount : -amount);
      await (paid ? record(tx, userId, entry) : unrecord(tx, userId, entry, true));
    });
  }

  async removeBill(userId: string, id: string) {
    await db.$transaction(async (tx) => {
      const bill = await tx.bill.findFirst({
        where: { id, userId },
        select: { name: true, amount: true },
      });

      if (!bill) {
        return;
      }

      await tx.bill.delete({ where: { id } });
      await tx.transaction.create({
        data: toTransactionCreateData(userId, {
          kind: "billRemoved",
          label: bill.name,
          amount: bill.amount.toNumber(),
        }),
      });
    });
  }

  async listTransactions(userId: string) {
    const rows = await db.transaction.findMany({
      where: { userId },
      orderBy: { occurredAt: "desc" },
    });

    return rows.map(toDomainTransaction);
  }

  async removeTransaction(userId: string, id: string) {
    await db.transaction.deleteMany({ where: { id, userId } });
  }

  async clearTransactions(userId: string) {
    await db.transaction.deleteMany({ where: { userId } });
  }
}

/** Singleton instance, stateless aside from the shared `db` client, so one instance suffices. */
export const budgetRepository: BudgetRepository = new PrismaBudgetRepository();
