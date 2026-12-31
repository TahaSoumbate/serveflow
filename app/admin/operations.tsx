import { business, db } from "@/lib/db";
import { Edit } from "./components";
import { Field, Flag } from "./fields";
export async function Operations({
  area,
  date,
}: {
  area: string;
  date?: string;
}) {
  const b = await business(),
    businessId = b.id,
    s = b.businessSettingsRows!,
    where = { businessId };
  if (area === "reservations") {
    const day = (d: Date) =>
      d.toLocaleDateString("sv-SE", { timeZone: s.timezone });
    const rows = await db.reservation.findMany({
      where,
      include: { customer: true, table: true },
      orderBy: { startsAt: "asc" },
    });
    return (
      <>
        <form>
          <label>
            Calendar · {s.timezone}
            <input type="date" name="date" defaultValue={date} />
          </label>
          <button>Show day</button> <a href="/admin/reservations">All dates</a>
        </form>
        <Edit action="table" label="Add table">
          <Field name="name" />
          <Field name="capacity" type="number" />
        </Edit>
        {!rows.some((r) => !date || day(r.startsAt) === date) &&
          "No reservations."}
        {rows
          .filter((r) => !date || day(r.startsAt) === date)
          .map((r) => (
            <article key={r.id}>
              <h3>
                {r.startsAt.toLocaleString("en-GB", { timeZone: s.timezone })} ·{" "}
                {r.table.name} · {r.guests} guests
              </h3>
              {r.customer.name} · {r.customer.phone} · {r.customer.email} ·{" "}
              {r.status}
              {r.status !== "Cancelled" && (
                <Edit action="reservation" id={r.id}>
                  <select aria-label="Status" name="status">
                    <option>Confirmed</option>
                    <option>Cancelled</option>
                  </select>
                </Edit>
              )}
            </article>
          ))}
      </>
    );
  }
  if (area === "inventory") {
    const ingredients = await db.ingredient.findMany({
      where,
      include: {
        stockMovementRows: { take: 20, orderBy: { createdAt: "desc" } },
        recipeRows: { include: { product: true } },
      },
    });
    const products = await db.product.findMany({ where });
    return (
      <>
        <Edit action="ingredient" label="Create ingredient">
          <Field name="name" />
          <Field name="unit" />
          <Field name="minimum" />
        </Edit>
        {ingredients.map((i) => (
          <article key={i.id}>
            <h3>
              {i.name} · {i.stock.toString()} {i.unit}{" "}
              {i.stock.lte(i.minimum) && "· Low stock"}
            </h3>
            <Edit action="stock" id={i.id} label="Adjust">
              <Field name="delta" label="Change (+ or − units)" />
              <Field name="reason" />
            </Edit>
            <details>
              <summary>Recipes and adjustments</summary>
              <Edit action="ingredient" id={i.id}>
                <Field name="name" value={i.name} />
                <Field name="unit" value={i.unit} />
                <Field name="minimum" value={i.minimum.toString()} />
              </Edit>
              <Edit action="recipe" label="Set recipe">
                <input type="hidden" name="ingredientId" value={i.id} />
                <select aria-label="Product" name="productId">
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <Field name="quantity" label="Per dish · 0 to unlink" />
              </Edit>
              {i.recipeRows.map((r) => (
                <p key={r.id}>
                  {r.product.name} · {r.quantity.toString()}
                </p>
              ))}
              {i.stockMovementRows.map((m) => (
                <p key={m.id}>
                  {m.createdAt.toISOString()} · {m.reason} ·{" "}
                  {m.delta.toString()}
                </p>
              ))}
            </details>
          </article>
        ))}
      </>
    );
  }
  if (area === "promotions") {
    const promos = await db.promotion.findMany({ where });
    return (
      <>
        {[undefined, ...promos].map((p) => (
          <Edit
            key={p?.id || "new"}
            action="promotion"
            id={p?.id}
            label={p ? "Save" : "Create announcement"}
          >
            <Field name="name" value={p?.name} />
            <Field name="description" value={p?.description} />
            {(["startsAt", "endsAt"] as const).map((n) => (
              <Field
                name={n}
                key={n}
                type="date"
                label={n + " · midnight UTC"}
                value={p?.[n].toISOString().slice(0, 10)}
              />
            ))}
            <Flag name="published" on={!!p?.published} />
          </Edit>
        ))}
      </>
    );
  }
  const roles = await db.role.findMany({
    where: { businessId, name: { not: "Administrator" } },
    include: { rolePermissionRows: true },
  });
  const perms = await db.permission.findMany({
    where: { code: { not: "staff" } },
  });
  const members = await db.userRole.findMany({
    where: { businessId, role: { name: { not: "Administrator" } } },
    include: { user: true },
  });
  const select = (id?: string) => (
    <select aria-label="Role" name="roleId" defaultValue={id}>
      {roles.map((r) => (
        <option key={r.id} value={r.id}>
          {r.name}
        </option>
      ))}
    </select>
  );
  return (
    <>
      <Edit action="member" label="Create staff account">
        <Field name="name" />
        <Field name="email" type="email" />
        <Field
          name="password"
          label="Password · 16+ characters"
          type="password"
        />
        {select()}
      </Edit>
      {members.map((m) => (
        <Edit key={m.id} action="member" id={m.id}>
          {m.user.name}
          {select(m.roleId)}
          <Flag name="active" on={m.active} />
        </Edit>
      ))}
      <h2>Role permissions</h2>
      {roles.map((r) => (
        <details key={r.id}>
          <summary>{r.name}</summary>
          <Edit action="permissions" id={r.id}>
            {perms.map((p) => (
              <Flag
                key={p.id}
                name={p.code}
                on={r.rolePermissionRows.some((g) => g.permissionId === p.id)}
              />
            ))}
          </Edit>
        </details>
      ))}
    </>
  );
}
