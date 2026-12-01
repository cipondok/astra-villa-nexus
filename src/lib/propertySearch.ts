/**
 * Shared property-search vocabulary: the homepage search builds URLs with these
 * ids and the listings page (/properties, /dijual, /disewa, /new-projects) reads them.
 */

import { RENTAL_QUERY_KEYS, writeRentalSearch, type RentalSearch } from "./rentalSearch";

export type SearchTab = "buy" | "rent" | "new";

export interface PriceRange {
  id: string;
  label: string;
  min?: number;
  max?: number;
  /** Which listing type the range is meant for. */
  for: "sale" | "rent";
}

export const PRICE_RANGES: PriceRange[] = [
  { id: "0-1b", label: "Hingga Rp 1 M", min: 0, max: 1_000_000_000, for: "sale" },
  { id: "1b-3b", label: "Rp 1 M – 3 M", min: 1_000_000_000, max: 3_000_000_000, for: "sale" },
  { id: "3b-5b", label: "Rp 3 M – 5 M", min: 3_000_000_000, max: 5_000_000_000, for: "sale" },
  { id: "5b-10b", label: "Rp 5 M – 10 M", min: 5_000_000_000, max: 10_000_000_000, for: "sale" },
  { id: "10b-plus", label: "Di atas Rp 10 M", min: 10_000_000_000, for: "sale" },
  { id: "rent-0-10m", label: "Hingga Rp 10 jt", min: 0, max: 10_000_000, for: "rent" },
  { id: "rent-10m-50m", label: "Rp 10 jt – 50 jt", min: 10_000_000, max: 50_000_000, for: "rent" },
  { id: "rent-50m-150m", label: "Rp 50 jt – 150 jt", min: 50_000_000, max: 150_000_000, for: "rent" },
  { id: "rent-150m-plus", label: "Di atas Rp 150 jt", min: 150_000_000, for: "rent" },
];

export function priceRangesFor(listingType: string): PriceRange[] {
  return PRICE_RANGES.filter((r) => r.for === (listingType === "rent" ? "rent" : "sale"));
}

export function findPriceRange(id: string | null | undefined): PriceRange | undefined {
  return id ? PRICE_RANGES.find((r) => r.id === id) : undefined;
}

/** Property types stored in properties.property_type, with Indonesian labels. */
export const PROPERTY_TYPES: { id: string; label: string }[] = [
  { id: "house", label: "Rumah" },
  { id: "villa", label: "Villa" },
  { id: "apartment", label: "Apartemen" },
  { id: "land", label: "Tanah" },
  { id: "townhouse", label: "Townhouse" },
  { id: "commercial", label: "Komersial" },
  { id: "warehouse", label: "Gudang" },
  { id: "kost", label: "Kost" },
  { id: "hotel", label: "Hotel & Resort" },
];

export const BEDROOM_OPTIONS = [1, 2, 3, 4, 5];

export const PROPERTY_TYPE_GROUPS = [
  { id: "homes", types: ["house", "villa", "apartment", "townhouse", "kost"] },
  { id: "land", types: ["land"] },
  { id: "commercial", types: ["commercial", "warehouse", "hotel"] },
] as const;

/** Inclusive bounds; blank, negative and non-finite values never become filters. */
export function readSearchRange(min?: string | number | null, max?: string | number | null) {
  const parse = (value?: string | number | null) => {
    if (value == null || String(value).trim() === "") return undefined;
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 ? number : undefined;
  };
  const low = parse(min), high = parse(max);
  return low !== undefined && high !== undefined && low > high
    ? { min: high, max: low } : { min: low, max: high };
}

/** Route presets, language, sort and view are browsing context, not a submitted search. */
export function hasPropertySearchFilters(params: URLSearchParams): boolean {
  const textKeys = ["q", "query", "location", "tag", "collection", "intent", "listing_type", ...RENTAL_QUERY_KEYS];
  return textKeys.some((key) => Boolean(params.get(key)?.trim()))
    || Boolean(params.get("type")?.trim() && params.get("type")?.toLowerCase() !== "all")
    || Boolean(findPriceRange(params.get("price")))
    || Number(params.get("beds")) >= 1
    || Number(params.get("baths")) >= 1
    || ["area_min", "area_max", "price_min", "price_max"].some((key) => readSearchRange(params.get(key)).min !== undefined);
}

export interface SearchInput {
  tab: SearchTab;
  location?: string;
  type?: string;
  price?: string;
  beds?: number | string;
  baths?: number | string;
  areaKind?: "building" | "land";
  areaMin?: number | string;
  areaMax?: number | string;
  priceMin?: number | string;
  priceMax?: number | string;
  rental?: RentalSearch;
}

/** Builds the listings URL for a homepage search. Empty values are left out. */
export function buildPropertySearchUrl({ tab, location, type, price, beds, baths, areaKind, areaMin, areaMax, priceMin, priceMax, rental }: SearchInput): string {
  const base = tab === "rent" ? "/disewa" : tab === "new" ? "/new-projects" : "/dijual";
  const params = new URLSearchParams();
  const loc = (location ?? "").trim();
  if (loc) params.set("location", loc);
  if (type && type !== "all") params.set("type", type);
  const range = findPriceRange(price);
  // A rent price range on a sale search (or the reverse) would silently match nothing.
  if (range && range.for === (tab === "rent" ? "rent" : "sale")) params.set("price", range.id);
  const b = Number(beds);
  if (Number.isInteger(b) && b > 0) params.set("beds", String(b));
  const bathCount = Number(baths);
  if (Number.isInteger(bathCount) && bathCount > 0) params.set("baths", String(bathCount));
  const area = readSearchRange(areaMin, areaMax);
  if (area.min !== undefined || area.max !== undefined) {
    params.set("area_kind", areaKind === "land" ? "land" : "building");
    if (area.min !== undefined) params.set("area_min", String(area.min));
    if (area.max !== undefined) params.set("area_max", String(area.max));
  }
  const customPrice = readSearchRange(priceMin, priceMax);
  if (customPrice.min !== undefined || customPrice.max !== undefined) {
    params.delete("price");
    if (customPrice.min !== undefined) params.set("price_min", String(customPrice.min));
    if (customPrice.max !== undefined) params.set("price_max", String(customPrice.max));
  }
  if (tab === "rent" && rental) writeRentalSearch(params, rental);
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}
