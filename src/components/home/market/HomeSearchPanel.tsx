import { useId, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, ChevronDown, Building2, BedDouble, Ruler, Banknote, RotateCcw, Check, Home, CalendarDays, Layers } from "lucide-react";
import { useTranslation } from "@/i18n/useTranslation";
import { LocationCombobox } from "./LocationCombobox";
import { RentalSearchFields } from "./RentalSearchFields";
import { emptyRentalSearch, rentalCopy, rentalDates, type RentalSearch } from "@/lib/rentalSearch";
import { BEDROOM_OPTIONS, PROPERTY_TYPES, PROPERTY_TYPE_GROUPS, buildPropertySearchUrl, priceRangesFor, type SearchTab } from "@/lib/propertySearch";

function FilterControl({ label, value, icon, open, onOpenChange, children, onReset, resetLabel, doneLabel }: {
  label: string; value: string; icon: ReactNode; open: boolean; onOpenChange: (open: boolean) => void;
  children: ReactNode; onReset: () => void; resetLabel: string; doneLabel: string;
}) {
  const id = useId();
  return <div className="min-w-0">
    <span id={id} className="mk-label">{label}</span>
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" aria-labelledby={id} aria-describedby={`${id}-value`} className="h-12 w-full justify-start gap-2 border-input bg-background px-3 font-normal text-foreground">
          {icon}<span id={`${id}-value`} className="min-w-0 flex-1 line-clamp-2 break-words text-left text-sm leading-tight">{value}</span><ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" collisionPadding={16} aria-label={label}
        onOpenAutoFocus={e => { e.preventDefault(); const node = e.target as HTMLElement; requestAnimationFrame(() => node.querySelector<HTMLElement>('input, [role="tab"], button')?.focus()); }}
        onCloseAutoFocus={undefined}
        className="w-80 max-w-[calc(100vw-2rem)] max-h-[var(--radix-popover-content-available-height)] overflow-y-auto rounded-lg border border-border bg-popover p-4 text-popover-foreground shadow-lg">
        <h3 className="mb-3 text-sm font-semibold">{label}</h3>
        {children}
        <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
          <Button type="button" variant="ghost" className="min-h-11 gap-2" onClick={onReset}><RotateCcw className="h-4 w-4" aria-hidden="true" />{resetLabel}</Button>
          <Button type="button" className="min-h-11 gap-2" onClick={() => onOpenChange(false)}><Check className="h-4 w-4" aria-hidden="true" />{doneLabel}</Button>
        </div>
      </PopoverContent>
    </Popover>
  </div>;
}

