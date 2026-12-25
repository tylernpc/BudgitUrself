"use server";

import { revalidatePath } from "next/cache";
import { requireCurrentUser } from "@/lib/auth/dal";
import { avatarSchema, nameSchema } from "@/lib/profile/schemas";
import { db } from "@/lib/db";
import { isMonthNow } from "@/lib/budget/month";
import { budgetRepository } from "@/lib/budget/prisma-budget-repository";
import {
  bankBalanceSchema,
  billPaidSchema,
  billSchema,
  billUpdateSchema,
  creditCardPaymentSchema,
  creditCardSchema,
  creditCardUpdateSchema,
  incomeReceivedSchema,
  monthlyExpenseSchema,
  monthlyExpenseUpdateSchema,
  monthlyIncomeSchema,
  monthSchema,
  spendingSchema,
} from "@/lib/budget/schemas";

export interface ActionResult {
  error?: string;
}

const DASHBOARD_PATH = "/app/dashboard";

/**
 * Server Actions never trust a client-side `safeParse` alone. The action is
 * a public endpoint reachable by anything that can call it with the right
 * shape, not just the dialog that happens to render it, so every action
 * re-validates with the same Zod schema the dialog already used, then
 * resolves the current user via the DAL (establishing ownership) before it
 * ever reaches the repository.
 */

export async function updateNameAction(input: unknown): Promise<ActionResult> {
  const parsed = nameSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Enter a valid name" };
  }

  const user = await requireCurrentUser();
  await db.user.update({
    where: { id: user.id },
    data: { firstName: parsed.data.firstName, lastName: parsed.data.lastName },
  });
  revalidatePath(DASHBOARD_PATH);
  return {};
}

/** Takes FormData rather than a plain object because the payload is a File. */
export async function updateAvatarAction(formData: FormData): Promise<ActionResult> {
  const parsed = avatarSchema.safeParse(formData.get("avatar"));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Choose a valid image" };
  }

  const user = await requireCurrentUser();
  await db.user.update({
    where: { id: user.id },
    data: {
      avatar: new Uint8Array(await parsed.data.arrayBuffer()),
      avatarType: parsed.data.type,
    },
  });
  revalidatePath(DASHBOARD_PATH);
  return {};
}

export async function removeAvatarAction(): Promise<ActionResult> {
  const user = await requireCurrentUser();
  await db.user.update({
    where: { id: user.id },
    data: { avatar: null, avatarType: null },
  });
  revalidatePath(DASHBOARD_PATH);
  return {};
}

export async function setBankBalanceAction(input: unknown): Promise<ActionResult> {
  const parsed = bankBalanceSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Enter a valid amount" };
  }

  const user = await requireCurrentUser();
  await budgetRepository.setBankBalance(user.id, parsed.data.bankBalance);
  revalidatePath(DASHBOARD_PATH);
  return {};
}

export async function setMonthlyIncomeAction(input: unknown): Promise<ActionResult> {
  const parsed = monthlyIncomeSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Enter a valid amount" };
  }

  const user = await requireCurrentUser();
  await budgetRepository.setMonthlyIncome(user.id, parsed.data.monthlyIncome);
  revalidatePath(DASHBOARD_PATH);
  return {};
}

export async function addCreditCardAction(input: unknown): Promise<ActionResult> {
  const parsed = creditCardSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the values above" };
  }

  const user = await requireCurrentUser();
  await budgetRepository.addCreditCard(user.id, parsed.data);
  revalidatePath(DASHBOARD_PATH);
  return {};
}

export async function updateCreditCardAction(input: unknown): Promise<ActionResult> {
  const parsed = creditCardUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the values above" };
  }

  const user = await requireCurrentUser();
  await budgetRepository.updateCreditCard(user.id, parsed.data);
  revalidatePath(DASHBOARD_PATH);
  return {};
}

export async function removeCreditCardAction(id: string): Promise<ActionResult> {
  const user = await requireCurrentUser();
  await budgetRepository.removeCreditCard(user.id, id);
  revalidatePath(DASHBOARD_PATH);
  return {};
}

export async function addMonthlyExpenseAction(input: unknown): Promise<ActionResult> {
  const parsed = monthlyExpenseSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the values above" };
  }

  const user = await requireCurrentUser();
  await budgetRepository.addMonthlyExpense(user.id, parsed.data);
  revalidatePath(DASHBOARD_PATH);
  return {};
}

