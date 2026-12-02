import { describe, it, expect, vi, beforeEach } from 'vitest';
const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc } }));
import { fetchRentalAvailability, rentalRangesOverlap, rentalRequestDates, rentalDetailSearch } from '../rentalAvailability';
import { emptyRentalSearch, readRentalSearch } from '../rentalSearch';

describe('booking-backed rental dates', () => {
  beforeEach(() => rpc.mockReset());
  it('sends one monthly duration and its calculated end date to the booking record', () => {
    expect(rentalRequestDates({ ...emptyRentalSearch, period: 'monthly', duration: '1', start: '2027-01-31' }))
      .toEqual({ rental_period: 'monthly', rental_duration: 1, check_in_date: '2027-01-31', check_out_date: '2027-02-28', total_days: 28 });
  });
  it('sends a yearly duration as one year with the actual calendar end', () => {
    expect(rentalRequestDates({ ...emptyRentalSearch, period: 'yearly', duration: '1', start: '2028-02-29' }))
      .toEqual({ rental_period: 'yearly', rental_duration: 1, check_in_date: '2028-02-29', check_out_date: '2029-02-28', total_days: 365 });
  });
  it('does not create a request without a start or a valid duration', () => {
    expect(rentalRequestDates({ ...emptyRentalSearch, period: 'monthly' })).toBeNull();
    expect(rentalRequestDates({ ...emptyRentalSearch, period: 'monthly', duration: '0', start: '2027-01-01' })).toBeNull();
  });
  it('preserves rental term and dates in detail links and discards forged end dates', () => {
    const rental = readRentalSearch(new URLSearchParams('rental_period=yearly&rental_duration=1&rental_start=2027-01-01&rental_end=2000-01-01'));
    const query = new URLSearchParams(rentalDetailSearch(rental).slice(1));
    expect(query.get('rental_end')).toBe('2028-01-01');
    expect(query.get('rental_duration')).toBe('1');
  });
  it('blocks overlapping confirmed stays but permits arrival on checkout day', () => {
    expect(rentalRangesOverlap('2027-01-15', '2027-02-15', '2027-01-01', '2027-02-01')).toBe(true);
    expect(rentalRangesOverlap('2027-02-01', '2027-03-01', '2027-01-01', '2027-02-01')).toBe(false);
  });
  it('reads actual availability and never treats a missing listing as available', async () => {
    rpc.mockResolvedValue({ data: [{ property_id: 'booked', available: false }, { property_id: 'open', available: true }], error: null });
    const result = await fetchRentalAvailability(['booked', 'open', 'private'], '2027-01-01', '2027-02-01');
    expect(result.get('booked')).toBe(false);
    expect(result.get('open')).toBe(true);
    expect(result.has('private')).toBe(false);
    expect(rpc).toHaveBeenCalledWith('check_rental_availability', { _property_ids: ['booked', 'open', 'private'], _start: '2027-01-01', _end: '2027-02-01' });
  });
  it('fails closed when the availability service fails', async () => {
    rpc.mockResolvedValue({ data: null, error: new Error('Unavailable') });
    await expect(fetchRentalAvailability(['listing'], '2027-01-01', '2027-02-01')).rejects.toThrow('Unavailable');
  });
  it('bounds each availability call to fifty listings', async () => {
    rpc.mockResolvedValue({ data: [], error: null });
    await fetchRentalAvailability(Array.from({ length: 51 }, (_, i) => String(i)), '2027-01-01', '2027-02-01');
    expect(rpc.mock.calls.map(call => call[1]._property_ids.length)).toEqual([50, 1]);
  });
});