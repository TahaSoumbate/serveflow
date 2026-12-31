import { visitSchema } from "./venue";
import { operations, operate } from "./operations";
import { z } from "zod";
import { db } from "./db";
import { transitions, guest } from "./orders";
import type { staff } from "./access";
type Staff = NonNullable<Awaited<ReturnType<typeof staff>>>;
const name = z.string().trim().min(1).max(120),
  amount = z.string().regex(/^\d{1,8}(\.\d{1,2})?$/),
  text = z.string().trim().max(3000);
const uuid = z.uuid();
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const checked = z.literal("on").optional().transform(Boolean);
const url = z.union([
  z.string().regex(/^\/(dish\d+\.jpg|uploads\/[a-f0-9-]+\.(jpg|png|webp))$/),
  z.literal(""),
]);
export const rights: Record<string, string> = {
  ...operations,
  category: "menu",
  product: "menu",
  remove: "menu",
  status: "orders",
  note: "orders",
  archive: "orders",
  customer: "customers",
  settings: "settings",
};
export async function manage(
  actor: Staff,
  action: string,
  data: Record<string, string>,
) {
  const { businessId, userId } = actor;
  const kitchen =
    action === "status" && actor.can("kitchen") && !actor.can("orders");
  if (
    !Object.hasOwn(rights, action) ||
    (!kitchen && !actor.can(rights[action]))
  )
    throw Error();
  return db.$transaction(
    async (t) => {
      const id = data.id ? uuid.parse(data.id) : undefined;
      const where = { businessId, id: id || "" };
      switch (action) {
        case "category": {
          const label = name.parse(data.name);
          if (id) await t.category.update({ where, data: { name: label } });
          else await t.category.create({ data: { businessId, name: label } });
          break;
        }
        case "remove":
          await t.product.delete({ where });
          break;
        case "product": {
          const { image, options, ...values } = z
            .object({
              name,
              description: text,
              slug: z.string().regex(/^[a-z0-9-]{1,90}$/),
              price: amount,
              categoryId: uuid,
              minutes: z.coerce.number().int().min(1).max(720),
              published: checked,
              available: checked,
              featured: checked,
              image: url,
              options: text,
            })
            .parse(data);
          const p = id
            ? await t.product.update({ where, data: values })
            : await t.product.create({ data: { businessId, ...values } });
          const productId = p.id;
          await t.productImage.deleteMany({ where: { businessId, productId } });
          if (image)
            await t.productImage.create({
              data: { businessId, productId, url: image },
            });
          const old = await t.productOption.findMany({
            where: { businessId, productId },
          });
          const keep = [];
          for (const line of options.split("\n").filter(Boolean)) {
            const [kind, label, price] = z
              .tuple([z.enum(["Option", "Extra"]), name, amount])
              .parse(line.split("|").map((v) => v.trim()));
            const found = old.find((o) => o.name === label && o.kind === kind);
            const row = found
              ? await t.productOption.update({
                  where: { businessId, id: found.id },
                  data: { price },
                })
              : await t.productOption.create({
                  data: { businessId, productId, kind, name: label, price },
                });
            keep.push(row.id);
          }
          await t.productOption.deleteMany({
            where: { businessId, productId, id: { notIn: keep } },
          });
          break;
        }
        case "status": {
          const o = await t.order.findUniqueOrThrow({ where });
          const status = name.parse(data.status);
          if (
            !transitions[o.status]?.includes(status) ||
            (kitchen && !["Preparing", "Ready"].includes(status))
          )
            throw Error();
          if (status === "Preparing") {
            const lines = await t.orderItem.findMany({
              where: { businessId, orderId: o.id },
            });
            for (const line of lines) {
              const recipes = await t.recipe.findMany({
                where: { businessId, productId: line.productId },
              });
              for (const recipe of recipes) {
                const delta = recipe.quantity.times(-line.quantity);
                const item = await t.ingredient.update({
                  where: { businessId, id: recipe.ingredientId },
                  data: { stock: { increment: delta } },
                });
                if (item.stock.lt(0)) throw Error();
                await t.stockMovement.create({
                  data: {
                    businessId,
                    ingredientId: item.id,
                    reason: "Preparing " + o.id,
                    delta,
                  },
                });
              }
            }
          }
          await t.order.update({
            where: { ...where, status: o.status },
            data: { status },
          });
          await t.orderStatusHistory.create({
            data: { businessId, orderId: o.id, status },
          });
          await t.notification.create({
            data: {
              businessId,
              event: "order.status",
              payload: { orderId: o.id, status },
            },
          });
          break;
        }
        case "archive":
          await t.order.update({
            where: { ...where, status: { in: ["Completed", "Cancelled"] } },
            data: { archived: true },
          });
          break;
        case "note":
          await t.order.update({
            where,
            data: { notes: text.parse(data.notes) },
          });
          break;
        case "customer":
          await t.customer.update({ where, data: guest.parse(data) });
          break;
        case "settings": {
          const {
            name: label,
            open,
            close,
            ...fields
          } = z
            .object({
              name,
              address: name,
              email: z.union([z.email(), z.literal("")]),
              phone: text,
              description: text,
              logo: url,
              terms: text,
              privacy: text,
              currency: z.string().regex(/^[A-Z]{3}$/),
              timezone: name,
              open: time,
              close: time,
              pickup: checked,
              dineIn: checked,
              reservations: checked,
            })
            .parse(data);
          new Intl.DateTimeFormat("en", { timeZone: fields.timezone });
          if (open >= close) throw Error();
          await t.business.update({
            where: { id: businessId },
            data: { name: label },
          });
          await t.businessSettings.update({
            where: { businessId },
            data: {
              ...fields,
              hours: { open, close },
              visit: visitSchema.parse({
                ...data,
                verified: checked.parse(data.verified),
                hoursVerified: checked.parse(data.hoursVerified),
              }),
            },
          });
          break;
        }
        default:
          await operate(t, businessId, action, data);
      }
      await t.auditLog.create({
        data: { businessId, actorId: userId, action, target: id || businessId },
      });
    },
    { isolationLevel: "Serializable" },
  );
}
