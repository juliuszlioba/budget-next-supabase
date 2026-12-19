import { describe, expect, it } from "vitest";
import { isIsoDate, monthName, monthShort, shortDate } from "./dates";

describe("date labels", () => {
  it("formats months and short dates", () => {
    expect(monthName(11)).toBe("November");
    expect(monthShort(9)).toBe("Sep");
    expect(shortDate("2026-11-24")).toBe("24 Nov");
  });
});

describe("isIsoDate", () => {
  it("validates calendar dates within the supported year range", () => {
    expect(isIsoDate("2026-12-19")).toBe(true);
    expect(isIsoDate("2024-02-29")).toBe(true);
    expect(isIsoDate("2026-02-29")).toBe(false);
    expect(isIsoDate("1999-12-31")).toBe(false);
    expect(isIsoDate("2101-01-01")).toBe(false);
  });
});
