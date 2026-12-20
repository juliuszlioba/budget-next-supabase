/** Money is handled as integer cents everywhere in TypeScript. */

const AMOUNT_RE = /^-?\d{0,9}([.,]\d{0,2})?$/;

/**
 * Keeps the amount field to what parseAmount accepts: digits, one comma or point with up to
 * two decimals, and a leading minus for money back. Strips thousands separators on paste
 * (e.g. "€1,234.50" -> "1234.50", "1.234,50" -> "1234,50", "€ 1 234,50" -> "1234,50").
 */
export function cleanAmount(raw: string): string {
  const negative = raw.trimStart().startsWith("-");
  const cleaned = raw.replace(/[^\d.,]/g, "");
  const tokens = cleaned.split(/([.,])/);
  const sign = negative ? "-" : "";

  if (tokens.length === 1) {
    return `${sign}${tokens[0].slice(0, 6)}`;
  }

  // Multiple separators: check if earlier separators are thousands groupings (e.g. 1,234.50 or 1.234.567)
  if (tokens.length > 3) {
    const groups: string[] = [];
    const seps: string[] = [];
    for (let i = 0; i < tokens.length; i++) {
      if (i % 2 === 0) groups.push(tokens[i]);
      else seps.push(tokens[i]);
    }
    const lastSep = seps[seps.length - 1];
    const lastGroup = groups[groups.length - 1];
    const earlierSeps = seps.slice(0, -1);
    const middleGroups = groups.slice(1, -1);
    const middleAreThousands = middleGroups.every((g) => g.length === 3);

    if (middleAreThousands && earlierSeps.every((s) => s === earlierSeps[0])) {
      if (lastGroup.length === 3 && lastSep === earlierSeps[0]) {
        // Pure thousands format like "1,234,567" -> strip all separators
        return `${sign}${groups.join("").slice(0, 6)}`;
      }
      if (lastGroup.length <= 2) {
        // Thousands + decimals like "1,234.50" or "1.234,50"
        const whole = groups.slice(0, -1).join("").slice(0, 6);
        return `${sign}${whole}${lastSep}${lastGroup}`;
      }
    }
  }

  const [whole, sep = "", ...rest] = tokens;
  const frac = rest.join("").replace(/[.,]/g, "").slice(0, 2);
  return `${sign}${whole.slice(0, 6)}${sep}${frac}`;
}

/** Parses user input like "14,46", "14.46", "-20", ",5" into cents. Returns null for junk. */
export function parseAmount(input: string): number | null {
  const s = input.replace(/\s|€/g, "");
  if (s === "" || s === "-" || !AMOUNT_RE.test(s)) return null;
  const negative = s.startsWith("-");
  const [whole, frac = ""] = s.replace("-", "").split(/[.,]/);
  if (whole === "" && frac === "") return null;
  const cents = Number(whole || "0") * 100 + Number(frac.padEnd(2, "0") || "0");
  return negative ? -cents : cents;
}

/** Strict euro entry. Only treat punctuation as grouping when a decimal separator disambiguates it. */
export function parseBudgetEntry(raw: string): number | null {
  const value = raw.trim().replace(/^(-?)€\s*|\s*€$/, "$1");
  if (!/^-?[\d.,\s]+$/.test(value)) return null;
  let normalized = value;
  if (/^-?\d{1,3},\d{3}\.\d{1,2}$/.test(value)) normalized = value.replace(",", "");
  else if (/^-?\d{1,3}\.\d{3},\d{1,2}$/.test(value)) normalized = value.replace(".", "");
  else if (/\s/.test(value) && !/^-?\d{1,3}\s\d{3}([.,]\d{1,2})?$/.test(value)) return null;
  const cents = parseAmount(normalized);
  return cents !== null && Math.abs(cents) <= 99_999_999 ? cents : null;
}

/** Converts a numeric value from Postgres (number or string) into cents. */
export function toCents(value: number | string | null | undefined): number {
  if (value === null || value === undefined) return 0;
  return Math.round(Number(value) * 100);
}

/** Converts cents into a plain decimal number for writing to Postgres. */
export function fromCents(cents: number): number {
  return Math.round(cents) / 100;
}

const eur = new Intl.NumberFormat("en-US", { style: "currency", currency: "EUR" });
const eurWhole = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

/** €1,793.20 / -€20.00 */
export function formatEUR(cents: number): string {
  return eur.format(cents / 100);
}

const compact = new Intl.NumberFormat("en-US", { style: "currency", currency: "EUR", notation: "compact", minimumFractionDigits: 0, maximumFractionDigits: 1 });

/** Compact chart labels such as €1.2K. Input is in euros. */
export function formatCompactEUR(value: number): string {
  return compact.format(value);
}

/** €1,793 (for compact figures and chart axes) */
export function formatEURWhole(cents: number): string {
  return eurWhole.format(cents / 100);
}

/** 1,793.20 without the currency sign (for editable fields). */
export function formatPlain(cents: number): string {
  return (cents / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
