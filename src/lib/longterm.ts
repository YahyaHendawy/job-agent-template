/**
 * Long term: "if you do this, it unlocks that" routes for each kind of opportunity, a timeline built
 * from your graduation year, and an employability checklist across every area (auto-ticked where the app knows).
 * Persona-aware so other people's copies get their own field, visa and countries.
 */
import { persona, isUkStudent, countryName } from "@/lib/persona";

export type Step = { do: string; then: string; href?: string };
export type Path = { id: string; icon: string; title: string; when: string; why: string; steps: Step[] };

const ay = (y: number) => `${y}/${String((y + 1) % 100).padStart(2, "0")}`;

export function pathways(): Path[] {
  const P = persona();
  const uni = P.universityShort || "your university";
  const G = P.gradYear, now = new Date(), y = now.getFullYear();
  const autumn = now.getMonth() >= 8 ? y : y - 1; // start of this academic year
  const yearsLeft = G - autumn - 1; // full academic years after this one
  const eng = P.fieldName === "engineering";
  const out: Path[] = [];
  if (yearsLeft >= 1) out.push({ id: "insight", icon: "🔭", title: "Spring insight weeks", when: `Apply Oct–Feb; they run around Easter (${y + (now.getMonth() >= 3 ? 1 : 0)})`,
    why: "The easiest way in for students before their penultimate year.",
    steps: [
      { do: "Apply to 5–10 insight or open-day programmes (engineering firms, energy, tech, consultancies)", then: "Many attendees are fast-tracked to summer internship interviews" },
      { do: "Talk to 2–3 people while you're there and connect on LinkedIn", then: "A contact inside who can tell you when internships open" },
    ] });
  out.push({ id: "summer", icon: "☀️", title: `Summer internship (summer ${P.summerYear})`, when: `Big firms open Sep–Dec ${P.summerYear - 1} and fill early; smaller firms hire into spring`,
    why: "The most common route into a graduate job.",
    steps: [
      { do: "Finish one project with a measurable result and put it on GitHub with photos", then: "Your CV passes screening even without previous internships", href: "/manager#moves" },
      { do: "Practise numerical, verbal and situational tests 2–3 times each", then: "You get past online tests, where most applicants drop out" },
      { do: "Send 5+ strong applications a week in Sep–Nov", then: "Interviews before the best roles close" },
      { do: "Do the internship well and ask about a return offer in the last two weeks", then: "A graduate job offer, often without a full application process" },
    ] });
  if (P.gradYearPlacement) out.push({ id: "placement", icon: "🏭", title: `Placement year (${ay(G - 1)}, graduating ${P.gradYearPlacement})`, when: `Apply Sep ${G - 2} – Feb ${G - 1}`,
    why: "A year of paid experience; many placement students get a graduate offer from the same firm.",
    steps: [
      { do: `Ask ${uni} now whether your course allows a placement year and what approval you need`, then: isUkStudent() ? "Your Student visa lets you work full-time on an approved placement" : "The placement counts as part of your degree" },
      { do: "Apply to placements from September, earliest first", then: "12 months' experience on your CV before your final year" },
      { do: "Keep a work journal during the placement", then: "Specific results for graduate applications and your final-year project", href: "/work" },
    ] });
  out.push({ id: "grad", icon: "🎓", title: `Graduate scheme (start ${G})`, when: `Apply Sep–Dec ${G - 1}, in your final year`,
    why: "Structured training and higher starting pay.",
    steps: [
      { do: "Keep your grades at a 2:1 or above every year", then: "You meet the minimum most graduate schemes ask for" },
      { do: "Have an internship or placement on your CV by then", then: "Far higher interview rates than applicants without experience" },
      { do: "Apply in the first weeks they open", then: "Many schemes review on a rolling basis and close when full" },
    ] });
  if (isUkStudent()) out.push({ id: "uk", icon: "🇬🇧", title: "Working in the UK after you graduate", when: `From ${G}`,
    why: "Your options change once your degree finishes.",
    steps: [
      { do: "Finish your UK degree while your Student visa is valid", then: "You can apply for the Graduate visa: work for any employer without sponsorship (check the current length on gov.uk; it has been 2 years, with a cut to 18 months announced)", href: "https://www.gov.uk/graduate-visa" },
      { do: "Target employers on the register of licensed sponsors for your graduate job", then: "A Skilled Worker visa later, which can lead to settling in the UK", href: "https://www.gov.uk/government/publications/register-of-licensed-sponsors-workers" },
      { do: "Check salary thresholds for your role before accepting", then: "No surprises when your employer sponsors you", href: "https://www.gov.uk/skilled-worker-visa" },
    ] });
  if (eng) out.push({ id: "ceng", icon: "🏛️", title: "Chartered Engineer (CEng / IEng)", when: "Builds over your first years of work",
    why: "The professional title that raises pay and seniority in engineering.",
    steps: [
      { do: "Check whether your degree is IET-accredited", then: "It counts toward the academic part of IEng/CEng", href: "https://www.theiet.org/career/professional-registration/" },
      { do: "Stay an IET member and keep a record of what you do at work", then: "Evidence for your professional review a few years in" },
      { do: "Consider an MSc or MEng later", then: "The full academic base for CEng" },
    ] });
  const gulf = P.markets.filter((m) => m.code !== P.home.country);
  if (gulf.length) out.push({ id: "abroad", icon: "🌍", title: `Working in ${gulf.map((m) => countryName(m.code)).join(" or ")}`, when: "Any time; graduate roles are the easiest way in",
    why: "Some local programmes prefer nationals, so international firms are your strongest route.",
    steps: [
      { do: "Apply to international firms' graduate programmes through their global careers sites", then: "Roles in their regional offices without a local-national preference" },
      { do: "Put your languages clearly at the top of your skills (e.g. Arabic and English)", then: "A real advantage for client-facing and regional roles" },
      { do: "Get experience in the UK first if you can", then: "International experience that regional employers value" },
    ] });
  out.push({ id: "cross", icon: "💻", title: "Widen the jobs you can apply for", when: "This year",
    why: "Every extra skill area opens a new set of roles.",
    steps: [
      { do: "Build two small software projects (e.g. Python data analysis, embedded C)", then: "Embedded, software and test roles as well as hardware ones" },
      { do: "Do the free courses for the skills employers ask for most", then: "Higher match scores on every job", href: "/manager#skills" },
    ] });
  out.push({ id: "masters", icon: "🔬", title: "Masters or research", when: `Apply during your final year (${ay(G - 1)})`,
    why: "For specialist, R&D or academic careers.",
    steps: [
      { do: "Choose a final-year project in the area you'd specialise in", then: "A strong research statement and supervisor reference" },
      { do: "Aim for a high 2:1 or a First", then: "Funded places and scholarships" },
    ] });
  return out;
}

