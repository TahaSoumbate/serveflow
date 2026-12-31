import { createClient } from "@supabase/supabase-js";
import { business, db } from "@/lib/db";
import { staff } from "@/lib/access";
const headers = {
  "Content-Type": "text/event-stream",
  "Cache-Control": "private,no-store",
  "X-Accel-Buffering": "no",
};
export async function GET(r: Request) {
  const key = new URL(r.url).searchParams.get("channel") || "";
  const businessId = (await business()).id;
  let scope = "menu";
  if (key === "staff") {
    if (!(await staff())) return new Response(null, { status: 403 });
    scope = "staff";
  } else if (key !== "menu") {
    if (!/^[a-f0-9]{64}$/.test(key)) return new Response(null, { status: 404 });
    const order = await db.order.findFirst({
      where: { businessId, reference: key },
      select: { id: true },
    });
    if (!order) return new Response(null, { status: 404 });
    scope = "order:" + order.id;
  }
  const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: secret } = process.env;
  if (!url || !secret) return new Response("data: fallback\n\n", { headers });
  const client = createClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const ch = client.channel("sf:" + businessId + ":" + scope, {
    config: { private: true },
  });
  let dispose = () => {};
  const stream = new ReadableStream({
    start(controller) {
      let closed = false;
      const send = (v: string) => {
        if (!closed) controller.enqueue(new TextEncoder().encode(v + "\n\n"));
      };
      const ping = setInterval(() => send(": keep-alive"), 15000);
      const expire = setTimeout(() => dispose(), 180000);
      dispose = () => {
        if (closed) return;
        closed = true;
        clearTimeout(expire);
        clearInterval(ping);
        void client.removeChannel(ch);
        client.realtime.disconnect();
        try {
          controller.close();
        } catch {}
      };
      r.signal.addEventListener("abort", dispose, { once: true });
      ch.on("broadcast", { event: "change" }, () =>
        send("data: change"),
      ).subscribe((status) => {
        if (status === "SUBSCRIBED") send("data: ready");
        else dispose();
      });
    },
    cancel() {
      dispose();
    },
  });
  return new Response(stream, { headers });
}
