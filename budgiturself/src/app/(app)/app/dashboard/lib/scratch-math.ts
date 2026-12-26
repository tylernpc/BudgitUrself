import { z } from "zod";
import type { Transaction, TransactionKind } from "@/lib/budget/types";
import { formatCurrency } from "@/lib/format";

/** One figure in the sum. `amount` is signed: negative takes away. */
const lineSchema = z.object({
  /** The transaction's id when it was picked from Activity. */
  id: z.string(),
  label: z.string(),
  amount: z.number(),
});

const startSchema = z.discriminatedUnion("from", [
  z.object({ from: z.enum(["paycheck", "bank", "horizon"]) }),
  z.object({ from: z.literal("other"), amount: z.number() }),
]);

const scratchSchema = z.object({ start: startSchema, lines: z.array(lineSchema) });

export type ScratchLine = z.infer<typeof lineSchema>;
export type ScratchStart = z.infer<typeof startSchema>;
export type ScratchMath = z.infer<typeof scratchSchema>;

export const EMPTY_SCRATCH: ScratchMath = { start: { from: "paycheck" }, lines: [] };

/** Reads what was saved, starting over if it is missing or not something this version wrote. */
export function parseScratch(saved: string | null): ScratchMath {
  if (!saved) {
    return EMPTY_SCRATCH;
  }
  try {
    return scratchSchema.parse(JSON.parse(saved));
  } catch {
    return EMPTY_SCRATCH;
  }
}

export function isEmptyScratch({ start, lines }: ScratchMath): boolean {
  return lines.length === 0 && start.from === "paycheck";
}

/** Entries that restate a figure or drop a bill, rather than being money in or out. */
const NOT_PICKABLE: TransactionKind[] = ["bankAdjust", "incomeAdjust", "billRemoved"];

export function isPickable({ kind }: Transaction): boolean {
  return !NOT_PICKABLE.includes(kind);
}

export function transactionLine({ id, label, kind, amount }: Transaction): ScratchLine {
  return { id, label, amount: kind === "incomeReceived" ? amount : -amount };
}

/** Adds a line, or replaces the one with its id. */
export function putLine(math: ScratchMath, line: ScratchLine): ScratchMath {
  const exists = math.lines.some(({ id }) => id === line.id);
  return {
    ...math,
    lines: exists
      ? math.lines.map((other) => (other.id === line.id ? line : other))
      : [...math.lines, line],
  };
}

export function dropLine(math: ScratchMath, id: string): ScratchMath {
  return { ...math, lines: math.lines.filter((line) => line.id !== id) };
}

/** Summed in cents, so a long list cannot drift by a fraction of one. */
export function sumLines(lines: readonly ScratchLine[]): number {
  return lines.reduce((cents, { amount }) => cents + Math.round(amount * 100), 0) / 100;
}

export function scratchTotal(start: number, lines: readonly ScratchLine[]): number {
  return Math.round((start + sumLines(lines)) * 100) / 100;
}

export function formatSigned(amount: number): string {
  const sign = amount < 0 ? "−" : amount > 0 ? "+" : "";
  return `${sign}${formatCurrency(Math.abs(amount))}`;
}
