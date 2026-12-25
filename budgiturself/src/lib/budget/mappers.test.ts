import { describe, expect, it } from "vitest";
import { Prisma } from "@prisma/client";
import {
  toBillCreateData,
  toBillUpdateData,
  toDomainTransaction,
  toTransactionCreateData,
} from "@/lib/budget/mappers";
import { TRANSACTION_KINDS } from "@/lib/budget/types";

/**
 * `Bill_type_fields_check` rejects any row that carries columns from both
 * branches, so changing a bill's type has to null the branch it left behind.
 */
describe("bill column mapping", () => {
  it("writes the digital branch and clears the personal one", () => {
    const data = toBillUpdateData({
      id: "bill-1",
      type: "digital",
      name: "Apple One",
      amount: 25.95,
      chargeDate: 12,
      cardId: "card-amex",
      category: "Entertainment",
    });

    expect(data).toEqual({
      type: "DIGITAL",
      name: "Apple One",
      amount: 25.95,
      chargeDate: 12,
      cardId: "card-amex",
      category: "Entertainment",
      owedTo: null,
    });
  });

  it("writes the personal branch and clears the digital one", () => {
    const data = toBillUpdateData({
      id: "bill-2",
      type: "personal",
      name: "YMCA",
      amount: 20,
      chargeDate: 1,
      owedTo: "Dad",
    });

    expect(data).toEqual({
      type: "PERSONAL",
      name: "YMCA",
      amount: 20,
      chargeDate: 1,
      owedTo: "Dad",
      cardId: null,
      category: null,
    });
  });

  it("writes the recurring branch and clears both digital and personal columns", () => {
    const data = toBillUpdateData({
      id: "bill-5",
      type: "recurring",
      name: "Rent",
      amount: 1200,
      chargeDate: 1,
    });

    expect(data).toEqual({
      type: "RECURRING",
      name: "Rent",
      amount: 1200,
      chargeDate: 1,
      cardId: null,
      category: null,
      owedTo: null,
    });
  });

  it("never writes the row id as a column", () => {
    const data = toBillUpdateData({
      id: "bill-3",
      type: "personal",
      name: "Phone",
      amount: 35,
      chargeDate: 8,
      owedTo: "Mom",
    });

    expect(data).not.toHaveProperty("id");
  });

  it("creates and updates through the same column mapping", () => {
    const bill = {
      type: "digital",
      name: "Spotify",
      amount: 11.99,
      chargeDate: 3,
      cardId: "card-amex",
      category: "Entertainment",
    } as const;

    const { userId, ...created } = toBillCreateData("user-1", bill);
    expect(userId).toBe("user-1");
    expect(created).toEqual(toBillUpdateData({ ...bill, id: "bill-4" }));
  });
});

describe("transaction mapping", () => {
  it("writes the Postgres enum name, and no id or timestamp", () => {
    const data = toTransactionCreateData("user-1", {
      kind: "cardCharge",
      label: "Amex",
      amount: 42.18,
    });

    // `id` and `occurredAt` are the database's to assign — a mapper that sent
    // its own would let two entries claim the same instant from skewed clocks.
    expect(data).toEqual({
      userId: "user-1",
      kind: "CARD_CHARGE",
      label: "Amex",
      detail: null,
      amount: 42.18,
    });
  });

  it("round-trips every kind through the enum", () => {
    for (const kind of TRANSACTION_KINDS) {
      const { kind: rowKind } = toTransactionCreateData("user-1", {
        kind,
        label: "x",
        amount: 1,
      });

      const row = {
        id: "t-1",
        userId: "user-1",
        kind: rowKind,
        label: "x",
        detail: null,
        amount: new Prisma.Decimal(1),
        occurredAt: new Date("2026-11-02T15:00:00Z"),
      };

      expect(toDomainTransaction(row).kind).toBe(kind);
    }
  });
});
