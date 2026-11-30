import { useId, useMemo, useRef, useState } from "react";
import { MapPin, X, ChevronDown } from "lucide-react";
import { matchLocations } from "@/data/locationSuggestions";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface Props {
  value: string; onChange: (value: string) => void; label: string; placeholder: string;
  suggestionsLabel: string; clearLabel: string;
}

export function LocationCombobox({ value, onChange, label, placeholder, suggestionsLabel, clearLabel }: Props) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const options = useMemo(() => matchLocations(value), [value]);
  const choose = (name: string) => { onChange(name); setOpen(false); setActive(-1); };
  return <div className="min-w-0">
    <span id={`${id}-label`} className="mk-label">{label}</span>
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" aria-labelledby={`${id}-label`} aria-describedby={`${id}-value`} className="h-12 w-full justify-start gap-2 border-input bg-background px-3 font-normal text-foreground">
          <MapPin className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" /><span id={`${id}-value`} className="min-w-0 flex-1 truncate text-left">{value || placeholder}</span><ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" collisionPadding={16} aria-label={suggestionsLabel} className="w-80 max-w-[calc(100vw-2rem)] max-h-[var(--radix-popover-content-available-height)] overflow-y-auto rounded-lg border border-border bg-popover p-3 text-popover-foreground shadow-lg"
        onOpenAutoFocus={event => { event.preventDefault(); inputRef.current?.focus(); }} onCloseAutoFocus={undefined}>
        <div className="relative mb-2">
          <Input ref={inputRef} id={`${id}-input`} role="combobox" aria-label={label} aria-autocomplete="list" aria-expanded={open && options.length > 0} aria-controls={`${id}-list`}
            aria-activedescendant={active >= 0 && options[active] ? `${id}-${active}` : undefined}
            autoComplete="off" placeholder={placeholder} value={value} className="h-12 pr-12"
            onChange={event => { onChange(event.target.value); setActive(-1); }}
            onKeyDown={event => {
              if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault(); setActive(index => {
                  if (!options.length) return -1;
                  if (index < 0) return event.key === "ArrowDown" ? 0 : options.length - 1;
                  return (index + (event.key === "ArrowDown" ? 1 : options.length - 1)) % options.length;
                });
              } else if (event.key === "Enter") { event.preventDefault(); if (active >= 0 && options[active]) choose(options[active]); else setOpen(false); }
            }} />
          {value && <Button type="button" variant="ghost" size="icon" aria-label={clearLabel} className="absolute right-0 top-0 h-12 w-11" onClick={() => { onChange(""); setActive(-1); inputRef.current?.focus(); }}><X className="h-4 w-4" aria-hidden="true" /></Button>}
        </div>
        <ul id={`${id}-list`} role="listbox" aria-label={suggestionsLabel} className="max-h-60 overflow-y-auto">
          {options.map((name, index) => <li key={name} id={`${id}-${index}`} role="option" aria-selected={active === index}>
            <Button type="button" variant={active === index ? "secondary" : "ghost"} className="min-h-11 w-full justify-start gap-2 font-normal" tabIndex={-1}
              onMouseDown={event => event.preventDefault()} onClick={() => choose(name)} onMouseEnter={() => setActive(index)}><MapPin className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />{name}</Button>
          </li>)}
        </ul>
      </PopoverContent>
    </Popover>
  </div>;
}
