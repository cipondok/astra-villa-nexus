const STRING_FIELDS = new Set([
  "region_name", "country_code", "country_name", "primary_currency", "market_maturity_level",
  "ai_model_variant", "compute_tier", "timezone", "locale", "flag_emoji", "rental_regulation_level", "expansion_phase",
]);
const BOOLEAN_FIELDS = new Set(["is_active", "is_primary", "foreign_ownership_allowed"]);
const NUMBER_FIELDS = new Set([
  "roi_weight", "demand_weight", "growth_weight", "liquidity_weight", "risk_multiplier", "inflation_rate",
  "max_foreign_ownership_pct", "capital_gains_tax_pct", "stamp_duty_pct",
]);

/** Only explicitly editable configuration fields may reach the database. */
export function regionUpdate(raw: unknown): Record<string, string | number | boolean> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("Invalid region updates");
  const entries = Object.entries(raw);
  if (entries.length === 0) throw new Error("Region updates required");
  for (const [key, value] of entries) {
    const valid = STRING_FIELDS.has(key) ? typeof value === "string" && value.length <= 200 :
      BOOLEAN_FIELDS.has(key) ? typeof value === "boolean" :
      NUMBER_FIELDS.has(key) ? typeof value === "number" && Number.isFinite(value) : false;
    if (!valid) throw new Error("Invalid region configuration field");
  }
  return Object.fromEntries(entries);
}