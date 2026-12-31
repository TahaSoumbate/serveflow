import "dotenv/config";
import { business, db } from "../lib/db";
async function send() {
  const url = new URL(process.env.N8N_WEBHOOK_URL || "");
  const token = process.env.N8N_WEBHOOK_TOKEN;
  if (url.protocol !== "https:" || !token)
    throw Error("Configure a trusted HTTPS webhook and token");
  const businessId = (await business()).id;
  const events = await db.notification.findMany({
    where: { businessId, deliveredAt: null },
    take: 50,
    orderBy: { createdAt: "asc" },
  });
  for (const event of events) {
    const r = await fetch(url, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
        "Idempotency-Key": event.id,
      },
      body: JSON.stringify({
        version: 1,
        id: event.id,
        businessId,
        event: event.event,
        at: event.createdAt,
        payload: event.payload,
      }),
    });
    if (!r.ok) throw Error("Delivery failed");
    await db.notification.update({
      where: { businessId, id: event.id },
      data: { deliveredAt: new Date() },
    });
  }
}
send()
  .catch(() => {
    console.error("Delivery stopped. Check webhook configuration and retry.");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
