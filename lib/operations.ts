import { Prisma } from "@prisma/client";
import { z } from "zod";
import { hashPassword } from "better-auth/crypto";
const label = z.string().trim().min(1).max(150);
const qty = z.string().regex(/^\d{1,9}(\.\d{1,3})?$/);
const uuid = z.uuid();
export const operations: Record<string, string> = {
  stock: "inventory",
  ingredient: "inventory",
  recipe: "inventory",
  table: "reservations",
  reservation: "reservations",
  promotion: "promotions",
  member: "staff",
  permissions: "staff",
};
export async function operate(
  t: Prisma.TransactionClient,
  businessId: string,
  action: string,
  d: Record<string, string>,
) {
  const id = d.id ? uuid.parse(d.id) : undefined;
  const where = { businessId, id: id || "" };
  switch (action) {
    case "stock": {
      const delta = new Prisma.Decimal(
        z
          .string()
          .regex(/^-?\d{1,9}(\.\d{1,3})?$/)
          .parse(d.delta),
      );
      const updated = await t.ingredient.update({
        where,
        data: { stock: { increment: delta } },
      });
      if (updated.stock.lt(0) || delta.isZero()) throw Error();
      await t.stockMovement.create({
        data: {
          businessId,
          ingredientId: updated.id,
          delta,
          reason: label.parse(d.reason),
        },
      });
      break;
    }
    case "ingredient": {
      const values = z
        .object({ name: label, unit: label, minimum: qty })
        .parse(d);
      if (id) await t.ingredient.update({ where, data: values });
      else
        await t.ingredient.create({
          data: { businessId, ...values, stock: 0 },
        });
      break;
    }
    case "recipe": {
      const values = z
        .object({ ingredientId: uuid, productId: uuid, quantity: qty })
        .parse(d);
      if (Number(values.quantity) === 0)
        await t.recipe.deleteMany({
          where: {
            businessId,
            productId: values.productId,
            ingredientId: values.ingredientId,
          },
        });
      else
        await t.recipe.upsert({
          where: {
            businessId,
            productId_ingredientId: {
              productId: values.productId,
              ingredientId: values.ingredientId,
            },
          },
          create: { businessId, ...values },
          update: { quantity: values.quantity },
        });
      break;
    }
    case "table":
      await t.restaurantTable.create({
        data: {
          businessId,
          name: label.parse(d.name),
          capacity: z.coerce.number().int().min(1).max(100).parse(d.capacity),
        },
      });
      break;
    case "reservation":
      await t.reservation.update({
        where: { ...where, status: { not: "Cancelled" } },
        data: { status: z.enum(["Confirmed", "Cancelled"]).parse(d.status) },
      });
      break;
    case "promotion": {
      const values = z
        .object({
          name: label,
          description: label,
          startsAt: z.coerce.date(),
          endsAt: z.coerce.date(),
        })
        .parse(d);
      if (values.startsAt >= values.endsAt) throw Error();
      const data = { ...values, published: d.published === "on" };
      if (id) await t.promotion.update({ where, data });
      else await t.promotion.create({ data: { businessId, ...data } });
      break;
    }
    case "member": {
      const role = await t.role.findFirstOrThrow({
        where: {
          businessId,
          id: uuid.parse(d.roleId),
          name: { not: "Administrator" },
        },
      });
      if (id)
        await t.userRole.update({
          where: { ...where, role: { name: { not: "Administrator" } } },
          data: { roleId: role.id, active: d.active === "on" },
        });
      else {
        const u = await t.user.create({
          data: {
            email: z.email().parse(d.email).toLowerCase(),
            name: label.parse(d.name),
          },
        });
        await t.account.create({
          data: {
            accountId: u.id,
            userId: u.id,
            providerId: "credential",
            password: await hashPassword(
              z.string().min(16).max(128).parse(d.password),
            ),
          },
        });
        await t.userRole.create({
          data: { businessId, userId: u.id, roleId: role.id },
        });
      }
      break;
    }
    case "permissions": {
      const role = await t.role.findFirstOrThrow({
        where: { ...where, name: { not: "Administrator" } },
      });
      const permissions = (await t.permission.findMany()).filter(
        (p) => p.code !== "staff" && d[p.code] === "on",
      );
      if (!permissions.length) throw Error();
      await t.rolePermission.deleteMany({
        where: { businessId, roleId: role.id },
      });
      await t.rolePermission.createMany({
        data: permissions.map((p) => ({
          businessId,
          roleId: role.id,
          permissionId: p.id,
        })),
      });
      break;
    }
    default:
      throw Error();
  }
}
