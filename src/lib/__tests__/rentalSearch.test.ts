import { describe, expect, it } from "vitest";
import { emptyRentalSearch, rentalDates, readRentalSearch, writeRentalSearch, rentalListingFilters } from "../rentalSearch";
import { buildPropertySearchUrl } from "../propertySearch";

describe("rental search", () => {
  it("one monthly term calculates the next month and actual days", () => {
    expect(rentalDates({ period: "monthly", duration: "1", start: "2026-12-01" })).toEqual({ months: 1, end: "2027-01-01", days: 31 });
  });
  it("one yearly term calculates twelve months and next-year end date", () => {
    expect(rentalDates({ period: "yearly", duration: "1", start: "2026-12-01" })).toEqual({ months: 12, end: "2027-12-01", days: 365 });
  });
  it("clamps month-end instead of overflowing into the following month", () => {
    expect(rentalDates({ period: "monthly", duration: "1", start: "2027-01-31" })?.end).toBe("2027-02-28");
  });
  it("handles leap-day yearly terms", () => {
    expect(rentalDates({ period: "yearly", duration: "1", start: "2028-02-29" })?.end).toBe("2029-02-28");
  });
  it("shows duration in months when no start date is chosen", () => {
    expect(rentalDates({ period: "yearly", duration: "2", start: "" })).toEqual({ months: 24, end: "", days: undefined });
  });
  it("rejects invalid dates and non-positive or fractional durations", () => {
    for (const duration of ["0", "-1", "1.5", "", "Infinity"]) expect(rentalDates({ period: "monthly", duration, start: "2026-12-01" })).toBeNull();
    expect(rentalDates({ period: "monthly", duration: "1", start: "2026-02-30" })).toBeNull();
  });
  it("carries terms and amenity preferences through search and recalculates stale end dates", () => {
    const rental = { ...emptyRentalSearch, period: "yearly" as const, start: "2026-12-01", furnishing: "fully_furnished" as const, parking: true, onlineBooking: true };
    const url = buildPropertySearchUrl({ tab: "rent", rental });
    const params = new URLSearchParams(url.split("?")[1]);
    expect(readRentalSearch(params)).toEqual(rental);
    expect(params.get("rental_end")).toBe("2027-12-01");
    params.set("rental_end", "2020-01-01");
    writeRentalSearch(params, readRentalSearch(params));
    expect(params.get("rental_end")).toBe("2027-12-01");
    expect(rentalListingFilters(rental)).toEqual({ period: "yearly", minimumDays: 365, furnishing: ["fully_furnished", "fully-furnished", "furnished"], parking: true, onlineBooking: true });
  });
  it("does not carry rental preferences onto sale searches", () => {
    expect(buildPropertySearchUrl({ tab: "buy", rental: { ...emptyRentalSearch, period: "monthly", parking: true } })).toBe("/dijual");
  });
});