export type Pillar = { id: string; icon: string; area: string; title: string; why: string; auto?: boolean; href?: string };

/** Employability across every area; `auto` is true when the app can see it's done. */
export function pillars(profile: any, details: Record<string, any>): Pillar[] {
  const P = persona();
  const text = JSON.stringify(profile ?? {}).toLowerCase();
  const n = (k: string) => (Array.isArray(profile?.[k]) ? profile[k].length : 0);
  return [
    { id: "grades", icon: "📚", area: "Academics", title: "2:1 or above in every year", why: "The minimum most graduate schemes and many internships use." },
    { id: "projects", icon: "🛠️", area: "Projects", title: "3+ projects with measurable results on your CV", why: "Proof you can build things.", auto: n("projects") >= 3, href: "/cv" },
    { id: "github", icon: "🗂️", area: "Projects", title: "Portfolio online (GitHub or a simple page with photos)", why: "Recruiters can see your work in one click.", auto: /github\.com|portfolio/.test(text) },
    { id: "experience", icon: "💼", area: "Experience", title: `A relevant internship or placement${P.fieldName ? ` in ${P.fieldName}` : ""}`, why: "The biggest single boost to graduate applications.", auto: (profile?.experience ?? []).some((e: any) => /intern|placement|engineer/i.test(`${e.role}`)), href: "/applications" },
    { id: "skills", icon: "🧠", area: "Skills", title: "Close your top 3 skill gaps", why: "The skills your best-matching jobs ask for most.", href: "/manager#skills" },
    { id: "certs", icon: "🎖️", area: "Skills", title: "2+ free certificates (e.g. MATLAB Onramp, an online course)", why: "Quick, concrete evidence of skills." },
    { id: "body", icon: "🏛️", area: "Professional", title: "Member of your professional body", why: "Events, mentoring and later chartership.", auto: /\biet\b|imeche|bcs|ice\b/.test(text) },
    { id: "linkedin", icon: "🔗", area: "Profile", title: "LinkedIn complete (photo, headline, projects)", why: "Recruiters search there first.", auto: !!profile?.contact?.linkedin },
    { id: "network", icon: "🤝", area: "Network", title: "20+ connections working in your target field", why: "Referrals and early news of openings." },
    { id: "leader", icon: "🧭", area: "Leadership", title: "A leadership or team role (society, team, volunteering)", why: "Strong answers for competency questions.", auto: n("leadership") > 0 || /captain|lead|head|president|deputy/.test(text) },
    { id: "tests", icon: "🧪", area: "Applications", title: "Practised each type of online test", why: "Where most applicants are filtered out." },
    { id: "interview", icon: "🎤", area: "Applications", title: "5 STAR stories ready and one mock interview done", why: "Turns interviews into offers." },
    { id: "refs", icon: "✉️", area: "Applications", title: "Two referees ready (a lecturer and an employer)", why: "Offers often wait on references." },
    { id: "langs", icon: "🗣️", area: "Profile", title: "Languages shown clearly on your CV", why: "An advantage for international and client roles.", auto: (profile?.languages ?? []).length >= 2 },
    { id: "driving", icon: "🚗", area: "Practical", title: "Full driving licence", why: "Needed for many site and field engineering roles.", auto: details?.drivingLicence === "yes" },
  ];
}
