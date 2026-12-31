import "dotenv/config";
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { db, business } from "../lib/db";
import { manage } from "../lib/manage";
import { order } from "../lib/orders";
import { randomUUID } from "node:crypto";
after(() => db.$disconnect());
test("reject empty checkout", async () => {
  await assert.rejects(order({}));
});
test(
  "database integrity and kitchen lifecycle",
  { skip: process.env.TEST_DATABASE !== "local" },
  async () => {
    const businessId = (await business()).id;
    const owner = await db.userRole.findFirstOrThrow({
      where: { businessId, role: { name: "Administrator" } },
    });
    const actor = {
      businessId,
      userId: owner.userId,
      name: "test",
      role: "Kitchen staff",
      grants: ["kitchen"],
      can: (c: string) => c === "kitchen",
    };
    const admin = { ...actor, can: () => true };
    const name = "QA " + randomUUID();
    const p = await db.product.findFirstOrThrow({
      where: { businessId, published: true, available: true },
    });
    const key = randomUUID();
    const input = {
      key,
      name,
      phone: "0600000000",
      mode: "Pickup",
      items: [{ id: p.id, unit: p.price.toFixed(2), quantity: 2, options: [] }],
    };
    await assert.rejects(manage(actor, "category", { name }));
    await assert.rejects(
      order({ ...input, items: [{ ...input.items[0], unit: "-1" }] }),
    );
    await order(input);
    await assert.rejects(order(input));
    await assert.rejects(
      manage(actor, "status", { id: key, status: "Completed" }),
    );
    await assert.rejects(
      manage(actor, "status", { id: key, status: "Confirmed" }),
    );
    await manage(admin, "status", { id: key, status: "Confirmed" });
    await manage(admin, "ingredient", { name, unit: "g", minimum: "1" });
    const i = await db.ingredient.findFirstOrThrow({
      where: { businessId, name },
    });
    await manage(admin, "recipe", {
      ingredientId: i.id,
      productId: p.id,
      quantity: "2",
    });
    await assert.rejects(
      manage(actor, "status", { id: key, status: "Preparing" }),
    );
    await manage(admin, "stock", { id: i.id, delta: "10", reason: "delivery" });
    await manage(actor, "status", { id: key, status: "Preparing" });
    await assert.rejects(
      manage(actor, "status", { id: key, status: "Preparing" }),
    );
    assert.equal(
      (
        await db.ingredient.findUniqueOrThrow({ where: { id: i.id } })
      ).stock.toString(),
      "6",
    );
    await manage(actor, "status", { id: key, status: "Ready" });
    await manage(admin, "status", { id: key, status: "Completed" });
    await db.recipe.deleteMany({ where: { ingredientId: i.id, businessId } });
    await order({ ...input, key: randomUUID() });
    const matching = await db.customer.findMany({
      where: { businessId, name },
      include: { orderRows: true },
    });
    assert.equal(matching.length, 1);
    assert.equal(matching[0].orderRows.length, 2);
  },
);
