const MAX_WHOLE_DIGITS = 7;

/** Keeps only what can be part of an amount: one leading minus, digits, one point, two decimals. */
export function cleanAmount(text: string): string {
  const negative = text.trimStart().replace("$", "").startsWith("-");
  const [whole = "", ...rest] = text.replace(/[^\d.]/g, "").split(".");
  const digits = whole.replace(/^0+(?=\d)/, "").slice(0, MAX_WHOLE_DIGITS);
  const decimals = rest.length > 0 ? `.${rest.join("").slice(0, 2)}` : "";
  return `${negative ? "-" : ""}${digits}${decimals}`;
}

/** What a money field shows for the text typed so far. */
export function showAmount(text: string): string {
  if (text === "") {
    return "";
  }

  const negative = text.startsWith("-");
  const [whole = "", decimals] = text.replace("-", "").split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+$)/g, ",");
  return `${negative ? "-" : ""}$${grouped}${decimals === undefined ? "" : `.${decimals}`}`;
}

/** The text a field starts with for a stored amount. */
export function amountText(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}
