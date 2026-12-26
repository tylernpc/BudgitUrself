import { describe, expect, it } from "vitest";
import { budgetReducer } from "./budget-reducer";
import { summarizeBudget } from "@/lib/budget/calculations";
import type { Budget } from "@/lib/budget/types";

const budget: Budget = {
  bankBalance: 1000,
  monthlyIncome: 4000,
  incomeReceived: false,
  month: "2026-12",
  creditCards: [{ id: "a", name: "A", balance: 200, limit: 1000 }],
  monthlyExpenses: [
    {
      id: "m1",
      name: "Rent",
      amount: 1200,
      spent: 0,
      trackSpending: true,
      icon: "home",
      color: "violet",
    },
  ],
  bills: [
    {
      id: "b1",
      name: "Gym",
      amount: 20,
      chargeDate: 5,
      paid: false,
      type: "personal",
      owedTo: "Dad",
    },
    {
      id: "b2",
      name: "Spotify",
      amount: 12,
      chargeDate: 9,
      paid: false,
      type: "digital",
      cardId: "a",
      category: "Entertainment",
    },
  ],
};

describe("budgetReducer", () => {
  it("sets bank balance and monthly income", () => {
    expect(budgetReducer(budget, { type: "setBankBalance", bankBalance: 500 }).bankBalance).toBe(
      500,
    );
    expect(
      budgetReducer(budget, { type: "setMonthlyIncome", monthlyIncome: 5000 }).monthlyIncome,
    ).toBe(5000);
  });

  it("adds, updates and removes a credit card", () => {
    const added = budgetReducer(budget, {
      type: "addCreditCard",
      id: "new",
      input: { name: "B", balance: 0, limit: 500 },
    });
    expect(added.creditCards.map((c) => c.id)).toEqual(["a", "new"]);

    const updated = budgetReducer(budget, {
      type: "updateCreditCard",
      input: { id: "a", name: "A", balance: 999, limit: 1000 },
    });
    expect(updated.creditCards[0]?.balance).toBe(999);

    const removed = budgetReducer(budget, { type: "removeCreditCard", id: "a" });
    expect(removed.creditCards).toEqual([]);
    expect(removed.bills.map((bill) => bill.id)).toEqual(["b1"]);
  });

  it("adds, updates and removes a monthly expense", () => {
    const added = budgetReducer(budget, {
      type: "addMonthlyExpense",
      id: "new",
      input: {
        name: "Groceries",
        amount: 300,
        spent: 0,
        trackSpending: true,
        icon: "shopping-bag",
        color: "emerald",
      },
    });
    expect(added.monthlyExpenses.map((e) => e.id)).toEqual(["m1", "new"]);

    const updated = budgetReducer(budget, {
      type: "updateMonthlyExpense",
      input: {
        id: "m1",
        name: "Rent",
        amount: 1250,
        spent: 0,
        trackSpending: true,
        icon: "home",
        color: "violet",
      },
    });
    expect(updated.monthlyExpenses[0]?.amount).toBe(1250);

    const removed = budgetReducer(budget, { type: "removeMonthlyExpense", id: "m1" });
    expect(removed.monthlyExpenses).toEqual([]);
  });

  it("adds, updates and removes a bill", () => {
    const added = budgetReducer(budget, {
      type: "addBill",
      id: "new",
      input: {
        name: "Netflix",
        amount: 15,
        chargeDate: 10,
        type: "digital",
        cardId: "a",
        category: "Entertainment",
      },
    });
    expect(added.bills.map((b) => b.id)).toEqual(["b1", "b2", "new"]);

    const updated = budgetReducer(budget, {
      type: "updateBill",
      input: { id: "b1", name: "Gym", amount: 25, chargeDate: 5, type: "personal", owedTo: "Dad" },
    });
    expect(updated.bills[0]?.amount).toBe(25);

    const removed = budgetReducer(budget, { type: "removeBill", id: "b1" });
    expect(removed.bills.map((bill) => bill.id)).toEqual(["b2"]);
  });

  describe("Horizon stays put when something planned happens", () => {
    const horizon = (value: Budget) => summarizeBudget(value).horizonView;
    const start = horizon(budget);

    it("paying a bill from the bank or on a card", () => {
      const gym = budgetReducer(budget, { type: "setBillPaid", id: "b1", paid: true });
      expect(gym.bankBalance).toBe(980);
      expect(horizon(gym)).toBe(start);

      const spotify = budgetReducer(budget, { type: "setBillPaid", id: "b2", paid: true });
      expect(spotify.bankBalance).toBe(1000);
      expect(spotify.creditCards[0]?.balance).toBe(212);
      expect(horizon(spotify)).toBe(start);

      expect(budgetReducer(gym, { type: "setBillPaid", id: "b1", paid: false })).toEqual(budget);
      expect(budgetReducer(gym, { type: "setBillPaid", id: "b1", paid: true })).toBe(gym);
    });

    it("moving a paid bill to a card", () => {
      const paid = budgetReducer(budget, { type: "setBillPaid", id: "b1", paid: true });
      const moved = budgetReducer(paid, {
        type: "updateBill",
        input: {
          id: "b1",
          name: "Gym",
          amount: 20,
          chargeDate: 5,
          type: "digital",
          cardId: "a",
          category: "Health",
        },
      });
      expect(moved.bankBalance).toBe(1000);
      expect(moved.creditCards[0]?.balance).toBe(220);
      expect(moved.bills[0]?.paid).toBe(true);
      expect(horizon(moved)).toBe(start);
    });

    it("receiving income", () => {
      const received = budgetReducer(budget, { type: "setIncomeReceived", received: true });
      expect(received.bankBalance).toBe(5000);
      expect(horizon(received)).toBe(start);

      const raised = budgetReducer(received, { type: "setMonthlyIncome", monthlyIncome: 4100 });
      expect(raised.bankBalance).toBe(5100);
      expect(horizon(raised)).toBe(start + 100);
    });

    it("paying a card", () => {
      const paid = budgetReducer(budget, {
        type: "payCreditCard",
        input: { id: "a", amount: 150 },
      });
      expect(paid.bankBalance).toBe(850);
      expect(paid.creditCards[0]?.balance).toBe(50);
      expect(horizon(paid)).toBe(start);
    });

    it("spending inside a budget, on a card", () => {
      const input = { amount: 80, expenseId: "m1", cardId: "a" };
      const spent = budgetReducer(budget, { type: "logSpending", input });
      expect(spent.monthlyExpenses[0]?.spent).toBe(80);
      expect(spent.creditCards[0]?.balance).toBe(280);
      expect(spent.bankBalance).toBe(1000);
      expect(horizon(spent)).toBe(start);
      expect(budgetReducer(spent, { type: "undoSpending", input })).toEqual(budget);
    });
  });

  it("drops Horizon by whatever was not planned", () => {
    const horizon = (value: Budget) => summarizeBudget(value).horizonView;
    const spend = (amount: number, expenseId: string | null) =>
      budgetReducer(budget, {
        type: "logSpending",
        input: { amount, expenseId, cardId: null },
      });

    expect(horizon(spend(50, null))).toBe(horizon(budget) - 50);
    expect(horizon(spend(1230, "m1"))).toBe(horizon(budget) - 30);
  });

  it("starts a month with nothing paid, spent or received, and balances carried over", () => {
    let used = budgetReducer(budget, { type: "setBillPaid", id: "b1", paid: true });
    used = budgetReducer(used, { type: "setIncomeReceived", received: true });
    used = budgetReducer(used, {
      type: "logSpending",
      input: { amount: 80, expenseId: "m1", cardId: "a" },
    });

    const next = budgetReducer(used, { type: "startMonth", month: "2027-01" });
    expect(next.month).toBe("2027-01");
    expect(next.incomeReceived).toBe(false);
    expect(next.bills.some((bill) => bill.paid)).toBe(false);
    expect(next.monthlyExpenses[0]?.spent).toBe(0);
    expect(next.bankBalance).toBe(4980);
    expect(next.creditCards[0]?.balance).toBe(280);
  });

  it("leaves the rest of the budget untouched", () => {
    const result = budgetReducer(budget, { type: "setBankBalance", bankBalance: 1 });
    expect(result.creditCards).toBe(budget.creditCards);
    expect(result.monthlyExpenses).toBe(budget.monthlyExpenses);
    expect(result.bills).toBe(budget.bills);
  });
});
