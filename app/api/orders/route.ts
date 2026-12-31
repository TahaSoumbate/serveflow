import { order, Invalid } from "@/lib/orders";
export async function POST(r: Request) {
  if (r.headers.get("origin") !== process.env.BETTER_AUTH_URL)
    return new Response(null, { status: 403 });
  try {
    return Response.json({ reference: await order(await r.json()) });
  } catch (e) {
    return Response.json(
      {
        error:
          e instanceof Invalid
            ? e.message
            : "Check the order and contact details, then retry.",
      },
      { status: 422 },
    );
  }
}
