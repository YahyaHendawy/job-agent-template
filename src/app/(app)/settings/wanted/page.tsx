import Link from "next/link";
import { redirect } from "next/navigation";
import { pool } from "@/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/events";
import { PageHeader } from "@/components/ui";
import { loadPersona, savePersona, avoidPg, JOB_TYPES, type Persona } from "@/lib/persona";
import { searchesFor, syncSearches } from "@/lib/searches";

export const dynamic = "force-dynamic";

const list = (v: FormDataEntryValue | null, max: number, len: number) =>
  [...new Set(String(v ?? "").split(/[,\n]/).map((x) => x.trim().replace(/\s+/g, " ").slice(0, len)).filter(Boolean))].slice(0, max);

/** Hide jobs already found that no longer fit. Undone first, so changing your mind brings them back. */
async function applyToFound(P: Persona): Promise<{ hidden: number; prepared: number }> {
  const prev: string[] = (await pool.query(`select value from settings where key = 'wantedHidden'`)).rows[0]?.value ?? [];
  if (prev.length) await pool.query(`update jobs set dismissed = false where id = any($1::uuid[])`, [prev]);
  const conds: string[] = [], args: unknown[] = [];
  if (P.jobTypes.length) { args.push(P.jobTypes); conds.push(`(j.category <> 'other' and not (j.category = any($${args.length})))`); }
  const pg = avoidPg(P);
  if (pg) { args.push(pg); conds.push(`(j.title ~* $${args.length} or coalesce(j.employer, '') ~* $${args.length})`); }
  if (!P.remoteOk) conds.push(`j.country = 'REMOTE'`);
  let ids: string[] = [], prepared = 0;
  if (conds.length) {
    prepared = (await pool.query(`select count(*)::int n from jobs j join applications a on a.job_id = j.id where not j.dismissed and j.listing_status = 'open'
      and a.status in ('draft','preparing','failed','awaiting_approval') and (${conds.join(" or ")})`, args)).rows[0].n;
    const r = await pool.query(`update jobs j set dismissed = true where not j.dismissed and j.listing_status = 'open'
      and not exists (select 1 from applications a where a.job_id = j.id) and (${conds.join(" or ")}) returning j.id`, args);
    ids = r.rows.map((x) => x.id);
  }
  await pool.query(`insert into settings (key, value, updated_at) values ('wantedHidden', $1, now()) on conflict (key) do update set value = excluded.value, updated_at = now()`, [JSON.stringify(ids)]);
  return { hidden: ids.length, prepared };
}

async function save(f: FormData) {
  "use server";
  const u = await requireUser();
  const old = await loadPersona(true);
  const jobTypes = JOB_TYPES.map(([k]) => k).filter((k) => f.get(`t-${k}`) === "on");
  const next = await savePersona({
    jobTypes: jobTypes.length ? jobTypes : old.jobTypes,
    remoteOk: f.get("remoteOk") === "on",
    avoid: list(f.get("avoid"), 40, 40),
    keywords: list(f.get("keywords"), 8, 60),
  });
  // Saved searches follow your search words: new ones added, ones for words you removed switched off
  const keep = new Set(searchesFor(next).map((s) => s.name.slice(0, 120)));
  const gone = searchesFor(old).map((s) => s.name.slice(0, 120)).filter((n) => !keep.has(n));
  if (gone.length) await pool.query(`update sources set enabled = false where sector = 'job board search' and token = any($1)`, [gone]);
  await syncSearches(next);
  const { hidden, prepared } = await applyToFound(next);
  await audit("preferences_updated", { jobTypes: next.jobTypes, avoid: next.avoid?.length ?? 0, remoteOk: next.remoteOk, hidden }, u.id);
  redirect(`/settings/wanted?saved=${hidden}&prepared=${prepared}`);
}

export default async function Wanted({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const sp = await searchParams;
  const P = await loadPersona(true);
  const counts = Object.fromEntries((await pool.query(`select category, count(*)::int n from jobs where not dismissed and listing_status = 'open' group by category`)).rows.map((r) => [r.category, r.n]));
  return (
    <div className="space-y-4">
      <Link href="/settings" className="text-sm text-accent font-semibold">← Settings</Link>
      <PageHeader title="What to look for" subtitle="Tell the agent which opportunities to bring you and what to ignore." />
      {sp.saved !== undefined && (
        <p className="card p-3 text-sm" role="status" style={{ borderColor: "var(--good)" }}>
          ✓ Saved. From now on the agent only brings what you ticked.{Number(sp.saved) ? ` ${sp.saved === "1" ? "1 job already found that doesn't fit is" : `${sp.saved} jobs already found that don't fit are`} now hidden.` : ""}
          {Number(sp.prepared) ? <> {sp.prepared} already-prepared application{sp.prepared === "1" ? " doesn't" : "s don't"} fit and {sp.prepared === "1" ? "was" : "were"} kept: <Link href="/applications?tab=approval" className="text-accent font-semibold">skip {sp.prepared === "1" ? "it" : "them"} in Applications →</Link></> : null}
        </p>
      )}
      <form action={save} className="space-y-4">
        <section className="card p-4 space-y-2">
          <h2 className="font-bold">Kinds of opportunity</h2>
          <p className="text-sm text-muted">Untick anything you don&apos;t want, e.g. graduate schemes or a year in industry.</p>
          {JOB_TYPES.map(([k, l]) => (
            <label key={k} className="flex gap-2 items-center text-sm">
              <input type="checkbox" name={`t-${k}`} defaultChecked={P.jobTypes.includes(k)} className="w-4 h-4" />
              <span className="flex-1">{l}</span>
              {counts[k] ? <span className="text-xs text-muted tabular-nums">{counts[k]} open</span> : null}
            </label>
          ))}
          <label className="flex gap-2 items-center text-sm pt-2 border-t border-line">
            <input type="checkbox" name="remoteOk" defaultChecked={P.remoteOk} className="w-4 h-4" />
            <span>Include remote jobs (work from anywhere)</span>
          </label>
        </section>
        <section className="card p-4 space-y-2">
          <h2 className="font-bold">Ignore jobs mentioning</h2>
          <p className="text-sm text-muted">Areas or words you&apos;re not interested in, separated by commas. Any job with one of these in its title or employer is skipped.</p>
          <textarea name="avoid" rows={3} className="input" defaultValue={(P.avoid ?? []).join(", ")} placeholder="e.g. sales, marketing, civil, construction, finance, recruitment" />
        </section>
        <section className="card p-4 space-y-2">
          <h2 className="font-bold">Search words</h2>
          <p className="text-sm text-muted">What the agent searches job boards for, separated by commas (up to 8). Use the areas you <i>do</i> want, e.g. &quot;embedded systems internship&quot;.</p>
          <textarea name="keywords" rows={3} className="input" defaultValue={P.keywords.join(", ")} />
        </section>
        <button className="btn btn-primary w-full">Save and apply</button>
        <p className="text-xs text-muted">Hidden jobs come back if you change your mind and save again. Jobs you&apos;ve already prepared are never hidden.</p>
      </form>
    </div>
  );
}
