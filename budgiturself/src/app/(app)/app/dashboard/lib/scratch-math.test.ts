import { describe, expect, it } from "vitest";
import type { Transaction } from "@/lib/budget/types";
import {
  dropLine,
  EMPTY_SCRATCH,
  formatSigned,
  isPickable,
  parseScratch,
  putLine,
  scratchTotal,
  transactionLine,
} from "./scratch-math";

const entry = (id: string, kind: Transaction["kind"], amount: number): Transaction => ({
  id,
  kind,
  amount,
  label: id,
  detail: null,
  occurredAt: new Date(),
});

describe("scratch math", () => {
  it("takes picked purchases off the start and adds income and typed numbers", () => {
    const purchases = [86.2, 42.5, 36, 54.99, 11.99].map((amount, index) =>
      transactionLine(entry(`p${index}`, "expenseSpend", amount)),
    );
    expect(scratchTotal(1000, purchases)).toBe(768.32);
    expect(scratchTotal(1000, [...purchases, { id: "n", label: "Dad", amount: 60 }])).toBe(828.32);
    expect(transactionLine(entry("i", "incomeReceived", 10)).amount).toBe(10);
  });

  it("does not drift over many cents", () => {
    const lines = Array.from({ length: 30 }, (_, id) => ({
      id: `${id}`,
      label: "",
      amount: -0.1,
    }));
    expect(scratchTotal(3, lines)).toBe(0);
  });

  it("replaces a line with the same id and drops one", () => {
    const one = putLine(EMPTY_SCRATCH, { id: "a", label: "A", amount: -1 });
    const changed = putLine(one, { id: "a", label: "A", amount: 5 });
    expect(changed.lines).toEqual([{ id: "a", label: "A", amount: 5 }]);
    expect(dropLine(changed, "a")).toEqual(EMPTY_SCRATCH);
  });

  it("survives saving, and starts over on anything it did not write", () => {
    const math = putLine(
      { start: { from: "other", amount: 20 }, lines: [] },
      { id: "a", label: "A", amount: -1 },
    );
    expect(parseScratch(JSON.stringify(math))).toEqual(math);
    for (const bad of [null, "", "{", "[]", '{"start":{"from":"moon"},"lines":[]}']) {
      expect(parseScratch(bad)).toEqual(EMPTY_SCRATCH);
    }
  });

  it("only offers entries that are money in or out", () => {
    expect(isPickable(entry("a", "bankAdjust", 1))).toBe(false);
    expect(isPickable(entry("a", "billAdded", 1))).toBe(true);
  });

  it("signs figures", () => {
    expect([formatSigned(-128.7), formatSigned(60), formatSigned(0)]).toEqual([
      "−$128.70",
      "+$60.00",
      "$0.00",
    ]);
  });
});
