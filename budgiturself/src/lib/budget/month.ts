/** A calendar month as `YYYY-MM`, in local time. Sorts chronologically as text. */
export function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

/** "January" for `2027-01`. */
export function monthName(month: string): string {
  const [year = 0, index = 1] = month.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", { month: "long" }).format(new Date(year, index - 1, 1));
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The browser says which month it is, because the server does not know the
 * user's time zone. A day either side of now covers every zone and nothing else.
 */
export function isMonthNow(month: string, now = new Date()): boolean {
  return [-DAY_MS, 0, DAY_MS].some(
    (offset) => monthKey(new Date(now.getTime() + offset)) === month,
  );
}
