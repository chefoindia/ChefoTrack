import { revalidatePath, revalidateTag } from "next/cache";

const API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5070").replace(/\/+$/, "");

/* Called by the docs editor right after a publish, so the change shows within seconds
   instead of after the five-minute refresh. Only a signed-in ChefoTech super admin may
   call it: the bearer token is checked with ChefoTrack Core. */
export async function POST(req: Request) {
  const auth = req.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return Response.json({ ok: false }, { status: 401 });
  try {
    const me = await fetch(`${API}/api/v1/auth/me`, { headers: { Authorization: auth }, cache: "no-store", signal: AbortSignal.timeout(15000) });
    const j = (await me.json().catch(() => null)) as { user?: { role?: string } } | null;
    if (!me.ok || j?.user?.role !== "super_admin") return Response.json({ ok: false }, { status: 403 });
  } catch {
    return Response.json({ ok: false, error: "Could not check your sign-in." }, { status: 503 });
  }
  revalidateTag("docs", { expire: 0 });
  revalidatePath("/docs", "layout");
  revalidatePath("/llms.txt");
  revalidatePath("/llms-full.txt");
  revalidatePath("/sitemap.xml");
  return Response.json({ ok: true });
}
