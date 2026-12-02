"use client";
import { useEffect, useRef, useState } from "react";
import { many } from "@/lib/filters";

export type Opt = [value: string, label: string];
/** single: only one choice makes sense (thresholds like "80%+"); everything else lets you pick several. */
export type FilterDef = { name: string; label: string; options: Opt[]; all?: string; single?: boolean };

/**
 * One search + sort + filter bar used on every list. It's a plain GET form (works offline from a saved
 * page and with the back button); choosing an option applies it instantly. Active filters show as chips.
 */
const KEEP = "lc-keep-open";
const keepOpen = (action: string) => { try { sessionStorage.setItem(KEEP, action); } catch {} };

export function ListControls({ action, params, placeholder, sorts, filters, count, total, shown, keep = [] }: {
  action: string; params: Record<string, string | undefined>; placeholder: string;
  /** count = how many match the search + filters; total = how many there are with no filters; shown = rows listed (if capped) */
  sorts: Opt[]; filters: FilterDef[]; count?: number; total?: number; shown?: number; keep?: string[];
}) {
  const active = filters.filter((f) => params[f.name]);
  const narrowed = active.length > 0 || !!params.q;
  const [open, setOpen] = useState(false);
  // Stay open after choosing a filter (the page reloads), so you can pick several in a row
  useEffect(() => { try { if (sessionStorage.getItem(KEEP) === action) setOpen(true); sessionStorage.removeItem(KEEP); } catch {} }, [action]);
  const submit = (e: React.ChangeEvent<HTMLSelectElement>) => { keepOpen(action); e.currentTarget.form?.requestSubmit(); };
  const hrefWithout = (name: string) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v && k !== name) u.set(k, v);
    const s = u.toString();
    return s ? `${action}?${s}` : action;
  };
  const clearAll = (() => {
    const u = new URLSearchParams();
    for (const k of keep) if (params[k]) u.set(k, params[k]!);
    const s = u.toString();
    return s ? `${action}?${s}` : action;
  })();
  const labelOf = (f: FilterDef) => many(params[f.name]).map((x) => f.options.find(([v]) => v === x)?.[1] ?? x).join(" or ");

  return (
    <form action={action} method="get" role="search" className="mb-3 space-y-2">
      {keep.filter((k) => params[k]).map((k) => <input key={k} type="hidden" name={k} value={params[k]} />)}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input name="q" type="search" defaultValue={params.q ?? ""} placeholder={placeholder} className="input !pl-9 !py-2" enterKeyHint="search" autoComplete="off" />
        </div>
        <button className="btn btn-primary !py-2">Search</button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-1.5 text-sm">
          <span className="text-muted font-semibold">Sort</span>
          <select name="sort" defaultValue={params.sort ?? sorts[0]?.[0]} onChange={submit} className="input !py-1.5 !text-sm !w-auto">
            {sorts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        {filters.length > 0 && (
          <button type="button" onClick={() => setOpen((o) => !o)} className={`btn !py-1.5 !text-sm ${active.length ? "btn-primary" : "btn-ghost"}`} aria-expanded={open}>
            ⚙︎ Filters{active.length ? ` · ${active.length}` : ""}
          </button>
        )}
        {typeof count === "number" && !narrowed && <span className="text-sm text-muted ml-auto tabular-nums"><b style={{ color: "var(--ink)" }}>{count}</b> {count === 1 ? "result" : "results"}</span>}
      </div>
      {typeof count === "number" && narrowed && (
        <div className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm" role="status" aria-live="polite"
          style={{ background: "color-mix(in srgb, var(--accent) 12%, transparent)", border: "1px solid color-mix(in srgb, var(--accent) 35%, transparent)" }}>
          <span className="hud-label !tracking-[.15em]" style={{ color: "var(--accent)" }}>Results</span>
          <span className="tabular-nums"><b className="text-lg">{count}</b>{typeof total === "number" && total >= count ? <span className="text-muted"> of {total}</span> : null} {count === 1 ? "matches" : "match"}{params.q ? <> “{params.q}”</> : null}{active.length ? ` with ${active.length} filter${active.length > 1 ? "s" : ""}` : ""}</span>
          {count === 0 && <a href={clearAll} className="ml-auto text-accent font-semibold">Clear</a>}
        </div>
      )}
      {typeof count === "number" && typeof shown === "number" && shown < count && (
        <p className="text-xs text-muted">Showing the first {shown} of {count}. Add a filter or search to narrow it down.</p>
      )}
      {/* filters stay in the form even when folded, so their values are kept on every change */}
      <div className={open ? "card p-3 grid grid-cols-2 lg:grid-cols-3 gap-2" : "hidden"}>
        {filters.map((f) => !f.single && f.options.length > 1 ? <Multi key={f.name} f={f} value={params[f.name]} onPick={() => keepOpen(action)} /> : (
          <label key={f.name} className="text-xs">
            <span className="text-muted font-semibold">{f.label}</span>
            <select name={f.name} defaultValue={params[f.name] ?? ""} onChange={submit} className="input !py-1.5 !text-sm mt-0.5">
              <option value="">{f.all ?? "Any"}</option>
              {f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
        ))}
      </div>
      {active.length > 0 && (
        <div className="flex flex-wrap gap-1.5 text-xs">
          {active.map((f) => (
            <a key={f.name} href={hrefWithout(f.name)} className="chip !py-1" title="Remove this filter">{f.label}: {labelOf(f)} ✕</a>
          ))}
          <a href={clearAll} className="chip !py-1 text-accent">Clear all</a>
        </div>
      )}
      <noscript><button className="btn btn-ghost !text-sm">Apply</button></noscript>
    </form>
  );
}

/** Tap chips to pick one or more; each tap applies at once. The choices travel as one "a,b" value. */
function Multi({ f, value, onPick }: { f: FilterDef; value?: string; onPick: () => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [sel, setSel] = useState(() => many(value));
  const toggle = (v: string) => {
    const cur = many(ref.current?.value);
    const next = cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v];
    setSel(next); onPick();
    if (ref.current) { ref.current.value = next.join(","); ref.current.form?.requestSubmit(); }
  };
  return (
    <fieldset className={`text-xs min-w-0 ${f.options.length > 3 ? "col-span-2" : ""}`}>
      <legend className="text-muted font-semibold">{f.label}{sel.length ? "" : <span className="font-normal"> · {f.all ?? "Any"}</span>}{sel.length > 1 ? <span className="font-normal"> · any of {sel.length}</span> : null}</legend>
      <input ref={ref} type="hidden" name={f.name} defaultValue={value ?? ""} />
      <div className="flex flex-wrap gap-1.5 mt-1">
        {f.options.map(([v, l]) => {
          const on = sel.includes(v);
          return <button key={v} type="button" aria-pressed={on} onClick={() => toggle(v)} className={`chip !py-1 ${on ? "font-semibold" : ""}`}
            style={on ? { background: "color-mix(in srgb, var(--accent) 22%, transparent)", borderColor: "var(--accent)", color: "var(--ink)" } : undefined}>{on ? "✓ " : ""}{l}</button>;
        })}
      </div>
    </fieldset>
  );
}
