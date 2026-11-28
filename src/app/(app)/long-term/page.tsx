import Link from "next/link";
import { pool } from "@/db";
import { PageHeader } from "@/components/ui";
import { Progress } from "@/components/charts";
import { loadPersona, persona, isUkStudent } from "@/lib/persona";
import { getProfile } from "@/profile";
import { getDetails } from "@/lib/details";
import { pathways, pillars } from "@/lib/longterm";
import { toggleLongTerm } from "@/app/actions";

export const dynamic = "force-dynamic";

/** Long term: routes ("do this → unlocks that"), a timeline to graduation, and employability on every front. */
export default async function LongTerm() {
  await loadPersona();
  const P = persona();
  const [profile, det, st] = await Promise.all([getProfile(), getDetails(), pool.query(`select value from settings where key = 'longTerm'`)]);
  const done: string[] = st.rows[0]?.value?.done ?? [];
  const paths = pathways();
  const list = pillars(profile, det as Record<string, any>);
  const isDone = (p: (typeof list)[number]) => p.auto || done.includes(p.id);
  const score = list.filter(isDone).length;
  const G = P.gradYear, y = new Date().getFullYear(), m = new Date().getMonth();
  const timeline = [
    ...(G - y >= 2 && m <= 1 ? [{ k: y * 12 + m, when: `Now – Feb ${y}`, what: "Apply for spring insight weeks" }] : []),
    ...(P.summerYear - 1 >= y - (m >= 8 ? 0 : 1) ? [{ k: (P.summerYear - 1) * 12 + 8, when: `Sep – Dec ${P.summerYear - 1}`, what: `Apply for summer ${P.summerYear} internships (earliest first)` }] : []),
    { k: P.summerYear * 12 + 6, when: `Summer ${P.summerYear}`, what: "Internship or project work; ask about a return offer" },
    ...(P.gradYearPlacement ? [{ k: (G - 2) * 12 + 8.5, when: `Sep ${G - 2} – Feb ${G - 1}`, what: "Apply for placement years (if you take one)" }] : []),
    { k: ((P.gradYearPlacement ?? G) - 1) * 12 + 8, when: `Sep – Dec ${(P.gradYearPlacement ?? G) - 1}`, what: "Apply for graduate schemes in your final year" },
    { k: G * 12 + 7, when: `${P.gradYearPlacement ? `${G} or ${P.gradYearPlacement}` : G}`, what: isUkStudent() ? "Graduate, then the Graduate visa lets you work without sponsorship" : "Graduate and start your first role" },
  ].sort((a, b) => a.k - b.k);
  const areas = [...new Set(list.map((p) => p.area))];

  return (
    <div className="space-y-4">
      <PageHeader title="Long term" subtitle="What to do now so more doors open later: if you do this, it unlocks that." />

      <section className="card p-4 gradient-hero space-y-2" id="score">
        <h2 className="font-bold">Employability</h2>
        <p className="text-3xl font-black tabular-nums">{score}<span className="text-base text-muted font-semibold"> / {list.length} in place</span></p>
        <Progress value={score} max={list.length} color="var(--good)" />
        <p className="text-xs text-muted">Ticked automatically where the app can see it (your CV and details); tick the rest yourself.</p>
      </section>

      <section className="card p-4" id="timeline">
        <h2 className="font-bold mb-2">Your timeline</h2>
        <ol className="relative border-l border-line ml-2 space-y-3">
          {timeline.map((t, i) => (
            <li key={i} className="pl-4 relative"><span className="absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full" style={{ background: i === 0 ? "var(--accent)" : "var(--line)" }} />
              <p className="hud-label">{t.when}</p><p className="text-sm">{t.what}</p></li>
          ))}
        </ol>
      </section>

      <section id="routes" className="space-y-3">
        <p className="hud-label px-1">Routes: if you do this → it unlocks that</p>
        {paths.map((p) => (
          <details key={p.id} className="card p-4" open={paths.indexOf(p) < 2}>
            <summary className="cursor-pointer select-none"><span className="font-bold">{p.icon} {p.title}</span><span className="block text-xs text-muted mt-0.5">{p.when}</span></summary>
            <p className="text-xs text-muted mt-2">{p.why}</p>
            <ol className="mt-2 space-y-2">
              {p.steps.map((s, i) => (
                <li key={i} className="text-sm rounded-lg p-2.5" style={{ background: "var(--surface-2)" }}>
                  <p><b>If you</b> {s.do.charAt(0).toLowerCase() + s.do.slice(1)}</p>
                  <p style={{ color: "var(--good)" }}>→ {s.then}</p>
                  {s.href && (s.href.startsWith("/") ? <Link href={s.href} className="text-xs text-accent font-semibold">Start →</Link> : <a href={s.href} target="_blank" rel="noopener noreferrer" className="text-xs text-accent font-semibold">Read more ↗</a>)}
                </li>
              ))}
            </ol>
          </details>
        ))}
      </section>

      <section className="card p-4" id="checklist">
        <h2 className="font-bold mb-1">Every area</h2>
        {areas.map((area) => (
          <div key={area} className="mt-3">
            <p className="hud-label mb-1">{area}</p>
            <ul className="divide-y divide-line">
              {list.filter((p) => p.area === area).map((p) => {
                const ok = isDone(p);
                return (
                  <li key={p.id} className="py-2 flex gap-3 items-start">
                    {p.auto ? <span className="w-6 h-6 rounded-md grid place-items-center shrink-0 text-xs" style={{ background: "var(--good)", color: "#fff" }} title="The app can see this">✓</span>
                      : <form action={toggleLongTerm.bind(null, p.id)}><button aria-label={ok ? "Mark not done" : "Mark done"} className="w-6 h-6 rounded-md border grid place-items-center shrink-0" style={{ borderColor: ok ? "var(--good)" : "var(--line)", background: ok ? "var(--good)" : "transparent", color: "#fff" }}>{ok ? "✓" : ""}</button></form>}
                    <div className="min-w-0 flex-1">
                      <p className={`text-sm font-semibold ${ok ? "line-through text-muted" : ""}`}>{p.icon} {p.title}</p>
                      {!ok && <p className="text-xs text-muted">{p.why}{p.href && <> <Link href={p.href} className="text-accent font-semibold">Go →</Link></>}</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </section>
      <p className="text-xs text-muted text-center">General guidance for planning, not official careers or immigration advice. Check visa rules on gov.uk and with your university.</p>
    </div>
  );
}
