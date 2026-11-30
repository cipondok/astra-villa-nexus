import { describe, it, expect } from "vitest";
import { buildPropertySearchUrl, priceRangesFor, findPriceRange, hasPropertySearchFilters, readSearchRange } from "@/lib/propertySearch";
import { matchLocations } from "@/data/locationSuggestions";

describe("homepage property search", () => {
  it("passes minimum bathrooms and inclusive land-size bounds", () => {
    expect(buildPropertySearchUrl({ tab: "buy", beds: 2, baths: 2, areaKind: "land", areaMin: 100, areaMax: 500 }))
      .toBe("/dijual?beds=2&baths=2&area_kind=land&area_min=100&area_max=500");
  });
  it("custom IDR price bounds override a preset without changing rent intent", () => {
    expect(buildPropertySearchUrl({ tab: "rent", price: "rent-0-10m", priceMin: 5000000, priceMax: 10000000 }))
      .toBe("/disewa?price_min=5000000&price_max=10000000");
  });
  it("normalizes reversed bounds and excludes invalid values", () => {
    expect(readSearchRange("500", "100")).toEqual({ min: 100, max: 500 });
    expect(readSearchRange("-1", "Infinity")).toEqual({ min: undefined, max: undefined });
    expect(readSearchRange("", "0")).toEqual({ min: undefined, max: 0 });
  });
  it("plain browsing and display preferences are not a search", () => {
    expect(hasPropertySearchFilters(new URLSearchParams())).toBe(false);
    expect(hasPropertySearchFilters(new URLSearchParams("lang=en&sort=newest&view=list&type=all"))).toBe(false);
  });
  it("recognizes submitted listing filters", () => {
    for (const query of ["q=villa", "location=Bali", "type=house", "price=1b-3b", "beds=3", "listing_type=rent"]) {
      expect(hasPropertySearchFilters(new URLSearchParams(query))).toBe(true);
    }
    expect(hasPropertySearchFilters(new URLSearchParams("q=%20&beds=0&price=invalid"))).toBe(false);
  });
  it("Beli searches properties for sale", () => {
    expect(buildPropertySearchUrl({ tab: "buy" })).toBe("/dijual");
  });
  it("Sewa searches properties for rent", () => {
    expect(buildPropertySearchUrl({ tab: "rent", location: "Bali" })).toBe("/disewa?location=Bali");
  });
  it("Properti Baru searches new projects", () => {
    expect(buildPropertySearchUrl({ tab: "new", type: "apartment" })).toBe("/new-projects?type=apartment");
  });
  it("passes location, type, price and minimum bedrooms", () => {
    expect(buildPropertySearchUrl({ tab: "buy", location: " Jakarta ", type: "house", price: "1b-3b", beds: 3 }))
      .toBe("/dijual?location=Jakarta&type=house&price=1b-3b&beds=3");
  });
  it("drops a rent price range on a buy search", () => {
    expect(buildPropertySearchUrl({ tab: "buy", price: "rent-0-10m" })).toBe("/dijual");
  });
  it("rent ranges are offered only for rent", () => {
    expect(priceRangesFor("rent").every((r) => r.id.startsWith("rent-"))).toBe(true);
    expect(priceRangesFor("sale").some((r) => r.id.startsWith("rent-"))).toBe(false);
    expect(findPriceRange("rent-10m-50m")).toMatchObject({ min: 10_000_000, max: 50_000_000 });
  });
  it("location autocomplete matches prefix first", () => {
    expect(matchLocations("band")[0]).toBe("Bandung");
    expect(matchLocations("yogya")).toContain("Yogyakarta");
  });
});
