import { supabase } from "@/integrations/supabase/client";
import { rentalDates, writeRentalSearch, type RentalSearch } from "./rentalSearch";

/** Only confirmed/completed stays block dates; checkout is exclusive. */
export function rentalRangesOverlap(start: string, end: string, bookedStart: string, bookedEnd: string) {
  return start < bookedEnd && end > bookedStart;
}

export function rentalRequestDates(rental: RentalSearch) {
  const dates = rentalDates(rental);
  if (!rental.period || !rental.start || !dates?.end || !dates.days) return null;
  return { rental_period: rental.period, rental_duration: Number(rental.duration), check_in_date: rental.start,
    check_out_date: dates.end, total_days: dates.days };
}

export function rentalDetailSearch(rental: RentalSearch) {
  const params = new URLSearchParams();
  writeRentalSearch(params, rental);
  return params.size ? `?${params}` : "";
}

/** Bounded, privacy-safe lookup: missing rows mean not bookable, never available. */
export async function fetchRentalAvailability(ids: string[], start: string, end: string) {
  const availability = new Map<string, boolean>();
  for (let offset = 0; offset < ids.length; offset += 50) {
    const { data, error } = await supabase.rpc("check_rental_availability", {
      _property_ids: ids.slice(offset, offset + 50), _start: start, _end: end,
    });
    if (error) throw error;
    for (const row of data ?? []) availability.set(row.property_id, row.available);
  }
  return availability;
}

export const availabilityCopy = {
  id: { checking: "Memeriksa tanggal…", available: "Tidak ada bentrok tercatat · menunggu konfirmasi pemilik", unavailable: "Tanggal tidak tersedia", unknown: "Ketersediaan belum dapat diverifikasi", pending: "Menunggu konfirmasi pemilik", confirmed: "Dikonfirmasi pemilik", error: "Gagal memeriksa ketersediaan. Coba lagi.", retry: "Coba lagi" },
  en: { checking: "Checking dates…", available: "No recorded conflicts · owner confirmation required", unavailable: "Dates unavailable", unknown: "Availability could not be verified", pending: "Awaiting owner confirmation", confirmed: "Confirmed by owner", error: "Could not check availability. Please retry.", retry: "Retry" },
};