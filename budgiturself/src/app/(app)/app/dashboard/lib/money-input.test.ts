import { describe, expect, it } from "vitest";
import { amountText, cleanAmount, showAmount } from "./money-input";

describe("money input", () => {
  it("drops anything that is not part of an amount", () => {
    expect(cleanAmount("$1,234.567")).toBe("1234.56");
    expect(cleanAmount("12.3.4")).toBe("12.34");
    expect(cleanAmount("007")).toBe("7");
    expect(cleanAmount("-$50")).toBe("-50");
    expect(cleanAmount("$-50")).toBe("-50");
    expect(cleanAmount("123456789")).toBe("1234567");
    expect(cleanAmount("abc")).toBe("");
  });

  it("shows what was typed, mid-entry included", () => {
    expect(showAmount("")).toBe("");
    expect(showAmount("1234567")).toBe("$1,234,567");
    expect(showAmount("12.")).toBe("$12.");
    expect(showAmount("12.5")).toBe("$12.5");
    expect(showAmount("-1200")).toBe("-$1,200");
  });

  it("starts from a stored amount", () => {
    expect(amountText(1450)).toBe("1450");
    expect(amountText(11.9)).toBe("11.90");
  });
});
