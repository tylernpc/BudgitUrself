import { describe, expect, it } from "vitest";
import { isMonthNow, monthKey, monthName } from "./month";

describe("months", () => {
  it("keys sort chronologically and name back", () => {
    expect(monthKey(new Date(2026, 11, 31))).toBe("2026-12");
    expect(monthKey(new Date(2027, 0, 1)) > "2026-12").toBe(true);
    expect(monthName("2027-01")).toBe("January");
  });

  it("accepts the month in any time zone and no other", () => {
    const newYear = new Date(2027, 0, 1, 3);
    expect(isMonthNow("2026-12", newYear)).toBe(true);
    expect(isMonthNow("2027-01", newYear)).toBe(true);
    expect(isMonthNow("2027-02", newYear)).toBe(false);
    expect(isMonthNow("2026-12", new Date(2027, 0, 15))).toBe(false);
  });
});
