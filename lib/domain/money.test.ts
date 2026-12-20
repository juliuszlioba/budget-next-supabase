import { describe, expect, it } from "vitest";
import { cleanAmount, formatCompactEUR, formatEUR, parseAmount, parseBudgetEntry, toCents } from "./money";

describe("parseBudgetEntry", () => {
  it.each([
    ["€999,999.99", 99999999], ["-€1,234.50", -123450], ["1.234,50 €", 123450],
    ["1\u202f234,50", 123450], ["0", 0], [",5", 50], ["-20", -2000],
  ] as const)("reads %s in cents", (value, cents) => {
    expect(parseBudgetEntry(value)).toBe(cents);
  });

  it.each(["", "1.234", "0,001", "1,23.45", "1 2", "€1,000,000.00", "1000000", "12abc", "1.99.99"])(
    "rejects %s without truncating or rounding", (value) => expect(parseBudgetEntry(value)).toBeNull(),
  );
});

describe("cleanAmount", () => {
  it("handles pasted formatted amounts with thousands separators", () => {
    expect(cleanAmount("€1,234.50")).toBe("1234.50");
    expect(cleanAmount("1,234.50")).toBe("1234.50");
    expect(cleanAmount("1.234,50")).toBe("1234,50");
    expect(cleanAmount("-€1,234.50")).toBe("-1234.50");
    expect(cleanAmount("€ 1 234,50")).toBe("1234,50");
    expect(cleanAmount("12,345.6")).toBe("12345.6");
    expect(cleanAmount("1,234,567")).toBe("123456");
  });

  it("preserves normal incremental typing and ignores extra decimal digits", () => {
    expect(cleanAmount("14.")).toBe("14.");
    expect(cleanAmount("14,5")).toBe("14,5");
    expect(cleanAmount("14,56")).toBe("14,56");
    expect(cleanAmount("1,234")).toBe("1,23");
    expect(cleanAmount("12.34.")).toBe("12.34");
    expect(cleanAmount("1234567")).toBe("123456");
  });
});

describe("parseAmount", () => {
  it("accepts comma and dot decimals", () => {
    expect(parseAmount("14,46")).toBe(1446);
    expect(parseAmount("14.46")).toBe(1446);
    expect(parseAmount("14,5")).toBe(1450);
    expect(parseAmount("14")).toBe(1400);
    expect(parseAmount(",5")).toBe(50);
  });
  it("accepts negatives for cashback", () => {
    expect(parseAmount("-20")).toBe(-2000);
    expect(parseAmount("-0,03")).toBe(-3);
  });
  it("rejects junk", () => {
    expect(parseAmount("")).toBeNull();
    expect(parseAmount("-")).toBeNull();
    expect(parseAmount("1,2,3")).toBeNull();
    expect(parseAmount("1.234")).toBeNull();
    expect(parseAmount("abc")).toBeNull();
  });
});

describe("formatCompactEUR", () => {
  it("compacts axis numbers", () => {
    expect(formatCompactEUR(1200)).toBe("€1.2K");
    expect(formatCompactEUR(450)).toBe("€450");
  });
});

describe("formatEUR / toCents", () => {
  it("formats like the spreadsheet", () => {
    expect(formatEUR(179320)).toBe("€1,793.20");
    expect(formatEUR(-2000)).toBe("-€20.00");
  });
  it("converts Postgres numerics without float drift", () => {
    expect(toCents("812.34")).toBe(81234);
    expect(toCents(0.1 + 0.2)).toBe(30);
  });
});
