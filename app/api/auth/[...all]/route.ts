import { auth } from "@/lib/auth";
export async function POST(req: Request) {
  if (
    !["/api/auth/sign-in/email", "/api/auth/sign-out"].includes(
      new URL(req.url).pathname,
    )
  )
    return new Response(null, { status: 404 });
  if (req.headers.get("origin") !== process.env.BETTER_AUTH_URL)
    return new Response(null, { status: 403 });
  const response = await auth.handler(req);
  const headers = new Headers({ "Cache-Control": "no-store" });
  for (const cookie of response.headers.getSetCookie())
    headers.append("Set-Cookie", cookie);
  return Response.json(
    { ok: response.ok },
    { status: response.ok ? 200 : response.status, headers },
  );
}
