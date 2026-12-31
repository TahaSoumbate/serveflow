import { business, db } from "@/lib/db";
import { Prisma } from "@prisma/client";
export async function Report() {
  const b = await business(),
    businessId = b.id,
    s = b.businessSettingsRows!;
  const day = (d: Date) =>
    d.toLocaleDateString("sv-SE", { timeZone: s.timezone });
  const today = day(new Date());
  const orders = await db.order.findMany({
    where: { businessId },
    include: { orderItemRows: true },
    orderBy: { createdAt: "desc" },
  });
  const current = orders.filter((o) => day(o.createdAt) === today);
  const done = current.filter(
    (o) => o.status === "Completed" && o.currency === s.currency,
  );
  const total = done.reduce((n, o) => n.plus(o.total), new Prisma.Decimal(0));
  const items = new Map<string, number>();
  const dates = new Map<string, Prisma.Decimal>();
  for (const o of orders)
    if (o.status === "Completed" && o.currency === s.currency) {
      const d = day(o.createdAt);
      dates.set(d, o.total.plus(dates.get(d) || 0));
      for (const i of o.orderItemRows)
        items.set(i.name, (items.get(i.name) || 0) + i.quantity);
    }
  const stock = await db.ingredient.findMany({
    where: { businessId, stock: { lte: db.ingredient.fields.minimum } },
  });
  return (
    <>
      <p>
        Today · {today} · {s.currency}
      </p>
      <div className="stats">
        {Object.entries({
          Revenue: total.toFixed(2),
          Orders: current.length,
          Pending: current.filter((o) => o.status === "Pending").length,
          Completed: done.length,
          "Average sale": done.length
            ? total.dividedBy(done.length).toFixed(2)
            : "—",
        }).map(([k, v]) => (
          <article key={k}>
            {k}
            <h2>{v}</h2>
          </article>
        ))}
      </div>
      <article>
        <h3>Sales by order date · completed orders</h3>
        {!dates.size && "No completed sales yet."}
        {Array.from(dates)
          .slice(0, 14)
          .map(([d, n]) => (
            <p key={d}>
              {d}{" "}
              <meter
                min={0}
                max={Math.max(
                  1,
                  ...Array.from(dates.values(), (v) => v.toNumber()),
                )}
                value={n.toNumber()}
              />{" "}
              {n.toFixed(2)}
            </p>
          ))}
      </article>
      <article>
        <h3>Best sellers</h3>
        {Array.from(items)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([i, n]) => (
            <p key={i}>
              {i} · {n}
            </p>
          ))}
        {!items.size && "No sales yet."}
      </article>
      <article>
        <h3>Recent orders</h3>
        <table>
          <tbody>
            {orders.slice(0, 6).map((o) => (
              <tr key={o.id}>
                <td>#{o.id.slice(0, 8)}</td>
                <td>{o.status}</td>
                <td>
                  {o.total.toString()} {o.currency}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!orders.length && "No orders yet."}
      </article>
      <article>
        <h3>Low stock</h3>
        {stock.map((i) => (
          <p key={i.id}>
            {i.name} · {i.stock.toString()} {i.unit}
          </p>
        ))}
        {!stock.length && "No alerts"}
      </article>
    </>
  );
}
