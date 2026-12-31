import { readVisit, visitFields } from "@/lib/venue";
import { db, business } from "@/lib/db";
import { transitions } from "@/lib/orders";
import { Edit, Search } from "./components";
import { Field, Flag } from "./fields";
import { notFound } from "next/navigation";
export async function Work({ area, id }: { area: string; id?: string }) {
  const b = await business(),
    businessId = b.id,
    s = b.businessSettingsRows!,
    k = area === "kitchen";
  if (area === "settings") {
    const visit = readVisit(s.visit);
    const h = s.hours as { open: string; close: string };
    return (
      <Edit action="settings" id={s.id}>
        <Field name="name" value={b.name} />
        {(
          [
            "description",
            "address",
            "phone",
            "email",
            "logo",
            "currency",
            "timezone",
            "privacy",
            "terms",
          ] as const
        ).map((n) => (
          <Field
            key={n}
            name={n}
            type={
              ["description", "privacy", "terms"].includes(n) ? "area" : "text"
            }
            label={n === "address" ? "City and country" : n}
            value={
              n === "email" && /@example\.com$/i.test(s.email) ? "" : s[n] || ""
            }
          />
        ))}
        <h2>Visit Us &amp; footer</h2>
        <p>
          Leave unknown details blank. Enter both coordinates or neither. Use
          social handles without @.
        </p>
        {(Object.keys(visitFields) as (keyof typeof visitFields)[]).map(
          (key) => (
            <Field
              key={key}
              name={key}
              value={visit[key]}
              label={visitFields[key]}
            />
          ),
        )}
        <label>
          <input
            name="verified"
            type="checkbox"
            defaultChecked={visit.verified}
          />{" "}
          I verified the street, map and contact details for publication
        </label>
        <label>
          <input
            name="hoursVerified"
            type="checkbox"
            defaultChecked={visit.hoursVerified}
          />{" "}
          I verified these opening hours for every day of the week
        </label>
        <Field name="file" label="Upload logo" type="file" />
        <Field name="open" type="time" value={h.open} />
        <Field name="close" type="time" value={h.close} />
        {(["pickup", "dineIn", "reservations"] as const).map((n) => (
          <Flag key={n} name={n} on={s[n]} />
        ))}
      </Edit>
    );
  }
  if (area === "customers") {
    const customers = await db.customer.findMany({
      where: { businessId },
      include: { orderRows: true },
      orderBy: { createdAt: "desc" },
    });
    return (
      <Search
        rows={customers.map((c) => ({
          name: c.name + c.phone + c.id,
          node: (
            <details key={c.id}>
              <summary>
                {c.name} · {c.orderRows.length} orders
              </summary>
              {c.orderRows.map((o) => (
                <p key={o.id}>
                  {o.createdAt.toLocaleDateString()} · {o.status} ·{" "}
                  {o.total.toString()} {o.currency}
                </p>
              ))}
              <Edit action="customer" id={c.id}>
                <Field name="name" value={c.name} />
                <Field name="phone" value={c.phone} />
                <Field name="email" value={c.email || ""} />
              </Edit>
            </details>
          ),
        }))}
      />
    );
  }
  const orders = await db.order.findMany({
    where: {
      businessId,
      id,
      archived: false,
      ...(k ? { status: { in: ["Confirmed", "Preparing", "Ready"] } } : {}),
    },
    include: {
      customer: !k,
      orderItemRows: true,
      orderStatusHistoryRows: { orderBy: { createdAt: "asc" } },
    },
    orderBy: { createdAt: k ? "asc" : "desc" },
  });
  if (id && !orders.length) notFound();
  return (
    <>
      {!k && <a href="/menu">Create counter order ↗</a>}
      <Search
        rows={orders.map((o) => ({
          name: o.id + o.status + (o.customer?.name || ""),
          node: (
            <article key={o.id}>
              <h3>
                #{o.id.slice(0, 8)} · {o.mode} <mark>{o.status}</mark>
              </h3>
              {!k && (
                <a href={"/admin/orders/" + o.id}>
                  {o.customer?.name} · {o.total.toString()} {o.currency} →
                </a>
              )}
              {id && (
                <p>
                  {o.customer?.phone} {o.customer?.email}
                </p>
              )}
              {o.orderItemRows.map((l) => (
                <p key={l.id}>
                  {l.quantity} × {l.name} {(l.extras as string[]).join(", ")}
                </p>
              ))}
              <small>
                {o.orderStatusHistoryRows
                  .map(
                    (h) =>
                      h.status +
                      " " +
                      h.createdAt.toLocaleTimeString("en-GB", {
                        timeZone: s.timezone,
                      }),
                  )
                  .join(" → ")}
              </small>
              <div className="actions">
                {transitions[o.status]
                  .filter((v) => !k || ["Preparing", "Ready"].includes(v))
                  .map((v) => (
                    <Edit action="status" id={o.id} label={v} key={v}>
                      <input type="hidden" name="status" value={v} />
                    </Edit>
                  ))}
              </div>
              {id && (
                <>
                  <Edit action="note" id={id}>
                    <Field name="notes" value={o.notes} type="area" />
                  </Edit>
                  {!transitions[o.status].length && (
                    <Edit action="archive" id={id} label="Archive" />
                  )}
                </>
              )}
            </article>
          ),
        }))}
      />
    </>
  );
}
