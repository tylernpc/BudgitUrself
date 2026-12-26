import { z } from "zod";
import {
  EXPENSE_COLOR_KEYS,
  EXPENSE_ICON_KEYS,
  type Bill,
  type CreditCard,
  type DistributiveOmit,
  type MonthlyExpense,
} from "@/lib/budget/types";

export const BILL_CATEGORIES = [
  "Entertainment",
  "Software",
  "Health",
  "Shopping",
  "Food & Dining",
  "Transportation",
  "Utilities",
  "Education",
  "Other",
] as const;

const name = z.string().trim().min(1, "Required").max(80);
const amount = z.coerce.number().positive("Enter an amount above zero").max(9_999_999);
const chargeDate = z.coerce.number().int().min(1, "Day must be 1-31").max(31, "Day must be 1-31");

const spent = z.coerce.number().min(0).max(9_999_999);

export const monthlyExpenseSchema = z.object({
  name,
  amount,
  spent,
  trackSpending: z.boolean(),
  icon: z.enum(EXPENSE_ICON_KEYS),
  color: z.enum(EXPENSE_COLOR_KEYS),
});

export const monthlyExpenseUpdateSchema = monthlyExpenseSchema.extend({
  id: z.string().min(1),
});

/** One purchase: the budget it counts against, if any, and the card it went on, or the bank. */
export const spendingSchema = z.object({
  amount,
  expenseId: z.string().min(1).nullable(),
  cardId: z.string().min(1).nullable(),
});

export const billPaidSchema = z.object({ id: z.string().min(1), paid: z.boolean() });

export const incomeReceivedSchema = z.object({ received: z.boolean() });

export const monthSchema = z.object({
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Not a month"),
});

export const monthlyIncomeSchema = z.object({
  monthlyIncome: z.coerce.number().min(0).max(9_999_999),
});

export const bankBalanceSchema = z.object({
  // Negative when overdrawn, which marking a bill paid can cause.
  bankBalance: z.coerce.number().min(-9_999_999).max(9_999_999),
});

export const creditCardSchema = z.object({
  name,
  balance: z.coerce.number().min(0).max(9_999_999),
  limit: z.coerce.number().positive("Enter a limit above zero").max(9_999_999),
});

export const creditCardUpdateSchema = z.object({
  id: z.string().min(1),
  name,
  balance: z.coerce.number().min(0).max(9_999_999),
  limit: z.coerce.number().positive("Enter a limit above zero").max(9_999_999),
});

export const creditCardPaymentSchema = z.object({
  id: z.string().min(1),
  amount,
});

const digitalBill = z.object({
  type: z.literal("digital"),
  name,
  amount,
  chargeDate,
  cardId: z.string().min(1, "Choose a card"),
  category: z.enum(BILL_CATEGORIES),
});

const personalBill = z.object({
  type: z.literal("personal"),
  name,
  amount,
  chargeDate,
  owedTo: name,
});

const recurringBill = z.object({
  type: z.literal("recurring"),
  name,
  amount,
  chargeDate,
});

const billId = z.string().min(1);

export const billSchema = z.discriminatedUnion("type", [digitalBill, personalBill, recurringBill]);

/** The same union, addressed to an existing row. Editing may switch the type. */
export const billUpdateSchema = z.discriminatedUnion("type", [
  digitalBill.extend({ id: billId }),
  personalBill.extend({ id: billId }),
  recurringBill.extend({ id: billId }),
]);

export type MonthlyExpenseInput = Omit<MonthlyExpense, "id">;
export type MonthlyExpenseUpdateInput = MonthlyExpense;
export type SpendingInput = z.infer<typeof spendingSchema>;
export type BillInput = DistributiveOmit<Bill, "id" | "paid">;
export type BillUpdateInput = DistributiveOmit<Bill, "paid">;
export type CreditCardInput = Omit<CreditCard, "id">;
export type CreditCardUpdateInput = Pick<CreditCard, "id" | "name" | "balance" | "limit">;
export type CreditCardPaymentInput = { id: string; amount: number };
