import { addMonths, differenceInCalendarDays, format, isValid, parseISO } from "date-fns";

export type RentalPeriod = "monthly" | "yearly";
export type Furnishing = "" | "fully_furnished" | "semi_furnished" | "unfurnished";
export interface RentalSearch {
  period: RentalPeriod | "";
  duration: string;
  start: string;
  furnishing: Furnishing;
  parking: boolean;
  onlineBooking: boolean;
}
export const emptyRentalSearch: RentalSearch = { period: "", duration: "1", start: "", furnishing: "", parking: false, onlineBooking: false };
export const RENTAL_QUERY_KEYS = ["rental_period", "rental_duration", "rental_start", "rental_end", "furnishing", "parking", "online_booking"];

export function rentalDates(rental: Pick<RentalSearch, "period" | "duration" | "start">) {
  const count = Number(rental.duration);
  if (!rental.period || !Number.isSafeInteger(count) || count < 1) return null;
  const months = count * (rental.period === "yearly" ? 12 : 1);
  if (!rental.start) return { months, end: "", days: undefined };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(rental.start)) return null;
  const start = parseISO(rental.start);
  if (!isValid(start) || format(start, "yyyy-MM-dd") !== rental.start) return null;
  const end = addMonths(start, months);
  if (!isValid(end) || end.getFullYear() > 9999) return null;
  return { months, end: format(end, "yyyy-MM-dd"), days: differenceInCalendarDays(end, start) };
}

export function readRentalSearch(params: URLSearchParams): RentalSearch {
  const period = params.get("rental_period");
  const furnishing = params.get("furnishing");
  return {
    period: period === "monthly" || period === "yearly" ? period : "",
    duration: params.get("rental_duration") || "1",
    start: params.get("rental_start") || "",
    furnishing: furnishing === "fully_furnished" || furnishing === "semi_furnished" || furnishing === "unfurnished" ? furnishing : "",
    parking: params.get("parking") === "1",
    onlineBooking: params.get("online_booking") === "1",
  };
}

export function writeRentalSearch(params: URLSearchParams, rental: RentalSearch) {
  RENTAL_QUERY_KEYS.forEach(key => params.delete(key));
  const dates = rentalDates(rental);
  if (rental.period && dates) {
    params.set("rental_period", rental.period);
    params.set("rental_duration", rental.duration);
    if (rental.start && dates.end) { params.set("rental_start", rental.start); params.set("rental_end", dates.end); }
  }
  if (rental.furnishing) params.set("furnishing", rental.furnishing);
  if (rental.parking) params.set("parking", "1");
  if (rental.onlineBooking) params.set("online_booking", "1");
}

/** Support legacy furnishing spellings without rewriting existing listings. */
export function rentalListingFilters(rental: RentalSearch) {
  const furnishings: Record<Exclude<Furnishing, "">, string[]> = {
    fully_furnished: ["fully_furnished", "fully-furnished", "furnished"],
    semi_furnished: ["semi_furnished", "semi-furnished"],
    unfurnished: ["unfurnished"],
  };
  return { period: rental.period, minimumDays: rentalDates(rental)?.days,
    furnishing: rental.furnishing ? furnishings[rental.furnishing] : [],
    parking: rental.parking, onlineBooking: rental.onlineBooking };
}

export const rentalCopy = {
  en: { title: "Rental preferences", period: "Rental term", monthly: "Monthly", yearly: "Yearly", any: "Any", duration: "Duration", months: "months", years: "years", start: "Start date", end: "Calculated end date", furnishing: "Furnishing", fully_furnished: "Fully furnished", semi_furnished: "Semi furnished", unfurnished: "Unfurnished", parking: "Parking / garage", onlineBooking: "Online booking", availability: "Requested dates · availability subject to owner confirmation", invalid: "Enter a whole duration of at least 1.", monthlyPrice: "Monthly rent (Rp)", reset: "Reset rental filters" },
  id: { title: "Preferensi sewa", period: "Periode sewa", monthly: "Bulanan", yearly: "Tahunan", any: "Semua", duration: "Durasi", months: "bulan", years: "tahun", start: "Tanggal mulai", end: "Tanggal selesai otomatis", furnishing: "Perabotan", fully_furnished: "Berperabot lengkap", semi_furnished: "Semi berperabot", unfurnished: "Tanpa perabot", parking: "Parkir / garasi", onlineBooking: "Pemesanan online", availability: "Tanggal yang diminta · ketersediaan dikonfirmasi pemilik", invalid: "Masukkan durasi bulat minimal 1.", monthlyPrice: "Harga sewa bulanan (Rp)", reset: "Reset filter sewa" },
};