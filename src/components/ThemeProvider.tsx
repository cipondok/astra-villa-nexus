import { createContext, useContext, useEffect, useState, useCallback } from "react";

/** Locked ASTRA palettes; legacy names remain compatible with existing pages. */
export type AstraTheme = "astra-black-gold" | "astra-pearl-white";
export type ThemePreference = AstraTheme | "dark" | "light" | "system";
export type Theme = "dark" | "light";
type ThemeProviderProps = { children: React.ReactNode; defaultTheme?: ThemePreference; storageKey?: string };
type ThemeProviderState = {
  theme: Theme;
  astraTheme: AstraTheme;
  preference: ThemePreference;
  setTheme: (theme: ThemePreference) => void;
  toggleTheme: () => void;
};
const STORAGE_KEY_DEFAULT = "astra-villa-theme";
function normalize(value: string | null | undefined): AstraTheme | "system" {
  if (value === "astra-black-gold" || value === "dark") return "astra-black-gold";
  if (value === "astra-pearl-white" || value === "light") return "astra-pearl-white";
  return "system";
}
const systemIsDark = () => typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches;
const ThemeProviderContext = createContext<ThemeProviderState | undefined>(undefined);

export function ThemeProvider({ children, defaultTheme = "system", storageKey = STORAGE_KEY_DEFAULT }: ThemeProviderProps) {
  const [preference, setPreference] = useState<ThemePreference>(() => {
    try { return normalize(localStorage.getItem(storageKey) ?? defaultTheme); }
    catch { return normalize(defaultTheme); }
  });
  const [systemDark, setSystemDark] = useState(systemIsDark);
  const normalized = normalize(preference);
  const astraTheme: AstraTheme = normalized === "system" ? (systemDark ? "astra-black-gold" : "astra-pearl-white") : normalized;
  const theme: Theme = astraTheme === "astra-black-gold" ? "dark" : "light";

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => setSystemDark(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("light", "dark", "astra-pearl-white", "astra-black-gold", "theme-transitioning");
    root.classList.add(theme, astraTheme);
    root.setAttribute("data-theme", astraTheme);
    root.style.colorScheme = theme;
  }, [theme, astraTheme]);
  useEffect(() => {
    const update = (event: StorageEvent) => {
      if (event.key === storageKey) setPreference(normalize(event.newValue ?? defaultTheme));
    };
    window.addEventListener("storage", update);
    return () => window.removeEventListener("storage", update);
  }, [storageKey, defaultTheme]);
  const setTheme = useCallback((next: ThemePreference) => {
    const value = normalize(next);
    try { localStorage.setItem(storageKey, value); } catch { /* A blocked storage device can still switch themes. */ }
    setPreference(value);
  }, [storageKey]);
  const toggleTheme = useCallback(() => setTheme(theme === "dark" ? "light" : "dark"), [theme, setTheme]);
  return <ThemeProviderContext.Provider value={{ theme, astraTheme, preference, setTheme, toggleTheme }}>{children}</ThemeProviderContext.Provider>;
}
export const useTheme = () => {
  const context = useContext(ThemeProviderContext);
  if (!context) throw new Error("useTheme must be used within a ThemeProvider");
  return context;
};
