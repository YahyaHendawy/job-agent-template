/** Filters can hold several choices at once, kept in the URL as "a,b,c". */
export const many = (v?: string | null): string[] => (v ? v.split(",").map((s) => s.trim()).filter(Boolean) : []);

/** OR together the SQL for each chosen option (unknown options are ignored). Null when nothing is chosen. */
export function either(v: string | undefined, sql: Record<string, string>): string | null {
  const parts = many(v).map((k) => sql[k]).filter(Boolean);
  return parts.length ? `(${parts.join(" or ")})` : null;
}

export const chanceBand = (pct: number) => (pct >= 18 ? "strong" : pct >= 8 ? "possible" : "long");
/** True when no chance filter is set, or this % falls in one of the chosen bands. */
export const chanceOk = (v: string | undefined, pct: number) => !v || many(v).includes(chanceBand(pct));
