import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useSearchParams, useNavigate } from "react-router-dom";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useWindowVirtualizer } from "@tanstack/react-virtual";
import { motion } from "framer-motion";
import {
  Search as SearchIcon, MapPin, Bed, Bath, Maximize, TrendingUp,
  Sparkles, ArrowUpRight, SlidersHorizontal, X, Loader2,
  LayoutGrid, List as ListIcon, Check,
  Home, Building2, Building, Trees, Store, Layers,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SEOHead } from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import ReosShell from "@/components/reos/ReosShell";
import { useIntersectionObserver } from "@/hooks/useIntersectionObserver";
import { useTrackEvent } from "@/hooks/useTrackEvent";
import { MarketplaceDevOverlay } from "@/components/dev/MarketplaceDevOverlay";
import { LOCATION_SUGGESTIONS } from "@/data/locationSuggestions";
import { findPriceRange, priceRangesFor, hasPropertySearchFilters, readSearchRange } from "@/lib/propertySearch";
import { propertyPath } from "@/lib/propertySeo";
import { useTranslation } from "@/i18n/useTranslation";
import { RentalSearchFields } from "@/components/home/market/RentalSearchFields";
import { readRentalSearch, writeRentalSearch, rentalDates, rentalCopy, rentalListingFilters, RENTAL_QUERY_KEYS, type RentalSearch } from "@/lib/rentalSearch";
import { fetchRentalAvailability, rentalDetailSearch, availabilityCopy } from "@/lib/rentalAvailability";

/* Location suggestions for the <datalist> come from the shared list used by the homepage search. */

/** Columns per row matching the Tailwind grid breakpoints. */
function useGridColumns() {
  const get = () => {
    if (typeof window === "undefined") return 3;
    const w = window.innerWidth;
    if (w < 640) return 1;   // grid-cols-1
    if (w < 1024) return 2;  // sm:grid-cols-2
    return 3;                // lg:grid-cols-3
  };
  const [cols, setCols] = useState<number>(get);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const onResize = () => {
      clearTimeout(t);
      t = setTimeout(() => setCols(get()), 150);
    };
    window.addEventListener("resize", onResize);
    return () => { window.removeEventListener("resize", onResize); clearTimeout(t); };
  }, []);
  return cols;
}

/** Responsive page size: desktop 24 / tablet 18 / mobile 12. */
function useResponsivePageSize() {
  const get = () => {
    if (typeof window === "undefined") return 24;
    const w = window.innerWidth;
    if (w < 640) return 12;
    if (w < 1024) return 18;
    return 24;
  };
  const [size, setSize] = useState<number>(get);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const onResize = () => {
      clearTimeout(t);
      t = setTimeout(() => setSize(get()), 150);
    };
    window.addEventListener("resize", onResize);
    return () => { window.removeEventListener("resize", onResize); clearTimeout(t); };
  }, []);
  return size;
}

/* ============================================================
   ASTRA Villa — Properties (REOS shell)
   Now uses the shared ReosShell so the header, footer and color
   scheme match the home page (/) exactly.
   ============================================================ */


type Listing = {
  id: string;
  slug: string | null;
  title: string;
  city: string | null;
  area: string | null;
  location: string | null;
  price: number | null;
  price_idr: number | null;
  property_type: string | null;
  listing_type: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  area_sqm: number | null;
  images: string[] | null;
  image_urls: string[] | null;
  cover_image: string | null;
  investment_score: number | null;
  roi_percentage: number | null;
  rental_yield_percentage: number | null;
  is_featured: boolean | null;
  is_demo?: boolean | null;
  status: string | null;
  rentalSearch?: string;
  rentalAvailability?: 'available' | 'unavailable' | 'unknown';
};

