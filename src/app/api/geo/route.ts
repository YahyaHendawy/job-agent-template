import { currentUser } from "@/lib/auth";
import { findPlace } from "@/lib/geo";
import { loadPersona } from "@/lib/persona";

export const dynamic = "force-dynamic";

/** Finds a place or postcode for the Map's distance filter (signed-in only; only the place text leaves the app). */
export async function GET(req: Request) {
  if (!(await currentUser())) return new Response("Unauthorized", { status: 401 });
  const q = new URL(req.url).searchParams.get("q") ?? "";
  const P = await loadPersona();
  const p = await findPlace(q, P.home.country || null).catch(() => null);
  return p ? Response.json({ lat: p.lat, lng: p.lng, label: p.label }) : Response.json({ error: "Not found" }, { status: 404 });
}
