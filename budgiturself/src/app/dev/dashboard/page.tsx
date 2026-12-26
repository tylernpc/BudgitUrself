import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { Budget, Transaction } from "@/lib/budget/types";
import { monthKey } from "@/lib/budget/month";
import { DesktopHeader } from "@/app/(app)/app/dashboard/components/desktop-header";
import { PreviewDashboard } from "./components/preview-dashboard";

export const metadata: Metadata = { title: "Dashboard preview" };

const USER = {
  firstName: "Sam",
  lastName: "Lee",
  email: "sam@example.com",
  avatarUrl: null,
};

const BUDGET: Omit<Budget, "month"> = {
  bankBalance: 4820.55,
  monthlyIncome: 5400,
  incomeReceived: false,
  creditCards: [
    { id: "card-sapphire", name: "Chase Sapphire", balance: 340, limit: 5000 },
    { id: "card-gold", name: "Amex Gold", balance: 1485.25, limit: 2000 },
  ],
  monthlyExpenses: [
    {
      id: "expense-groceries",
      name: "Groceries",
      amount: 400,
      spent: 220,
      trackSpending: true,
      icon: "shopping-cart",
      color: "emerald",
    },
    {
      id: "expense-eating-out",
      name: "Eating out",
      amount: 150,
      spent: 130,
      trackSpending: true,
      icon: "utensils",
      color: "amber",
    },
    {
      id: "expense-robinhood",
      name: "Robinhood",
      amount: 500,
      spent: 0,
      trackSpending: false,
      icon: "home",
      color: "violet",
    },
    {
      id: "expense-gas",
      name: "Gas",
      amount: 120,
      spent: 36,
      trackSpending: true,
      icon: "fuel",
      color: "sky",
    },
  ],
  bills: [
    { id: "bill-rent", type: "recurring", name: "Rent", amount: 1450, chargeDate: 1, paid: false },
    {
      id: "bill-insurance",
      type: "recurring",
      name: "Car insurance",
      amount: 132,
      chargeDate: 8,
      paid: false,
    },
    {
      id: "bill-spotify",
      type: "digital",
      name: "Spotify",
      amount: 11.99,
      chargeDate: 5,
      paid: false,
      cardId: "card-sapphire",
      category: "Entertainment",
    },
    {
      id: "bill-adobe",
      type: "digital",
      name: "Adobe CC",
      amount: 54.99,
      chargeDate: 12,
      paid: false,
      cardId: "card-gold",
      category: "Software",
    },
    {
      id: "bill-ymca",
      type: "personal",
      name: "YMCA",
      amount: 20,
      chargeDate: 15,
      paid: false,
      owedTo: "Dad",
    },
  ],
};

const EMPTY: Omit<Budget, "month"> = {
  bankBalance: 0,
  monthlyIncome: 0,
  incomeReceived: false,
  creditCards: [],
  monthlyExpenses: [],
  bills: [],
};

const TRANSACTIONS: (Omit<Transaction, "occurredAt"> & { daysAgo: number })[] = [
  {
    id: "tx-1",
    kind: "expenseSpend",
    label: "Eating out",
    detail: "Amex Gold",
    amount: 42.5,
    daysAgo: 0,
  },
  {
    id: "tx-2",
    kind: "expenseSpend",
    label: "Groceries",
    detail: "Bank",
    amount: 86.2,
    daysAgo: 1,
  },
  { id: "tx-3", kind: "billAdded", label: "Adobe CC", detail: null, amount: 54.99, daysAgo: 3 },
  {
    id: "tx-4",
    kind: "bankAdjust",
    label: "Bank balance",
    detail: null,
    amount: 4820.55,
    daysAgo: 5,
  },
];

/**
 * Local preview of the dashboard as a signed-in user with dummy data, so it can
 * be worked on without Auth0 or a database. Edits live in memory and reset on
 * reload. `?state=empty` is a new account and `?state=new-month` is the first
 * visit after a month has ended. Not found in production.
 */
export default async function DevDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string }>;
}) {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const { state } = await searchParams;
  const now = new Date();
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const budget = {
    ...(state === "empty" ? EMPTY : BUDGET),
    month: monthKey(state === "new-month" ? lastMonth : now),
  };
  const transactions = TRANSACTIONS.map(({ daysAgo, ...transaction }) => {
    const occurredAt = new Date(now);
    occurredAt.setDate(now.getDate() - daysAgo);
    return { ...transaction, occurredAt };
  });

  return (
    <PreviewDashboard
      key={state}
      initialBudget={budget}
      initialTransactions={state === "empty" ? [] : transactions}
      profile={USER}
      desktopHeader={<DesktopHeader profile={USER} />}
    />
  );
}
