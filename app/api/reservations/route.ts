import { business, db } from "@/lib/db";
import { guest, guestRecord } from "@/lib/orders";
import { z } from "zod";
export async function POST(r: Request) {
  if (r.headers.get("origin") !== process.env.BETTER_AUTH_URL)
    return new Response(null, { status: 403 });
  try {
    const { date, time, guests, ...contact } = guest
      .extend({
        date: z.iso.date(),
        time: z.iso.time({ precision: -1 }),
        guests: z.coerce.number().int().min(1).max(100),
      })
      .parse(await r.json());
    const businessId = (await business()).id;
    await db.$transaction(
      async (t) => {
        const s = await t.businessSettings.findUniqueOrThrow({
          where: { businessId },
        });
        const h = s.hours as { open: string; close: string };
        const [hr, min] = time.split(":").map(Number);
        if (
          !s.reservations ||
          time < h.open ||
          hr * 60 + min + 90 >
            Number(h.close.slice(0, 2)) * 60 + Number(h.close.slice(3))
        )
          throw Error();
        const [row] = await t.$queryRaw<
          { stamp: Date }[]
        >`SELECT ${date + " " + time}::timestamp AT TIME ZONE ${s.timezone} as stamp`;
        const startsAt = row.stamp;
        if (startsAt.getTime() <= Date.now()) throw Error();
        const table = await t.restaurantTable.findFirst({
          where: {
            businessId,
            capacity: { gte: guests },
            reservationRows: {
              none: {
                status: { not: "Cancelled" },
                startsAt: {
                  gt: new Date(+startsAt - 5400000),
                  lt: new Date(+startsAt + 5400000),
                },
              },
            },
          },
          orderBy: { capacity: "asc" },
        });
        if (!table) throw Error();
        const customer = await guestRecord(t, businessId, contact);
        const reservation = await t.reservation.create({
          data: {
            businessId,
            customerId: customer.id,
            tableId: table.id,
            guests,
            startsAt,
          },
        });
        await t.notification.create({
          data: {
            businessId,
            event: "reservation.created",
            payload: { reservationId: reservation.id },
          },
        });
      },
      { isolationLevel: "Serializable" },
    );
    return Response.json({ ok: true });
  } catch {
    return Response.json(
      {
        error:
          "Check your contact information or choose another date, party size or time.",
      },
      { status: 422 },
    );
  }
}
