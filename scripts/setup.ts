import "dotenv/config";
import { hashPassword } from "better-auth/crypto";
import { z } from "zod";
import { db } from "../lib/db";
async function main() {
  const email = z.email().parse(process.env.ADMIN_EMAIL).toLowerCase();
  const password = await hashPassword(
    z.string().min(16).max(128).parse(process.env.ADMIN_PASSWORD),
  );
  await db.$transaction(
    async (t) => {
      const b = await t.business.create({
        data: {
          slug: z.string().min(1).parse(process.env.BUSINESS_SLUG),
          name: "Olive & Ember",
        },
      });
      const businessId = b.id;
      await t.businessSettings.create({
        data: {
          businessId,
          hours: { open: "00:00", close: "23:59" },
          address: "Casablanca, Morocco",
          phone: "",
          email: "hello@example.com",
          description:
            "Seasonal plates, hand-stretched pizzas and good coffee in Casablanca.",
          privacy:
            "This demonstration stores contact information to manage orders and reservations. Use sample information only.",
          terms:
            "Demonstration only. No actual food is supplied and no online payments are taken.",
        },
      });
      const user = await t.user.create({
        data: { name: "Owner", email, emailVerified: true },
      });
      await t.account.create({
        data: {
          accountId: user.id,
          userId: user.id,
          providerId: "credential",
          password,
        },
      });
      const manager = [
        "dashboard",
        "orders",
        "kitchen",
        "menu",
        "customers",
        "inventory",
        "reservations",
        "analytics",
        "promotions",
      ];
      for (const [name, codes] of Object.entries({
        Administrator: [...manager, "settings", "staff"],
        Manager: manager,
        "Order staff": ["orders"],
        "Kitchen staff": ["kitchen"],
      })) {
        const role = await t.role.create({ data: { businessId, name } });
        for (const code of codes) {
          const p = await t.permission.upsert({
            where: { code },
            create: { code },
            update: {},
          });
          await t.rolePermission.create({
            data: { businessId, roleId: role.id, permissionId: p.id },
          });
        }
        if (name === "Administrator")
          await t.userRole.create({
            data: { businessId, userId: user.id, roleId: role.id },
          });
      }
    },
    { timeout: 30000 },
  );
}
main()
  .catch(() => {
    console.error(
      "Setup failed. Check database, unique business, email and password (16–128 characters).",
    );
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
