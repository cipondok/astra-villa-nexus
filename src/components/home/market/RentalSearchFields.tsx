import { useId } from "react";
import { CalendarDays, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useTranslation } from "@/i18n/useTranslation";
import { emptyRentalSearch, rentalCopy, rentalDates, type RentalSearch } from "@/lib/rentalSearch";

export function RentalSearchFields({ value, onChange, booking = false }: { value: RentalSearch; onChange: (value: RentalSearch) => void; booking?: boolean }) {
  const { language } = useTranslation();
  const copy = rentalCopy[language === "id" ? "id" : "en"];
  const id = useId();
  const dates = rentalDates(value);
  const set = (next: Partial<RentalSearch>) => onChange({ ...value, ...next });
  return <fieldset className="min-w-0 border-t border-border pt-4">
    <legend className="flex items-center gap-2 px-1 text-sm font-semibold text-foreground"><CalendarDays className="size-4 text-primary-strong" aria-hidden="true" />{copy.title}</legend>
    <div className={`mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2 ${booking ? '' : 'lg:grid-cols-4'}`}>
      <div><span id={`${id}-period`} className="mb-1.5 block text-xs text-muted-foreground">{copy.period}</span>
        <div role="group" aria-labelledby={`${id}-period`} className="grid grid-cols-2 gap-2">
          {(["monthly", "yearly"] as const).map(period => <Button key={period} type="button" variant="outline" className="min-h-11 px-2" aria-pressed={value.period === period} onClick={() => set({ period })}>{copy[period]}</Button>)}
        </div>
      </div>
      <div><label htmlFor={`${id}-duration`} className="mb-1.5 block text-xs text-muted-foreground">{copy.duration} ({value.period === "yearly" ? copy.years : copy.months})</label>
        <Input id={`${id}-duration`} type="number" min="1" step="1" required={Boolean(value.period)} disabled={!value.period} value={value.duration} className="h-11" onChange={e => set({ duration: e.target.value })} aria-invalid={Boolean(value.period && !dates)} />
      </div>
      <div><label htmlFor={`${id}-start`} className="mb-1.5 block text-xs text-muted-foreground">{copy.start}</label>
        <Input id={`${id}-start`} type="date" required={booking} min={booking ? new Date().toLocaleDateString('en-CA') : undefined} value={value.start} className="h-11" onChange={e => set({ start: e.target.value, period: value.period || "monthly" })} />
      </div>
      <div><label htmlFor={`${id}-end`} className="mb-1.5 block text-xs text-muted-foreground">{copy.end}</label>
        <Input id={`${id}-end`} type="date" readOnly value={dates?.end || ""} className="h-11 bg-muted/30" />
      </div>
    </div>
    <div aria-live="polite" className="mt-2 min-h-5 text-xs text-muted-foreground">
      {dates ? <><span className="font-medium text-foreground">{dates.months} {copy.months}</span>{dates.end && <> · {new Date(`${value.start}T12:00:00`).toLocaleDateString(language === "id" ? "id-ID" : "en-GB")} – {new Date(`${dates.end}T12:00:00`).toLocaleDateString(language === "id" ? "id-ID" : "en-GB")}</>}</> : value.period ? <span className="text-destructive">{copy.invalid}</span> : null}
    </div>
    {!booking && <div className="mt-3 grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div><label htmlFor={`${id}-furnishing`} className="mb-1.5 block text-xs text-muted-foreground">{copy.furnishing}</label>
        <select id={`${id}-furnishing`} value={value.furnishing} onChange={e => { const furnishing = e.target.value; if (furnishing === "" || furnishing === "fully_furnished" || furnishing === "semi_furnished" || furnishing === "unfurnished") set({ furnishing }); }} className="h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <option value="">{copy.any}</option>{(["fully_furnished", "semi_furnished", "unfurnished"] as const).map(option => <option key={option} value={option}>{copy[option]}</option>)}
        </select>
      </div>
      {(["parking", "onlineBooking"] as const).map(key => <label key={key} htmlFor={`${id}-${key}`} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-foreground"><Checkbox id={`${id}-${key}`} checked={value[key]} onCheckedChange={checked => set({ [key]: checked === true })} />{copy[key]}</label>)}
      <Button type="button" variant="ghost" className="min-h-11 gap-2 text-xs text-muted-foreground" onClick={() => onChange({ ...emptyRentalSearch })}><RotateCcw className="size-3.5" aria-hidden="true" />{copy.reset}</Button>
    </div>}
    {value.start && <p className="mt-2 text-xs text-muted-foreground">{copy.availability}</p>}
  </fieldset>;
}