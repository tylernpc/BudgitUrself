import type { Metadata } from "next";
import { requireOnboardedUser } from "@/lib/auth/dal";
import { budgetRepository } from "@/lib/budget/prisma-budget-repository";
import { BudgetWorkspace } from "./components/budget-workspace";
import { DesktopHeader } from "./components/desktop-header";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requireOnboardedUser();
  const [budget, transactions] = await Promise.all([
    budgetRepository.getBudget(user.id),
    budgetRepository.listTransactions(user.id),
  ]);
  const { firstName, lastName, email, avatarUrl } = user;
  const profile = { firstName, lastName, email, avatarUrl };

  return (
    <BudgetWorkspace
      userId={user.id}
      budget={budget}
      transactions={transactions}
      profile={profile}
      desktopHeader={<DesktopHeader profile={profile} />}
    />
  );
}