function formatPrice(n: number | null | undefined): string {
  if (!n || n <= 0) return "On request";
  if (n >= 1_000_000_000) return `Rp ${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000)     return `Rp ${(n / 1_000_000).toFixed(1)}M`;
  return `Rp ${n.toLocaleString("id-ID")}`;
}

const COLLECTION_LABELS: Record<string, string> = {
  luxury:    "Luxury Collection",
  coastal:   "Coastal Series",
  beachfront:"Beachfront Villas",
  jungle:    "Jungle Sanctuaries",
  cliffside: "Cliffside Architecture",
  family:    "Family Villas",
  curated:   "Curated Worlds",
};


const PROPERTY_TYPE_OPTIONS: { id: string; label: string; Icon: typeof Home }[] = [
  { id: "all",        label: "All",        Icon: Layers },
  { id: "villa",      label: "Villa",      Icon: Home },
  { id: "house",      label: "House",      Icon: Home },
  { id: "apartment",  label: "Apartment",  Icon: Building2 },
  { id: "townhouse",  label: "Townhouse",  Icon: Building },
  { id: "condo",      label: "Condo",      Icon: Building2 },
  { id: "land",       label: "Land",       Icon: Trees },
  { id: "commercial", label: "Commercial", Icon: Store },
];
const LISTING_TYPES = [
  { id: "",     label: "Any" },
  { id: "sale", label: "For Sale" },
  { id: "rent", label: "For Rent" },
] as const;

const SORT_OPTIONS = [
  { id: "relevant",  label: "Most Relevant" },
  { id: "newest",    label: "Newest" },
  { id: "price-asc", label: "Price ↑" },
  { id: "price-desc",label: "Price ↓" },
  { id: "score",     label: "AI Score" },
] as const;

const PATH_PRESETS: Record<string, { listingType?: string; collection?: string; heading?: string }> = {
  "/dijual":        { listingType: "sale", heading: "Villas Dijual" },
  "/buy":           { listingType: "sale", heading: "Properties for Sale" },
  "/disewa":        { listingType: "rent", heading: "Villas Disewa" },
  "/rent":          { listingType: "rent", heading: "Properties for Rent" },
  "/sewa":          { listingType: "rent", heading: "Properties for Rent" },
  "/pre-launching": { collection: "pre-launch", heading: "Pre-Launch Collection" },
  "/pre-launch":    { collection: "pre-launch", heading: "Pre-Launch Collection" },
  "/new-projects":  { collection: "new-projects", heading: "New Projects" },
};

export default function Properties() {
  const { t, language } = useTranslation();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const preset = PATH_PRESETS[pathname] ?? {};
  const [params, setParams] = useSearchParams();
  const hasSearchFilters = hasPropertySearchFilters(params);

  const q          = params.get("q") || params.get("query") || "";
  const location   = params.get("location") || "";
  const tag        = params.get("tag") || "";
  const collection = params.get("collection") || preset.collection || "";
  const intent     = params.get("intent") || "";
  const type       = (params.get("type") || "all").toLowerCase();
  const sort       = (params.get("sort") || "relevant").toLowerCase();
  const guests     = params.get("guests") || "";
  const when       = params.get("when") || "";
  const listingType = (params.get("listing_type") || preset.listingType || "").toLowerCase();
  const priceRangeId = (params.get("price") || "").toLowerCase();
  const priceRange = findPriceRange(priceRangeId);
  const priceOptions = [{ id: "", label: "Any Price" }, ...priceRangesFor(listingType)];
  const minBeds = Math.max(0, Math.floor(Number(params.get("beds")) || 0));
  const minBaths = Math.max(0, Math.floor(Number(params.get("baths")) || 0));
  const areaKind = params.get("area_kind") === "land" ? "land" : "building";
  const areaBounds = readSearchRange(params.get("area_min"), params.get("area_max"));
  const priceBounds = readSearchRange(params.get("price_min"), params.get("price_max"));
  const rental = readRentalSearch(params);
  const rentalFilters = listingType === "rent" ? rentalListingFilters(rental) : null;
  const rentalKey = rentalFilters ? JSON.stringify({ ...rentalFilters, start: rental.start, end: rentalDates(rental)?.end }) : "";
  const rentCopy = rentalCopy[language === "id" ? "id" : "en"];
  const rentDates = listingType === "rent" ? rentalDates(rental) : null;
  const viewMode: "grid" | "list" = (params.get("view") === "list" ? "list" : "grid");

  const [filterOpen, setFilterOpen] = useState(false);
  const [searchInput, setSearchInput] = useState(q);
  const [locationInput, setLocationInput] = useState(location);
  const [rentalDraft, setRentalDraft] = useState<RentalSearch>(rental);
  const rentalParamsKey = new URLSearchParams(RENTAL_QUERY_KEYS.flatMap(key => {
    const value = params.get(key);
    return value === null ? [] : [[key, value]];
  })).toString();
  useEffect(() => { setRentalDraft(readRentalSearch(new URLSearchParams(rentalParamsKey))); }, [rentalParamsKey]);

  useEffect(() => { setSearchInput(q); }, [q]);
  useEffect(() => { setLocationInput(location); }, [location]);

  const pageSize = useResponsivePageSize();

  // ------- Marketplace analytics -------
  const { trackEvent } = useTrackEvent();
  const fetchCountRef = useRef(0);
  const inFlightPagesRef = useRef<Set<number>>(new Set());
  const seenIdsRef = useRef<Set<string>>(new Set());
  const endOfListFiredRef = useRef(false);
  const sentinelTriggerCountRef = useRef(0);
  const duplicatesDetectedRef = useRef(0); // duplicate REQUESTS (same page in flight twice)
  const duplicateRowsRef = useRef(0);      // duplicate ROWS returned across pages
  const filtersKey = `${q}|${location}|${tag}|${collection}|${intent}|${type}|${sort}|${listingType}|${priceRangeId}|${minBeds}|${minBaths}|${areaKind}|${areaBounds.min}|${areaBounds.max}|${priceBounds.min}|${priceBounds.max}|${rentalKey}|${pageSize}`;
  const filtersKeyRef = useRef(filtersKey);
  // Reset counters when the query key changes (new search / filter set).
  useEffect(() => {
    if (filtersKeyRef.current !== filtersKey) {
      filtersKeyRef.current = filtersKey;
      fetchCountRef.current = 0;
      inFlightPagesRef.current.clear();
      seenIdsRef.current.clear();
      endOfListFiredRef.current = false;
      sentinelTriggerCountRef.current = 0;
      duplicatesDetectedRef.current = 0;
      duplicateRowsRef.current = 0;
    }
  }, [filtersKey]);

  // Skip the initial scroll-to-top so useScrollRestore can honor prior position on back-nav.
  const didMountRef = useRef(false);
  useEffect(() => {
    if (!didMountRef.current) { didMountRef.current = true; return; }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [q, location, tag, collection, intent, type, sort, listingType, priceRangeId, pathname]);

  const {
    data,
    isLoading,
    isError,
    isFetchingNextPage,
    fetchNextPage,
    hasNextPage,
  } = useInfiniteQuery({
    queryKey: ["reos-properties", { q, location, tag, collection, intent, type, sort, listingType, priceRangeId, minBeds, minBaths, areaKind, areaBounds, priceBounds, rentalKey, pageSize }],
    initialPageParam: 0,
    queryFn: async ({ pageParam = 0 }): Promise<Listing[]> => {
      const pageIndex = pageParam as number;
      const from = pageIndex * pageSize;
      const to = from + pageSize - 1;

      // Duplicate-request guard: track pages already in flight for this filter set.
      const inFlight = inFlightPagesRef.current;
      const isDuplicate = inFlight.has(pageIndex);
      if (isDuplicate) {
        duplicatesDetectedRef.current += 1;
        trackEvent("marketplace_duplicate_request_detected", {
          metadata: {
            page_index: pageIndex,
            page_size: pageSize,
            filters_key: filtersKey,
            in_flight_pages: Array.from(inFlight),
          },
        });
      }
      inFlight.add(pageIndex);
      fetchCountRef.current += 1;
      const fetchNumber = fetchCountRef.current;

      trackEvent("marketplace_fetch_start", {
        metadata: {
          page_index: pageIndex,
          page_size: pageSize,
          from,
          to,
          fetch_number: fetchNumber,
          filters_key: filtersKey,
        },
      });

      let query = supabase
        .from("properties")
        .select("id,slug,title,city,area,location,price,price_idr,property_type,listing_type,bedrooms,bathrooms,area_sqm,images,image_urls,cover_image,investment_score,roi_percentage,rental_yield_percentage,is_featured,is_demo,status,development_status")
        .in("status", ["active", "published"])
        .eq("approval_status", "approved");

      if (q) query = query.ilike("title", `%${q}%`);
      if (location) {
        query = query.or(`city.ilike.%${location}%,area.ilike.%${location}%,location.ilike.%${location}%`);
      }
      if (type !== "all") query = query.eq("property_type", type);
      if (listingType) query = query.eq("listing_type", listingType);
      if (rentalFilters) {
        if (rentalFilters.period) query = query.contains("rental_periods", [rentalFilters.period]);
        if (rentalFilters.minimumDays !== undefined) query = query.or(`minimum_rental_days.is.null,minimum_rental_days.lte.${rentalFilters.minimumDays}`);
        if (rentalFilters.furnishing.length) query = query.in("furnishing", rentalFilters.furnishing);
        if (rentalFilters.parking) query = query.gte("garage_count", 1);
        if (rentalFilters.onlineBooking) query = query.eq("online_booking_enabled", true);
      }
      const appliedPrice = priceBounds.min !== undefined || priceBounds.max !== undefined ? priceBounds : priceRange;
      if (appliedPrice?.min != null) query = query.gte("price", appliedPrice.min);
      if (appliedPrice?.max != null) query = query.lte("price", appliedPrice.max);
      if (minBeds > 0) query = query.gte("bedrooms", minBeds);
      if (minBaths > 0) query = query.gte("bathrooms", minBaths);
      const areaColumn = areaKind === "land" ? "land_area_sqm" : "area_sqm";
      if (areaBounds.min !== undefined) query = query.gte(areaColumn, areaBounds.min);
      if (areaBounds.max !== undefined) query = query.lte(areaColumn, areaBounds.max);

      const COLLECTION_TO_DEV: Record<string, string[]> = {
        "pre-launch":   ["pre_launch", "pre-launch", "prelaunch"],
        "new-projects": ["new_project", "new-projects", "new_projects"],
      };
      const devStatuses = collection ? COLLECTION_TO_DEV[collection] : null;
      if (devStatuses?.length) query = query.in("development_status", devStatuses);

      switch (sort) {
        case "price-asc":  query = query.order("price", { ascending: true,  nullsFirst: false } as any); break;
        case "price-desc": query = query.order("price", { ascending: false, nullsFirst: false } as any); break;
        case "score":      query = query.order("investment_score", { ascending: false, nullsFirst: false } as any); break;
        case "newest":     query = query.order("created_at", { ascending: false }); break;
        default:
          // "relevant" — blend AI score with recency as tiebreaker
          query = query
            .order("investment_score", { ascending: false, nullsFirst: false } as any)
            .order("created_at", { ascending: false });
      }

      const t0 = performance.now();
      const { data, error } = await query.range(from, to);
      const durationMs = Math.round(performance.now() - t0);

      inFlight.delete(pageIndex);

      if (error) {
        trackEvent("marketplace_fetch_error", {
          metadata: {
            page_index: pageIndex,
            page_size: pageSize,
            duration_ms: durationMs,
            message: error.message,
            fetch_number: fetchNumber,
          },
        });
        throw error;
      }

      const rows = (data ?? []) as Listing[];
      if (listingType === 'rent') {
        const search = rentalDetailSearch(rental);
        rows.forEach(row => { row.rentalSearch = search; });
        if (rental.start && rentDates?.end && rows.length) {
          try {
            const availability = await fetchRentalAvailability(rows.map(row => row.id), rental.start, rentDates.end);
            rows.forEach(row => { row.rentalAvailability = availability.has(row.id) ? availability.get(row.id) ? 'available' : 'unavailable' : 'unavailable'; });
          } catch {
            rows.forEach(row => { row.rentalAvailability = 'unknown'; });
          }
        }
      }
      // Count duplicates against previously-seen ids for this filter set.
      let duplicates = 0;
      for (const r of rows) {
        if (seenIdsRef.current.has(r.id)) duplicates += 1;
        else seenIdsRef.current.add(r.id);
      }
      duplicateRowsRef.current += duplicates;

      trackEvent("marketplace_batch_loaded", {
        metadata: {
          page_index: pageIndex,
          page_size: pageSize,
          rows_returned: rows.length,
          duplicates_dropped: duplicates,
          duration_ms: durationMs,
          fetch_number: fetchNumber,
          was_duplicate_request: isDuplicate,
          filters_key: filtersKey,
        },
      });

      return rows;
    },
    getNextPageParam: (lastPage, allPages) => {
      if (!lastPage || lastPage.length < pageSize) return undefined;
      return allPages.length;
    },
    staleTime: 60_000,
    retry: 0,
  });


  const collectionTitle = collection ? (COLLECTION_LABELS[collection] || collection) : null;

  const heading = useMemo(() => {
    if (preset.heading)  return preset.heading;
    if (collectionTitle) return collectionTitle;
    if (tag)             return `${tag[0].toUpperCase()}${tag.slice(1)} Villas`;
    if (intent === "investment") return "Investment Villas";
    if (q)               return `Results for "${q}"`;
    if (location)        return `Villas in ${location}`;
    return "All Villas";
  }, [preset.heading, collectionTitle, tag, intent, q, location]);

  const subheading = useMemo(() => {
    const parts: string[] = [];
    if (location) parts.push(location);
    if (when)     parts.push(`for ${when}`);
    if (guests)   parts.push(`${guests} guest${Number(guests) > 1 ? "s" : ""}`);
    if (!parts.length) return "Search approved property listings across Indonesia.";
    return parts.join(" · ");
  }, [location, when, guests]);

  const clearAll = () => setParams({});

  const activeChips: { key: string; label: string }[] = [];
  if (q)          activeChips.push({ key: "q",          label: `"${q}"` });
  if (location)   activeChips.push({ key: "location",   label: location });
  if (tag)        activeChips.push({ key: "tag",        label: tag });
  if (collection) activeChips.push({ key: "collection", label: collectionTitle ?? collection });
  if (intent)     activeChips.push({ key: "intent",     label: intent });
  if (type !== "all") activeChips.push({ key: "type", label: type });
  if (listingType)    activeChips.push({ key: "listing_type", label: listingType === "sale" ? "For Sale" : "For Rent" });
  if (priceRange)     activeChips.push({ key: "price", label: priceRange.label });
  if (minBeds > 0)    activeChips.push({ key: "beds", label: `${minBeds}+ bedrooms` });
  if (minBaths > 0) activeChips.push({ key: "baths", label: `${minBaths}+ ${t("marketHome.search.baths")}` });
  if (areaBounds.min !== undefined) activeChips.push({ key: "area_min", label: `${t(`marketHome.search.${areaKind}Area`)} ≥ ${areaBounds.min} m²` });
  if (areaBounds.max !== undefined) activeChips.push({ key: "area_max", label: `${t(`marketHome.search.${areaKind}Area`)} ≤ ${areaBounds.max} m²` });
  if (priceBounds.min !== undefined) activeChips.push({ key: "price_min", label: `≥ Rp ${priceBounds.min.toLocaleString("id-ID")}` });
  if (priceBounds.max !== undefined) activeChips.push({ key: "price_max", label: `≤ Rp ${priceBounds.max.toLocaleString("id-ID")}` });
  if (listingType === "rent") {
    if (rental.period && rentDates) activeChips.push({ key: "rental_period", label: `${rentCopy[rental.period]} · ${rentDates.months} ${rentCopy.months}` });
    if (rentDates?.end) activeChips.push({ key: "rental_start", label: `${rental.start} → ${rentDates.end}` });
    if (rental.furnishing) activeChips.push({ key: "furnishing", label: rentCopy[rental.furnishing] });
    if (rental.parking) activeChips.push({ key: "parking", label: rentCopy.parking });
    if (rental.onlineBooking) activeChips.push({ key: "online_booking", label: rentCopy.onlineBooking });
  }

  const removeParam = (key: string) => {
    const next = new URLSearchParams(params);
    next.delete(key);
    if (key === "rental_period") ["rental_duration", "rental_start", "rental_end"].forEach(name => next.delete(name));
    if (key === "rental_start") next.delete("rental_end");
    setParams(next);
  };

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value && value !== "all") next.set(key, value);
    else next.delete(key);
    if (key === "listing_type" && value !== "rent") RENTAL_QUERY_KEYS.forEach(name => next.delete(name));
    setParams(next);
  };

  const updateRental = (value: RentalSearch) => {
    setRentalDraft(value);
    if (value.period && !rentalDates(value)) return;
    const next = new URLSearchParams(params);
    writeRentalSearch(next, value);
    setParams(next, { replace: true });
  };

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams(params);
    if (searchInput.trim()) next.set("q", searchInput.trim()); else next.delete("q");
    if (locationInput.trim()) next.set("location", locationInput.trim()); else next.delete("location");
    setParams(next);
  };

  // Flatten paginated pages and dedupe by id (defensive against overlap).
  const results = useMemo<Listing[]>(() => {
    const pages = data?.pages ?? [];
    const seen = new Set<string>();
    const out: Listing[] = [];
    for (const page of pages) {
      for (const item of page) {
        if (!seen.has(item.id)) { seen.add(item.id); out.push(item); }
      }
    }
    return out;
  }, [data]);

  // Sentinel for infinite scroll — fires ~600px before hitting bottom.
  const [sentinelRef, sentinelVisible] = useIntersectionObserver({
    rootMargin: "600px",
    freezeOnceVisible: false,
  });
  useEffect(() => {
    if (!sentinelVisible) return;
    if (isLoading) return;
    const pagesLoaded = data?.pages?.length ?? 0;
    if (hasNextPage && !isFetchingNextPage) {
      sentinelTriggerCountRef.current += 1;
      trackEvent("marketplace_next_page_trigger", {
        metadata: {
          trigger_number: sentinelTriggerCountRef.current,
          pages_loaded: pagesLoaded,
          rows_loaded: results.length,
          page_size: pageSize,
          filters_key: filtersKey,
        },
      });
      fetchNextPage();
    } else if (hasNextPage && isFetchingNextPage) {
      // Sentinel re-fired while a page was already in flight — should be blocked.
      trackEvent("marketplace_next_page_blocked", {
        metadata: {
          reason: "already_fetching",
          pages_loaded: pagesLoaded,
          rows_loaded: results.length,
          filters_key: filtersKey,
        },
      });
    }
  }, [sentinelVisible, hasNextPage, isFetchingNextPage, isLoading, fetchNextPage, data?.pages?.length, results.length, pageSize, filtersKey, trackEvent]);

  // Fire once when pagination completes for this filter set.
  useEffect(() => {
    if (isLoading || isFetchingNextPage) return;
    if (hasNextPage) return;
    if (!data?.pages?.length) return;
    if (endOfListFiredRef.current) return;
    endOfListFiredRef.current = true;
    trackEvent("marketplace_end_of_list", {
      metadata: {
        total_rows: results.length,
        pages_loaded: data.pages.length,
        total_fetches: fetchCountRef.current,
        sentinel_triggers: sentinelTriggerCountRef.current,
        page_size: pageSize,
        filters_key: filtersKey,
      },
    });
  }, [hasNextPage, isLoading, isFetchingNextPage, data?.pages?.length, results.length, pageSize, filtersKey, trackEvent]);


  const titleHead = heading.split(" ")[0];
  const titleTail = heading.split(" ").slice(1).join(" ") || "Villas";

  return (
    <ReosShell>
      <SEOHead
        title={`${heading} · ASTRA Villa`}
        description="Search property listings in Indonesia by location, type, price and bedrooms."
        noIndex={isLoading || results.length === 0 || results.some((listing) => listing.is_demo) || Boolean(params.toString().replace(/(^|&)lang=[^&]*/g, ""))}
      />

      <section className="mx-auto max-w-[1600px] px-4 sm:px-6 pt-3 md:pt-5 pb-4">
        <div className="max-w-3xl">
          <div className="hidden sm:block text-[10px] uppercase tracking-[0.24em] reos-gold mb-1">
            Discover · The Collection
          </div>
          <h1 className="text-[20px] sm:text-[22px] md:text-[26px] leading-tight font-semibold tracking-tight text-[var(--text)]">
            {titleHead} <em className="reos-gold not-italic">{titleTail}</em>
          </h1>
          <p className="mt-0.5 text-[12px] text-[var(--text-2)] leading-snug truncate">{subheading}</p>
        </div>

        {/* Search bar */}
        <form onSubmit={submitSearch} className="mt-3 reos-card p-1.5 grid grid-cols-[1fr_auto] md:flex md:flex-row gap-1.5">
          <div className="col-span-2 md:flex-1 relative">
            <SearchIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-2)]" />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search villas, projects or developers…"
              aria-label="Search properties"
              className="w-full h-11 md:h-10 pl-10 pr-3 rounded-lg bg-[var(--surface-2)] border border-[var(--line)] focus:border-[var(--line-strong)] outline-none text-base md:text-sm placeholder:text-[var(--text-2)] text-[var(--text)]"
            />
          </div>
          <div className="min-w-0 md:flex-1 relative">
            <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-2)]" />
            <input
              value={locationInput}
              onChange={(e) => setLocationInput(e.target.value)}
              placeholder="Location: Bali, Jakarta, Phuket…"
              aria-label="Location"
              list="astra-locations"
              autoComplete="off"
              className="w-full h-11 md:h-10 pl-10 pr-3 rounded-lg bg-[var(--surface-2)] border border-[var(--line)] focus:border-[var(--line-strong)] outline-none text-base md:text-sm placeholder:text-[var(--text-2)] text-[var(--text)]"
            />
          </div>
          <button
            type="submit"
            className="h-11 md:h-10 px-4 md:px-5 rounded-lg reos-cta text-[13px] inline-flex items-center justify-center gap-1.5 shrink-0"
          >
            <SearchIcon className="h-4 w-4" aria-hidden="true" /> Search
          </button>
        </form>

        {/* Shared location suggestion list — sourced from provinces DB + popular cities.
            Users can still type any free-text value. */}
        <datalist id="astra-locations">
          {LOCATION_SUGGESTIONS.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>

        {/* Active filter chips + controls */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 sm:gap-2">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              onClick={() => removeParam(chip.key)}
              className="reos-chip inline-flex items-center gap-1.5 pl-2.5 pr-2 min-h-9 sm:min-h-8 rounded-full text-[10px] uppercase tracking-[0.14em] transition-colors"
            >
              {chip.label}
              <X className="w-3 h-3" />
            </button>
          ))}
          {activeChips.length > 0 && (
            <Button variant="ghost" type="button"
              onClick={clearAll}
              className="min-h-11 px-2 text-[10px] uppercase tracking-[0.18em] text-[var(--text-2)] transition-colors"
            >
              Clear all
            </Button>
          )}
          <div className="w-full sm:w-auto sm:ml-auto flex items-center gap-1.5 sm:gap-2">
            {/* Grid / List view toggle — persisted via ?view= URL param */}
            <div
              role="group"
              aria-label="Toggle results view"
              className="h-11 sm:h-9 inline-flex items-center rounded-lg border border-[var(--line)] bg-[var(--surface)] p-0.5 shrink-0"
            >
              <button
                type="button"
                aria-pressed={viewMode === "grid"}
                aria-label="Grid view"
                onClick={() => { removeParam("view"); trackEvent("marketplace_view_mode_changed", { event_data: { view: "grid" } } as any); }}
                className={cn(
                  "h-10 sm:h-8 px-3 sm:px-2.5 rounded-md inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.16em] transition-colors",
                  viewMode === "grid"
                    ? "bg-[var(--gold-soft)] text-[var(--text)]"
                    : "text-[var(--text-2)] hover:text-[var(--text)]",
                )}
              >
                <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" /> <span className="hidden sm:inline">Grid</span>
              </button>
              <button
                type="button"
                aria-pressed={viewMode === "list"}
                aria-label="List view"
                onClick={() => { updateParam("view", "list"); trackEvent("marketplace_view_mode_changed", { event_data: { view: "list" } } as any); }}
                className={cn(
                  "h-10 sm:h-8 px-3 sm:px-2.5 rounded-md inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.16em] transition-colors",
                  viewMode === "list"
                    ? "bg-[var(--gold-soft)] text-[var(--text)]"
                    : "text-[var(--text-2)] hover:text-[var(--text)]",
                )}
              >
                <ListIcon className="w-3.5 h-3.5" aria-hidden="true" /> <span className="hidden sm:inline">List</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setFilterOpen((v) => !v)}
              aria-expanded={filterOpen}
              className="h-11 sm:h-9 px-3 rounded-lg reos-chip inline-flex items-center gap-1.5 text-[12px] shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" /> Filters
            </button>
            <select
              value={sort}
              onChange={(e) => updateParam("sort", e.target.value)}
              aria-label="Sort properties"
              className="reos-chip text-[12px] rounded-lg h-11 sm:h-9 px-3 bg-[var(--surface)] focus:outline-none min-w-0 flex-1 sm:flex-none"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.id} value={o.id} className="bg-[var(--surface)] text-[var(--text)]">
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {listingType === "rent" && <div className="mt-4"><RentalSearchFields value={rentalDraft} onChange={updateRental} /></div>}

        {filterOpen && (
          <div className="mt-3 reos-card p-4 sm:p-5 space-y-5">
            {/* Property Type */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="text-[10px] uppercase tracking-[0.22em] text-[var(--text-2)]">Property Type</div>
                {type !== "all" && (
                  <button
                    onClick={() => removeParam("type")}
                    className="text-[10px] uppercase tracking-[0.18em] text-[var(--text-3)] hover:reos-gold transition-colors inline-flex items-center gap-1"
                  >
                    <X className="w-3 h-3" /> Reset
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-8 gap-2">
                {PROPERTY_TYPE_OPTIONS.map(({ id, label, Icon }) => {
                  const active = type === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => (active && id !== "all" ? removeParam("type") : updateParam("type", id))}
                      className={cn(
                        "group relative min-h-[64px] rounded-xl border px-2 py-3 flex flex-col items-center justify-center gap-1.5",
                        "transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold)]/50",
                        active
                          ? "bg-[var(--gold-soft)] border-[var(--line-strong)] reos-gold shadow-[var(--shadow-soft)]"
                          : "border-[var(--line)] bg-[var(--surface-2)] text-[var(--text-2)] hover:border-[var(--line-strong)] hover:text-[var(--text)] hover:-translate-y-0.5"
                      )}
                    >
                      {active && (
                        <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[var(--gold)]/20 flex items-center justify-center">
                          <Check className="w-2.5 h-2.5" />
                        </span>
                      )}
                      <Icon className="w-4 h-4" />
                      <span className="text-[11px] tracking-[0.06em] capitalize leading-none">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              {/* Listing Type */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="text-[10px] uppercase tracking-[0.22em] text-[var(--text-2)]">Listing Type</div>
                  {listingType && (
                    <button
                      onClick={() => removeParam("listing_type")}
                      className="text-[10px] uppercase tracking-[0.18em] text-[var(--text-3)] hover:reos-gold transition-colors inline-flex items-center gap-1"
                    >
                      <X className="w-3 h-3" /> Reset
                    </button>
                  )}
                </div>
                <div
                  role="group"
                  aria-label="Listing type"
                  className="inline-flex w-full max-w-sm items-center rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-1"
                >
                  {LISTING_TYPES.map((l) => (
                    <button
                      key={l.id || "any"}
                      type="button"
                      aria-pressed={listingType === l.id}
                      onClick={() => updateParam("listing_type", l.id)}
                      className={cn(
                        "flex-1 min-h-[36px] rounded-lg text-[12px] tracking-[0.08em] transition-all duration-200",
                        listingType === l.id
                          ? "bg-[var(--gold-soft)] reos-gold shadow-[var(--shadow-soft)]"
                          : "text-[var(--text-2)] hover:text-[var(--text)]"
                      )}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Location */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="text-[10px] uppercase tracking-[0.22em] text-[var(--text-2)]">Location (state, city or area)</div>
                  {location && (
                    <button
                      onClick={() => { removeParam("location"); setLocationInput(""); }}
                      className="text-[10px] uppercase tracking-[0.18em] text-[var(--text-3)] hover:reos-gold transition-colors inline-flex items-center gap-1"
                    >
                      <X className="w-3 h-3" /> Reset
                    </button>
                  )}
                </div>
                <div className="relative">
                  <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-2)]" />
                  <input
                    value={locationInput}
                    onChange={(e) => setLocationInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        updateParam("location", locationInput.trim());
                      }
                    }}
                    onBlur={() => {
                      if (locationInput.trim() !== location) updateParam("location", locationInput.trim());
                    }}
                    placeholder="e.g. Bali, Canggu, Jakarta…"
                    aria-label="Filter by location"
                    list="astra-locations"
                    autoComplete="off"
                    className="w-full h-10 pl-10 pr-3 rounded-xl bg-[var(--surface-2)] border border-[var(--line)] focus:border-[var(--line-strong)] outline-none text-sm placeholder:text-[var(--text-2)] text-[var(--text)]"
                  />
                </div>
              </div>
            </div>

            {/* Price Range */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="text-[10px] uppercase tracking-[0.22em] text-[var(--text-2)]">{listingType === "rent" ? rentCopy.monthlyPrice : "Price Range"}</div>
                {priceRangeId && (
                  <button
                    onClick={() => removeParam("price")}
                    className="text-[10px] uppercase tracking-[0.18em] text-[var(--text-3)] hover:reos-gold transition-colors inline-flex items-center gap-1"
                  >
                    <X className="w-3 h-3" /> Reset
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {priceOptions.map((r) => (
                  <button
                    key={r.id || "any"}
                    type="button"
                    aria-pressed={priceRangeId === r.id}
                    onClick={() => updateParam("price", r.id)}
                    className={cn(
                      "min-h-[36px] px-4 rounded-full text-[12px] tracking-[0.06em] border transition-all duration-200 inline-flex items-center gap-1.5",
                      priceRangeId === r.id
                        ? "bg-[var(--gold-soft)] border-[var(--line-strong)] reos-gold shadow-[var(--shadow-soft)]"
                        : "border-[var(--line)] bg-[var(--surface-2)] text-[var(--text-2)] hover:border-[var(--line-strong)] hover:text-[var(--text)]"
                    )}
                  >
                    {priceRangeId === r.id && <Check className="w-3 h-3" />}
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Footer controls */}
            <div className="pt-4 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-3">
              <p className="text-[11px] text-[var(--text-3)] uppercase tracking-[0.18em]">
                {activeChips.length} active filter{activeChips.length === 1 ? "" : "s"}
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={clearAll}
                  className="h-9 px-4 rounded-lg reos-chip text-[12px] uppercase tracking-[0.16em] inline-flex items-center gap-1.5"
                >
                  <X className="w-3.5 h-3.5" /> Reset All
                </button>

                <button
                  onClick={() => setFilterOpen(false)}
                  className="h-9 px-4 rounded-lg reos-cta text-[12px] uppercase tracking-[0.16em]"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}
      </section>


      {/* Results grid */}
      <section className="mx-auto max-w-[1600px] px-6 pb-12">
        {results.some((listing) => listing.is_demo) && (
          <p role="status" className="mb-6 border border-[var(--line-strong)] bg-[var(--surface-2)] p-4 text-sm text-[var(--text)]">
            {t("propertyListings.demoNotice")}
          </p>
        )}
        {isLoading ? (
          <ResultsSkeleton count={pageSize} />
        ) : isError ? (
          <EmptyState
            title="We couldn't reach the collection right now"
            description="Please refresh in a moment. Your search is preserved."
          />
        ) : results.length === 0 ? (
          <EmptyState
            title={t(hasSearchFilters ? "propertyListings.noResults" : "propertyListings.noPublishedListings")}
            description={t(hasSearchFilters ? "propertyListings.tryDifferentSearch" : "propertyListings.noPublishedListingsDescription")}
            action={hasSearchFilters ? (
              <Button
                type="button"
                onClick={clearAll}
                className="min-h-11 px-5 reos-cta text-[13px] gap-1.5"
              >
                <X className="w-4 h-4" /> {t("propertyListings.clearSearch")}
              </Button>
            ) : undefined}
          />
        ) : (
          <>
            <div className="flex items-end justify-between mb-6">
              <p className="text-[12px] text-[var(--text-2)] uppercase tracking-[0.2em]">
                {results.length} villa{results.length === 1 ? "" : "s"}
                {hasNextPage && <span className="ml-1 opacity-60">· more below</span>}
              </p>
              <Link to="/wealth-advisor" className="text-[12px] reos-gold hover:underline inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Curate with AI
              </Link>
            </div>

            {viewMode === "list" ? (
              <VirtualizedList
                results={results}
                hasNextPage={!!hasNextPage}
                isFetchingNextPage={isFetchingNextPage}
                pageSize={pageSize}
              />
            ) : (
              <VirtualizedGrid
                results={results}
                hasNextPage={!!hasNextPage}
                isFetchingNextPage={isFetchingNextPage}
                pageSize={pageSize}
              />
            )}

            {/* Sentinel — triggers next page well before viewport bottom */}
            <div ref={sentinelRef} aria-hidden className="h-10 w-full" />

            {!hasNextPage && results.length > pageSize && (
              <p className="mt-8 text-center text-[11px] uppercase tracking-[0.22em] text-[var(--text-3)]">
                — End of collection —
              </p>
            )}
          </>
        )}
      </section>

      <MarketplaceDevOverlay
        pagesLoaded={data?.pages?.length ?? 0}
        rowsLoaded={results.length}
        pageSize={pageSize}
        hasNextPage={!!hasNextPage}
        isLoading={isLoading}
        isFetchingNextPage={isFetchingNextPage}
        filtersKey={filtersKey}
        fetchCountRef={fetchCountRef}
        inFlightPagesRef={inFlightPagesRef}
        sentinelTriggerCountRef={sentinelTriggerCountRef}
        duplicatesDetectedRef={duplicatesDetectedRef}
        duplicateRowsRef={duplicateRowsRef}
        seenIdsRef={seenIdsRef}
      />
    </ReosShell>
  );
}

/* -------------------------------------------------------- */
/* Virtualized grid — renders only visible rows via         */
/* @tanstack/react-virtual (window scroller).               */
/* -------------------------------------------------------- */

function VirtualizedGrid({
  results,
  hasNextPage,
  isFetchingNextPage,
  pageSize,
}: {
  results: Listing[];
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  pageSize: number;
}) {
  const columns = useGridColumns();

  const rows = useMemo<Listing[][]>(() => {
    const out: Listing[][] = [];
    for (let i = 0; i < results.length; i += columns) {
      out.push(results.slice(i, i + columns));
    }
    return out;
  }, [results, columns]);

  const parentRef = useRef<HTMLDivElement>(null);
  const [scrollMargin, setScrollMargin] = useState(0);

  useLayoutEffect(() => {
    const measure = () => {
      if (!parentRef.current) return;
      setScrollMargin(parentRef.current.getBoundingClientRect().top + window.scrollY);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [columns]);

  // Rough row height estimate — card image is aspect 4/5 + ~180px of info.
  // Actual size is measured after mount via measureElement, so this only
  // affects initial paint / overscan.
  const estimateSize = () => (columns === 1 ? 720 : columns === 2 ? 640 : 620);

  const rowVirtualizer = useWindowVirtualizer({
    count: rows.length,
    estimateSize,
    overscan: 3,
    scrollMargin,
    gap: 24,
  });

  const virtualRows = rowVirtualizer.getVirtualItems();
  const totalSize = rowVirtualizer.getTotalSize();

  const gridColsClass =
    columns === 1 ? "grid-cols-1" : columns === 2 ? "grid-cols-2" : "grid-cols-3";

  return (
    <div ref={parentRef} className="relative w-full" style={{ height: totalSize }}>
      {virtualRows.map((virtualRow) => {
        const row = rows[virtualRow.index];
        if (!row) return null;
        return (
          <div
            key={virtualRow.key}
            data-index={virtualRow.index}
            ref={rowVirtualizer.measureElement}
            className={cn("grid gap-5 md:gap-6 absolute left-0 right-0 top-0", gridColsClass)}
            style={{
              transform: `translateY(${virtualRow.start - scrollMargin}px)`,
            }}
          >
            {row.map((p, i) => (
              <VillaCard key={p.id} listing={p} index={virtualRow.index * columns + i} />
            ))}
          </div>
        );
      })}

      {isFetchingNextPage && (
        <div
          className={cn("grid gap-5 md:gap-6 absolute left-0 right-0 top-0", gridColsClass)}
          style={{ transform: `translateY(${totalSize}px)` }}
        >
          {Array.from({ length: Math.min(pageSize, columns * 2) }).map((_, i) => (
            <VillaCardSkeleton key={`skeleton-${i}`} />
          ))}
        </div>
      )}
    </div>
  );
}


/* -------------------------------------------------------- */
/* Subcomponents                                            */
/* -------------------------------------------------------- */

function RentalAvailabilityLabel({ listing }: { listing: Listing }) {
  const { language } = useTranslation();
  if (!listing.rentalAvailability) return null;
  const copy = availabilityCopy[language === 'id' ? 'id' : 'en'];
  return <p className={cn('text-xs leading-relaxed', listing.rentalAvailability === 'unavailable' ? 'text-destructive' : 'text-muted-foreground')}>
    {copy[listing.rentalAvailability]}
  </p>;
}

function VillaCard({ listing, index }: { listing: Listing; index: number }) {
  const img =
    listing.cover_image ||
    (Array.isArray(listing.image_urls) && listing.image_urls[0]) ||
    (Array.isArray(listing.images) && listing.images[0]) ||
    "/placeholder.svg";

  const priceNum = Number(listing.price_idr ?? listing.price ?? 0);
  const area = [listing.area ?? listing.location, listing.city].filter(Boolean).join(" · ") || "Location not provided";
  const score = listing.investment_score != null ? Math.round(Number(listing.investment_score)) : null;
  const roi = listing.roi_percentage != null ? Number(listing.roi_percentage) : null;
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, filter: "blur(4px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.55, delay: Math.min(index * 0.05, 0.3), ease: [0.22, 1, 0.36, 1] }}
    >
      <Link to={`${propertyPath(listing)}${listing.rentalSearch || ''}`} className="block group">
        <div className="reos-card overflow-hidden flex flex-col h-full transition-all duration-300 hover:border-[var(--line-strong)] hover:shadow-[0_24px_60px_-28px_rgba(198,166,107,0.25)]">
          <div className="relative aspect-[4/5] overflow-hidden bg-[var(--surface-2)]">
            {/* Skeleton shimmer — visible until image decodes. Sits behind the img so no flash. */}
            <div
              aria-hidden
              className={cn(
                "absolute inset-0 transition-opacity duration-500",
                imgLoaded ? "opacity-0" : "opacity-100",
              )}
              style={{
                background:
                  "linear-gradient(110deg, var(--surface-2) 20%, var(--surface-3, rgba(255,255,255,0.06)) 40%, var(--surface-2) 60%)",
                backgroundSize: "200% 100%",
                animation: "reos-shimmer 1.6s linear infinite",
              }}
            />
            <img
              src={imgError ? "/placeholder.svg" : img}
              alt={imgError || img === "/placeholder.svg" ? "Photo unavailable" : listing.title ?? "Property photo"}
              width={480}
              height={600}
              loading="lazy"
              decoding="async"
              onLoad={() => setImgLoaded(true)}
              onError={() => { setImgError(true); setImgLoaded(true); }}
              className={cn(
                "w-full h-full object-cover transition-[opacity,filter,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]",
                imgLoaded ? "opacity-100 blur-0" : "opacity-0 blur-md scale-[1.02]",
              )}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent pointer-events-none" />


            <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
              {listing.is_demo && (
                <span title="Sample listing for demonstration" className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.18em] bg-[var(--surface)] text-[var(--text)] border border-[var(--line-strong)]">
                  Demo
                </span>
              )}
              {listing.is_featured && (
                <span className="px-2.5 py-1 rounded-full text-[10px] uppercase tracking-[0.18em] bg-black/40 backdrop-blur reos-gold border border-[var(--line-strong)]">
                  Editor's Pick
                </span>
              )}
              {score != null && score >= 85 && (
                <span className="px-2.5 py-1 rounded-full text-[10px] uppercase tracking-[0.18em] bg-black/40 backdrop-blur text-[#7be0b3] border border-[#7be0b3]/30 inline-flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" /> {score}
                </span>
              )}
            </div>

            <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.22em] text-white/70">From</p>
                <p className="text-[22px] leading-none mt-1 text-white font-semibold truncate">
                  {formatPrice(priceNum)}
                </p>
              </div>
              <span className="w-9 h-9 grid place-items-center rounded-full bg-black/40 backdrop-blur border border-[var(--line-strong)] reos-gold opacity-0 group-hover:opacity-100 transition-opacity">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </div>
          </div>

          <div className="p-4 md:p-5 flex flex-col gap-3 flex-1">
            <RentalAvailabilityLabel listing={listing} />
            <h3 className="text-[18px] leading-tight tracking-tight text-[var(--text)] font-semibold line-clamp-1 group-hover:reos-gold transition-colors">
              {listing.title ?? "Untitled Villa"}
            </h3>
            <p className="text-[12px] text-[var(--text-2)] inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 reos-gold" /> {area}
            </p>

            <div className="mt-auto pt-3 border-t border-[var(--line)] flex items-center justify-between text-[11px] text-[var(--text-2)]">
              <div className="flex items-center gap-3">
                {listing.bedrooms != null && (
                  <span className="inline-flex items-center gap-1"><Bed aria-hidden="true" className="w-3.5 h-3.5" /> {listing.bedrooms}<span className="sr-only"> bedrooms</span></span>
                )}
                {listing.bathrooms != null && (
                  <span className="inline-flex items-center gap-1"><Bath aria-hidden="true" className="w-3.5 h-3.5" /> {listing.bathrooms}<span className="sr-only"> bathrooms</span></span>
                )}
                {listing.area_sqm != null && (
                  <span className="inline-flex items-center gap-1"><Maximize className="w-3.5 h-3.5" /> {listing.area_sqm}m²</span>
                )}
              </div>
              {roi != null && (
                <span className="reos-gold font-semibold">{roi.toFixed(1)}% ROI</span>
              )}
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

function VillaCardSkeleton() {
  return (
    <div className="reos-card overflow-hidden" aria-hidden>
      <div className="aspect-[4/5] bg-[var(--surface-2)] animate-pulse" />
      <div className="p-5 space-y-3">
        <div className="h-4 w-2/3 bg-[var(--surface-2)] rounded animate-pulse" />
        <div className="h-3 w-1/2 bg-[var(--surface-2)] rounded animate-pulse" />
        <div className="h-3 w-1/3 bg-[var(--surface-2)] rounded animate-pulse" />
      </div>
    </div>
  );
}

function ResultsSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <VillaCardSkeleton key={i} />
      ))}
    </div>
  );
}

function EmptyState({
  title, description, action,
}: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="reos-card p-12 md:p-20 text-center">
      <div className="w-14 h-14 mx-auto rounded-full bg-[var(--gold-soft)] grid place-items-center border border-[var(--line-strong)]">
        <SearchIcon className="w-5 h-5 reos-gold" />
      </div>
      <h3 className="text-[28px] mt-6 text-[var(--text)] font-semibold">{title}</h3>
      {description && <p className="mt-3 text-[13px] text-[var(--text-2)] max-w-md mx-auto leading-relaxed">{description}</p>}
      {action && <div className="mt-7 flex justify-center">{action}</div>}
    </div>
  );
}

/* -------------------------------------------------------- */
/* List view — one-column virtualized row layout, echoes    */
/* Immobiliare-style horizontal cards.                      */
/* -------------------------------------------------------- */

function VirtualizedList({
  results,
  isFetchingNextPage,
  pageSize,
}: {
  results: Listing[];
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  pageSize: number;
}) {
  const parentRef = useRef<HTMLDivElement>(null);
  const [scrollMargin, setScrollMargin] = useState(0);
  const [isNarrow, setIsNarrow] = useState<boolean>(
    typeof window !== "undefined" ? window.innerWidth < 640 : false,
  );

  useLayoutEffect(() => {
    const measure = () => {
      if (!parentRef.current) return;
      setScrollMargin(parentRef.current.getBoundingClientRect().top + window.scrollY);
      setIsNarrow(window.innerWidth < 640);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const estimateSize = () => (isNarrow ? 420 : 280);

  const rowVirtualizer = useWindowVirtualizer({
    count: results.length,
    estimateSize,
    overscan: 4,
    scrollMargin,
    gap: 16,
  });

  const virtualRows = rowVirtualizer.getVirtualItems();
  const totalSize = rowVirtualizer.getTotalSize();

  return (
    <div ref={parentRef} className="relative w-full" style={{ height: totalSize }}>
      {virtualRows.map((virtualRow) => {
        const listing = results[virtualRow.index];
        if (!listing) return null;
        return (
          <div
            key={virtualRow.key}
            data-index={virtualRow.index}
            ref={rowVirtualizer.measureElement}
            className="absolute left-0 right-0 top-0"
            style={{ transform: `translateY(${virtualRow.start - scrollMargin}px)` }}
          >
            <VillaCardList listing={listing} index={virtualRow.index} />
          </div>
        );
      })}

      {isFetchingNextPage && (
        <div
          className="absolute left-0 right-0 top-0 space-y-4"
          style={{ transform: `translateY(${totalSize}px)` }}
        >
          {Array.from({ length: Math.min(pageSize, 4) }).map((_, i) => (
            <VillaCardListSkeleton key={`list-skeleton-${i}`} />
          ))}
        </div>
      )}
    </div>
  );
}

function VillaCardList({ listing, index }: { listing: Listing; index: number }) {
  const img =
    listing.cover_image ||
    (Array.isArray(listing.image_urls) && listing.image_urls[0]) ||
    (Array.isArray(listing.images) && listing.images[0]) ||
    "/placeholder.svg";

  const priceNum = Number(listing.price_idr ?? listing.price ?? 0);
  const area = [listing.area ?? listing.location, listing.city].filter(Boolean).join(" · ") || "Location not provided";
  const score = listing.investment_score != null ? Math.round(Number(listing.investment_score)) : null;
  const roi = listing.roi_percentage != null ? Number(listing.roi_percentage) : null;
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12, filter: "blur(3px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.45, delay: Math.min(index * 0.03, 0.2), ease: [0.22, 1, 0.36, 1] }}
    >
      <Link to={`${propertyPath(listing)}${listing.rentalSearch || ''}`} className="block group">
        <article className="reos-card overflow-hidden flex flex-col sm:flex-row transition-all duration-300 hover:border-[var(--line-strong)] hover:shadow-[0_24px_60px_-28px_rgba(198,166,107,0.25)]">
          <div className="relative w-full sm:w-[220px] md:w-[240px] shrink-0 aspect-square overflow-hidden bg-[var(--surface-2)] sm:m-3 sm:rounded-xl">
            <div
              aria-hidden
              className={cn(
                "absolute inset-0 transition-opacity duration-500",
                imgLoaded ? "opacity-0" : "opacity-100",
              )}
              style={{
                background:
                  "linear-gradient(110deg, var(--surface-2) 20%, var(--surface-3, rgba(255,255,255,0.06)) 40%, var(--surface-2) 60%)",
                backgroundSize: "200% 100%",
                animation: "reos-shimmer 1.6s linear infinite",
              }}
            />
            <img
              src={imgError ? "/placeholder.svg" : img}
              alt={imgError || img === "/placeholder.svg" ? "Photo unavailable" : listing.title ?? "Property photo"}
              width={480}
              height={600}
              loading="lazy"
              decoding="async"
              onLoad={() => setImgLoaded(true)}
              onError={() => { setImgError(true); setImgLoaded(true); }}
              className={cn(
                "w-full h-full object-cover transition-[opacity,filter,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]",
                imgLoaded ? "opacity-100 blur-0" : "opacity-0 blur-md scale-[1.02]",
              )}
            />
            <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
              {listing.is_demo && (
                <span title="Sample listing for demonstration" className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.18em] bg-[var(--surface)] text-[var(--text)] border border-[var(--line-strong)]">
                  Demo
                </span>
              )}
              {listing.is_featured && (
                <span className="px-2.5 py-1 rounded-full text-[10px] uppercase tracking-[0.18em] bg-black/40 backdrop-blur reos-gold border border-[var(--line-strong)]">
                  Editor's Pick
                </span>
              )}
              {score != null && score >= 85 && (
                <span className="px-2.5 py-1 rounded-full text-[10px] uppercase tracking-[0.18em] bg-black/40 backdrop-blur text-[#7be0b3] border border-[#7be0b3]/30 inline-flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" /> {score}
                </span>
              )}
            </div>
          </div>

          <div className="flex-1 min-w-0 p-5 md:p-6 flex flex-col gap-3">
            <RentalAvailabilityLabel listing={listing} />
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.22em] text-[var(--text-3)] mb-1">From</p>
                <p className="text-[24px] md:text-[26px] leading-none font-semibold text-[var(--text)] truncate">
                  {formatPrice(priceNum)}
                </p>
              </div>
              <span className="w-10 h-10 grid place-items-center rounded-full border border-[var(--line-strong)] reos-gold shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </div>

            <h3 className="text-[18px] md:text-[19px] leading-tight tracking-tight text-[var(--text)] font-semibold line-clamp-1 group-hover:reos-gold transition-colors">
              {listing.title ?? "Untitled Villa"}
            </h3>
            <p className="text-[12px] text-[var(--text-2)] inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 reos-gold" /> {area}
            </p>

            <div className="mt-auto pt-4 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-3 text-[12px] text-[var(--text-2)]">
              <div className="flex items-center gap-4">
                {listing.bedrooms != null && (
                  <span className="inline-flex items-center gap-1.5"><Bed className="w-4 h-4" /> {listing.bedrooms} rooms</span>
                )}
                {listing.bathrooms != null && (
                  <span className="inline-flex items-center gap-1.5"><Bath className="w-4 h-4" /> {listing.bathrooms} bath</span>
                )}
                {listing.area_sqm != null && (
                  <span className="inline-flex items-center gap-1.5"><Maximize className="w-4 h-4" /> {listing.area_sqm} m²</span>
                )}
              </div>
              {roi != null && (
                <span className="reos-gold font-semibold">{roi.toFixed(1)}% ROI</span>
              )}
            </div>
          </div>
        </article>
      </Link>
    </motion.div>
  );
}

function VillaCardListSkeleton() {
  return (
    <div className="reos-card overflow-hidden flex flex-col sm:flex-row" aria-hidden>
      <div className="w-full sm:w-[220px] md:w-[240px] shrink-0 aspect-square bg-[var(--surface-2)] animate-pulse sm:m-3 sm:rounded-xl" />
      <div className="flex-1 p-5 md:p-6 space-y-3">
        <div className="h-6 w-1/3 bg-[var(--surface-2)] rounded animate-pulse" />
        <div className="h-4 w-2/3 bg-[var(--surface-2)] rounded animate-pulse" />
        <div className="h-3 w-1/2 bg-[var(--surface-2)] rounded animate-pulse" />
        <div className="h-3 w-1/3 bg-[var(--surface-2)] rounded animate-pulse" />
      </div>
    </div>
  );
}