export async function updateMonthlyExpenseAction(input: unknown): Promise<ActionResult> {
  const parsed = monthlyExpenseUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the values above" };
  }

  const user = await requireCurrentUser();
  await budgetRepository.updateMonthlyExpense(user.id, parsed.data);
  revalidatePath(DASHBOARD_PATH);
  return {};
}

export async function removeMonthlyExpenseAction(id: string): Promise<ActionResult> {
  const user = await requireCurrentUser();
  await budgetRepository.removeMonthlyExpense(user.id, id);
  revalidatePath(DASHBOARD_PATH);
  return {};
}

export async function addBillAction(input: unknown): Promise<ActionResult> {
  const parsed = billSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the values above" };
  }

  const user = await requireCurrentUser();
  await budgetRepository.addBill(user.id, parsed.data);
  revalidatePath(DASHBOARD_PATH);
  return {};
}

export async function updateBillAction(input: unknown): Promise<ActionResult> {
  const parsed = billUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the values above" };
  }

  const user = await requireCurrentUser();
  await budgetRepository.updateBill(user.id, parsed.data);
  revalidatePath(DASHBOARD_PATH);
  return {};
}

export async function removeBillAction(id: string): Promise<ActionResult> {
  const user = await requireCurrentUser();
  await budgetRepository.removeBill(user.id, id);
  revalidatePath(DASHBOARD_PATH);
  return {};
}

export async function setIncomeReceivedAction(input: unknown): Promise<ActionResult> {
  const parsed = incomeReceivedSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error?.issues[0]?.message ?? "Something went wrong" };
  }

  const user = await requireCurrentUser();
  await budgetRepository.setIncomeReceived(user.id, parsed.data.received);
  revalidatePath(DASHBOARD_PATH);
  return {};
}

export async function payCreditCardAction(input: unknown): Promise<ActionResult> {
  const parsed = creditCardPaymentSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error?.issues[0]?.message ?? "Enter a valid amount" };
  }

  const user = await requireCurrentUser();
  await budgetRepository.payCreditCard(user.id, parsed.data);
  revalidatePath(DASHBOARD_PATH);
  return {};
}

export async function logSpendingAction(input: unknown): Promise<ActionResult> {
  const parsed = spendingSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error?.issues[0]?.message ?? "Enter a valid amount" };
  }

  const user = await requireCurrentUser();
  await budgetRepository.logSpending(user.id, parsed.data);
  revalidatePath(DASHBOARD_PATH);
  return {};
}

export async function undoSpendingAction(input: unknown): Promise<ActionResult> {
  const parsed = spendingSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error?.issues[0]?.message ?? "Enter a valid amount" };
  }

  const user = await requireCurrentUser();
  await budgetRepository.undoSpending(user.id, parsed.data);
  revalidatePath(DASHBOARD_PATH);
  return {};
}

export async function setBillPaidAction(input: unknown): Promise<ActionResult> {
  const parsed = billPaidSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error?.issues[0]?.message ?? "Something went wrong" };
  }

  const user = await requireCurrentUser();
  await budgetRepository.setBillPaid(user.id, parsed.data.id, parsed.data.paid);
  revalidatePath(DASHBOARD_PATH);
  return {};
}

export async function startMonthAction(input: unknown): Promise<ActionResult> {
  const parsed = monthSchema.safeParse(input);
  if (!parsed.success || !isMonthNow(parsed.data.month)) {
    return { error: parsed.error?.issues[0]?.message ?? "Check the date on this device" };
  }

  const user = await requireCurrentUser();
  await budgetRepository.startMonth(user.id, parsed.data.month);
  revalidatePath(DASHBOARD_PATH);
  return {};
}

/**
 * The journal has no "add" action — entries are written by the mutations
 * above, inside their own database transaction. These two exist only so the
 * log can be pruned: the table is append-only and the one here that grows
 * without bound. Deleting an entry removes the record of a change; the
 * balance it describes is untouched.
 */
export async function removeTransactionAction(id: string): Promise<ActionResult> {
  const user = await requireCurrentUser();
  await budgetRepository.removeTransaction(user.id, id);
  revalidatePath(DASHBOARD_PATH);
  return {};
}

export async function clearTransactionsAction(): Promise<ActionResult> {
  const user = await requireCurrentUser();
  await budgetRepository.clearTransactions(user.id);
  revalidatePath(DASHBOARD_PATH);
  return {};
}
