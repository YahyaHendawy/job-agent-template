import { currentUser, assertSameOrigin, createApiToken } from "@/lib/auth";
import { audit, emit } from "@/lib/events";

/** Called from Settings → Connect this browser. The token is shown once to the extension and never stored in plain text. */
export async function POST(req: Request) {
  try { await assertSameOrigin(req); } catch (r) { return r as Response; }
  const u = await currentUser();
  if (!u) return new Response("Unauthorized", { status: 401 });
  const ua = req.headers.get("user-agent") ?? "";
  // One connection per browser: reconnecting Chrome replaces the old Chrome token but leaves Safari alone
  const browser = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : "Safari";
  const device = /Macintosh/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : /CrOS/.test(ua) ? "Chromebook" : /Linux/.test(ua) ? "Linux" : "computer";
  const label = `${browser} autofill · ${device} · ${new Date().toISOString().slice(0, 10)}`;
  const { pool } = await import("@/db");
  await pool.query(`update api_tokens set revoked_at = now() where user_id = $1 and revoked_at is null and label like $2`, [u.id, `${browser} autofill%`]);
  const token = await createApiToken(u.id, label);
  await audit("autofill_connected", { label }, u.id);
  await emit({ type: "security", title: "Autofill connected", body: label, push: false });
  return Response.json({ token, label });
}