export function HomeSearchPanel() {
  const { t, language } = useTranslation();
  const navigate = useNavigate();
  const [tab, setTab] = useState<SearchTab>("buy");
  const [location, setLocation] = useState("");
  const [type, setType] = useState("");
  const [group, setGroup] = useState("homes");
  const [price, setPrice] = useState("");
  const [beds, setBeds] = useState("");
  const [baths, setBaths] = useState("");
  const [areaKind, setAreaKind] = useState<"building" | "land">("building");
  const [areaMin, setAreaMin] = useState("");
  const [areaMax, setAreaMax] = useState("");
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");
  const [open, setOpen] = useState("");
  const [rental, setRental] = useState<RentalSearch>({ ...emptyRentalSearch, period: "monthly" });
  const rentCopy = rentalCopy[language === "id" ? "id" : "en"];
  const tr = (key: string) => t(`marketHome.search.${key}`);
  const resetPrice = () => { setPrice(""); setPriceMin(""); setPriceMax(""); };
  const reset = () => {
    setLocation(""); setType(""); setGroup("homes"); resetPrice(); setBeds(""); setBaths("");
    setAreaKind("building"); setAreaMin(""); setAreaMax(""); setOpen("");
    setRental({ ...emptyRentalSearch });
  };
  const changeTab = (next: SearchTab) => {
    if ((next === "rent") !== (tab === "rent")) resetPrice();
    setTab(next);
  };
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (tab === "rent" && rental.period && !rentalDates(rental)) return;
    navigate(buildPropertySearchUrl({ tab, location, type, price, beds, baths, areaKind, areaMin, areaMax, priceMin, priceMax, rental }));
  };
  const priceOptions = priceRangesFor(tab === "rent" ? "rent" : "sale");
  const selectedPrice = priceOptions.find(option => option.id === price);
  const rangeLabel = (min: string, max: string, unit: string) =>
    `${min ? Number(min).toLocaleString("id-ID") : "0"} – ${max ? Number(max).toLocaleString("id-ID") : "∞"} ${unit}`;
  const common = (name: string, onReset: () => void) => ({
    open: open === name, onOpenChange: (next: boolean) => setOpen(next ? name : ""), onReset,
    resetLabel: tr("reset"), doneLabel: tr("done"),
  });
  const numericRange = (prefix: string, min: string, max: string, setMin: (v: string) => void, setMax: (v: string) => void, unit: string) =>
    <div className="grid grid-cols-2 gap-3">
      {(["min", "max"] as const).map((bound, i) => <div key={bound}>
        <label className="mb-1.5 block text-xs text-muted-foreground" htmlFor={`home-${prefix}-${bound}`}>{tr(bound === "min" ? "minimum" : "maximum")} ({unit})</label>
        <Input id={`home-${prefix}-${bound}`} type="number" min="0" step={prefix === "price" ? "100000" : "1"} inputMode="decimal" placeholder={tr("anyBeds")} className="h-11"
          value={i === 0 ? min : max} onChange={e => (i === 0 ? setMin : setMax)(e.target.value)} />
      </div>)}
    </div>;
  const tabIcons = { buy: Home, rent: CalendarDays, new: Layers } as const;
  return <form onSubmit={submit} aria-label={tr("label")} className="mk-search">
    {/* Floating tab strip sits on the photo above the form card (brand reference). */}
    <Tabs value={tab} onValueChange={value => { if (value === "buy" || value === "rent" || value === "new") changeTab(value); }}>
      <TabsList aria-label={tr("tabsLabel")} className="flex sm:inline-flex h-auto w-full justify-start gap-1 rounded-b-none rounded-t-2xl border border-b-0 border-border bg-card p-1.5 sm:w-auto sm:p-2">
        {(["buy", "rent", "new"] as const).map(value => { const Icon = tabIcons[value]; return <TabsTrigger key={value} value={value} className="min-h-11 flex-1 gap-2 rounded-xl px-3 text-sm font-semibold text-foreground sm:flex-none sm:px-6 sm:text-[15px] data-[state=active]:bg-primary/15 data-[state=active]:text-primary-strong data-[state=active]:shadow-none data-[state=active]:ring-0"><Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />{tr(value === "buy" ? "tabBuy" : value === "rent" ? "tabRent" : "tabNew")}</TabsTrigger>; })}
      </TabsList>
    </Tabs>
    <div className="rounded-2xl rounded-tl-none border border-border bg-card p-3 text-card-foreground shadow-[var(--shadow-popover)] sm:rounded-tr-2xl sm:p-4 lg:p-5">
      <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(170px,auto)] lg:gap-4">
        <LocationCombobox value={location} onChange={setLocation} label={tr("location")} placeholder={tr("locationPlaceholder")} suggestionsLabel={tr("suggestions")} clearLabel={tr("clearLocation")} />
          <FilterControl {...common("type", () => setType(""))} label={tr("type")} value={type ? t(`marketHome.types.${type}`) : tr("anyType")} icon={<Building2 className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />}>
            <Tabs value={group} onValueChange={setGroup}>
              <TabsList className="mb-3 grid h-12 w-full grid-cols-3 p-0.5">
                {PROPERTY_TYPE_GROUPS.map(item => <TabsTrigger key={item.id} value={item.id} className="min-h-11 px-2 text-xs">{tr(item.id === "land" ? "plots" : item.id)}</TabsTrigger>)}
              </TabsList>
              {PROPERTY_TYPE_GROUPS.map(item => <TabsContent key={item.id} value={item.id} className="grid grid-cols-2 gap-2">
                {PROPERTY_TYPES.filter(option => (item.types as readonly string[]).includes(option.id)).map(option =>
                  <Button type="button" key={option.id} variant="outline" aria-pressed={type === option.id} className="min-h-11 h-auto whitespace-normal px-2 py-2 text-sm" onClick={() => { setType(option.id); if (option.id === "land") setAreaKind("land"); }}>{t(`marketHome.types.${option.id}`, option.label)}</Button>)}
              </TabsContent>)}
            </Tabs>
          </FilterControl>
          <FilterControl {...common("price", resetPrice)} label={tab === "rent" ? rentCopy.monthlyPrice : tr("price")} value={priceMin || priceMax ? `Rp ${rangeLabel(priceMin, priceMax, "")}` : selectedPrice ? t(`marketHome.prices.${selectedPrice.id}`, selectedPrice.label) : tr("anyPrice")} icon={<Banknote className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />}>
            <label htmlFor="home-price-preset" className="mb-1.5 block text-xs text-muted-foreground">{tr("priceOptions")}</label>
            <select id="home-price-preset" className="mb-4 h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" value={price} onChange={e => { setPrice(e.target.value); setPriceMin(""); setPriceMax(""); }}>
              <option value="">{tr("anyPrice")}</option>{priceOptions.map(option => <option key={option.id} value={option.id}>{t(`marketHome.prices.${option.id}`, option.label)}</option>)}
            </select>
            {numericRange("price", priceMin, priceMax, value => { setPriceMin(value); setPrice(""); }, value => { setPriceMax(value); setPrice(""); }, "Rp")}
          </FilterControl>
        <Button type="submit" className="mk-focus h-12 w-full gap-2 px-8 text-[15px] font-semibold reos-cta sm:col-span-2 lg:col-span-1"><Search className="h-5 w-5" aria-hidden="true" />{tr("submit")}</Button>
      </div>
      <div className="mt-3 grid grid-cols-1 items-end gap-3 border-t border-border pt-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,280px)_minmax(0,280px)_1fr]">
          <FilterControl {...common("area", () => { setAreaMin(""); setAreaMax(""); })} label={tr("area")} value={areaMin || areaMax ? `${tr(`${areaKind}Area`)} · ${rangeLabel(areaMin, areaMax, "m²")}` : tr("anyArea")} icon={<Ruler className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />}>
            <div className="mb-4 grid grid-cols-2 gap-2">{(["building", "land"] as const).map(kind => <Button type="button" key={kind} variant="outline" aria-pressed={areaKind === kind} className="min-h-11 px-2 text-xs" onClick={() => setAreaKind(kind)}>{tr(`${kind}Area`)}</Button>)}</div>
            {numericRange("area", areaMin, areaMax, setAreaMin, setAreaMax, "m²")}
          </FilterControl>
          <FilterControl {...common("rooms", () => { setBeds(""); setBaths(""); })} label={tr("rooms")} value={beds || baths ? `${beds || "0"}+ ${tr("beds")} · ${baths || "0"}+ ${tr("baths")}` : tr("anyRooms")} icon={<BedDouble className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />}>
            {([{ label: tr("beds"), value: beds, set: setBeds }, { label: tr("baths"), value: baths, set: setBaths }]).map(room => <fieldset key={room.label} className="mb-4 last:mb-0">
              <legend className="mb-2 text-xs font-medium">{room.label} · {tr("minimum")}</legend>
              <div className="grid grid-cols-3 gap-2">{["", ...BEDROOM_OPTIONS.map(String)].map(value => <Button type="button" key={value} variant="outline" aria-pressed={room.value === value} className="min-h-11" onClick={() => room.set(value)}>{value ? `${value}+` : tr("anyBeds")}</Button>)}</div>
            </fieldset>)}
          </FilterControl>
        <div className="flex justify-end"><Button type="button" variant="ghost" className="min-h-11 gap-2 text-xs text-muted-foreground" onClick={reset}><RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />{tr("clearAll")}</Button></div>
      </div>
      {tab === "rent" && <div className="mt-4"><RentalSearchFields value={rental} onChange={setRental} /></div>}
    </div>
  </form>;
}
