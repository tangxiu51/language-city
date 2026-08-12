import { env } from "cloudflare:workers";

export async function POST(request: Request) {
  const { code } = await request.json() as { code?: string };
  if (!env.LANGUAGE_CITY_ACCESS_CODE || code !== env.LANGUAGE_CITY_ACCESS_CODE) {
    return Response.json({ error: "口令错误" }, { status: 401 });
  }
  return new Response(null, {
    status: 204,
    headers: { "set-cookie": `lc_access=${encodeURIComponent(code)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=31536000` },
  });
}
