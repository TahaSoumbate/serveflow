import { z } from "zod";
import { Prisma } from "@prisma/client";
import { business, db } from "./db";
import { randomBytes } from "node:crypto";
export const transitions: Record<string, string[]> = {
  Pending: ["Confirmed", "Cancelled"],
  Confirmed: ["Preparing", "Cancelled"],
  Preparing: ["Ready", "Cancelled"],
  Ready: ["Completed"],
  Completed: [],
  Cancelled: [],
};
export const guest = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z
    .string()
    .regex(/^\+?[0-9 ]{9,20}$/)
    .refine((x) => x.replace(/\D/g, "").length >= 9),
  email: z.union([z.email(), z.literal("")]).optional(),
});
export async function guestRecord(
  t: Prisma.TransactionClient,
  businessId: string,
  contact: z.infer<typeof guest>,
) {
  // Reuse only exact matches. Guest input must never overwrite earlier contacts.
  const fields = {
    businessId,
    name: contact.name,
    phone: contact.phone.replace(/\s/g, ""),
    email: contact.email?.toLowerCase() || null,
  };
  return (
    (await t.customer.findFirst({ where: fields })) ??
    t.customer.create({ data: fields })
  );
}
const checkout = guest.extend({
  key: z.uuid(),
  mode: z.enum(["Pickup", "Dine-in"]),
  items: z
    .array(
      z.object({
        id: z.uuid(),
        quantity: z.int().min(1).max(25),
        options: z.array(z.uuid()).max(20),
        unit: z.string().max(20),
      }),
    )
    .min(1)
    .max(40),
});
export class Invalid extends Error {}
export function openNow(hours: unknown, zone: string) {
  const h = hours as { open: string; close: string };
  const now = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    hour: "2-digit",
    minute: "2-digit",
  }).format();
  return h.open <= now && now < h.close;
}
export async function order(raw: unknown) {
  const { key, mode, items, ...contact } = checkout.parse(raw);
  const { id: businessId } = await business();
  return db.$transaction(
    async (t) => {
      await t.$queryRaw`SELECT id FROM businesses WHERE id=${businessId}::uuid FOR UPDATE`;
      const previous = await t.order.findFirst({
        where: { businessId, id: key },
      });
      if (previous)
        throw new Invalid(
          "This order was already submitted. Check your order history.",
        );
      const s = await t.businessSettings.findUniqueOrThrow({
        where: { businessId },
      });
      if (
        !(mode === "Pickup" ? s.pickup : s.dineIn) ||
        !openNow(s.hours, s.timezone)
      )
        throw new Invalid("Ordering is closed for this service.");
      let total = new Prisma.Decimal(0);
      const lines = [];
      for (const item of items) {
        const p = await t.product.findFirst({
          where: { businessId, id: item.id, available: true, published: true },
          include: { productOptionRows: true },
        });
        if (!p) throw new Invalid("A dish is unavailable. Review your basket.");
        const extras = p.productOptionRows.filter((o) =>
          item.options.includes(o.id),
        );
        const price = extras.reduce((sum, o) => sum.plus(o.price), p.price);
        if (
          extras.length !== item.options.length ||
          extras.filter((o) => o.kind === "Option").length > 1 ||
          price.toFixed(2) !== item.unit
        )
          throw new Invalid("Menu changed. Please review your basket.");
        lines.push({
          businessId,
          productId: p.id,
          name: p.name,
          quantity: item.quantity,
          price,
          extras: extras.map((o) => o.name),
        });
        total = total.plus(price.times(item.quantity));
      }
      const customer = await guestRecord(t, businessId, contact);
      const reference = randomBytes(32).toString("hex");
      await t.order.create({
        data: {
          businessId,
          id: key,
          customerId: customer.id,
          reference,
          total,
          currency: s.currency,
          mode,
        },
      });
      await t.orderItem.createMany({
        data: lines.map((l) => ({ ...l, orderId: key })),
      });
      await t.orderStatusHistory.create({
        data: { businessId, orderId: key, status: "Pending" },
      });
      await t.notification.create({
        data: { businessId, event: "order.created", payload: { orderId: key } },
      });
      return reference;
    },
    { isolationLevel: "Serializable", timeout: 12000 },
  );
}
