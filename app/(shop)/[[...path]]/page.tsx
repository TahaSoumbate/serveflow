import { About, Location } from "../hospitality";
import { venue } from "@/lib/venue";
import { notFound, redirect } from "next/navigation";
import RequestForm from "../reservations/request";
import { business, db } from "@/lib/db";
import { catalog } from "@/lib/catalog";
import { openNow } from "@/lib/orders";
import { Cart, Add } from "../basket";
import Link from "next/link";
import { ArrowUpRight, Clock } from "lucide-react";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<{ category?: string }>;
}) {
  const [page = "", slug, extra] = (await params).path || [];
  if (
    extra ||
    (slug && !["menu", "order-confirmation", "track"].includes(page))
  )
    notFound();
  const b = await business(),
    s = b.businessSettingsRows!,
    businessId = b.id,
    c = s.currency;
  const hours = s.hours as { open: string; close: string };
  const open = openNow(hours, s.timezone);
  const place=venue(s);
  if (["track", "order-confirmation"].includes(page)) {
    if (!slug || !/^([a-f0-9]{64})$/.test(slug)) notFound();
    const order = await db.order.findFirst({
      where: { businessId, reference: slug },
      include: {
        orderItemRows: true,
        orderStatusHistoryRows: { orderBy: { createdAt: "asc" } },
      },
    });
    if (!order) notFound();
    return (
      <section className="narrow stack">
        <small>
          {order.mode} · #{order.id.slice(0, 8)}
        </small>
        <h1>{page === "track" ? "Your order" : "Order received"}</h1>
        <h2>{order.status}</h2>
        {order.orderItemRows.map((i) => (
          <p key={i.id}>
            {i.quantity} × {i.name} · {(i.extras as string[]).join(", ")}{" "}
            {i.price.times(i.quantity).toString()} {order.currency}
          </p>
        ))}
        <strong>
          Total · {order.total.toString()} {order.currency}
        </strong>
        {page === "track" ? (
          order.orderStatusHistoryRows.map((h) => (
            <p key={h.id}>
              {h.status} ·{" "}
              {h.createdAt.toLocaleTimeString("en-GB", {
                timeZone: s.timezone,
              })}
            </p>
          ))
        ) : (
          <Link className="cta" href={"/track/" + slug}>
            Track order
          </Link>
        )}
        <p>Keep this private link to return to your order.</p>
      </section>
    );
  }
  if (page === "about") redirect("/#about");
  if (page === "contact") redirect("/#visit");
  const info: Record<string, string> = {
    privacy: s.privacy,
    terms: s.terms,
  };
  if (Object.hasOwn(info, page))
    return (
      <section className="narrow stack">
        <h1 className="capitalize">{page}</h1>
        <p className="whitespace-pre-line">{info[page]}</p>
      </section>
    );
  if (!["", "menu", "cart", "checkout"].includes(page)) notFound();
  const menu = await catalog();
  if (page === "cart" || page === "checkout")
    return (
      <section className="narrow stack">
        <h1>{page === "cart" ? "Your basket" : "Checkout"}</h1>
        <Cart
          menu={menu}
          checkout={page === "checkout"}
          c={c}
          modes={
            open
              ? [
                  ...(s.pickup ? ["Pickup"] : []),
                  ...(s.dineIn ? ["Dine-in"] : []),
                ]
              : []
          }
        />
      </section>
    );
  if (slug) {
    const p = menu.find((d) => d.slug === slug);
    if (!p) notFound();
    return (
      <section className="split">
        {p.image && <img src={p.image} alt={p.name} />}
        <div className="stack">
          <Link href="/menu">← Menu</Link>
          <small>
            {p.category} · {p.minutes} min
          </small>
          <h1>{p.name}</h1>
          <p>{p.description}</p>
          <Add p={p} c={c} />
        </div>
      </section>
    );
  }
  const category = (await searchParams).category;
  const list = page
    ? menu.filter((d) => !category || d.category === category)
    : menu.filter((d) => d.featured);
  const now = new Date();
  const offers = await db.promotion.findMany({
    where: {
      businessId,
      published: true,
      startsAt: { lte: now },
      endsAt: { gte: now },
    },
  });
  return (
    <>
      {!page && (
        <section className="hero">
          <div>
            <small>
              <i />
              {place.hoursVerified ? (open ? "Open now" : "Closed now") : "Sample hours"} · {hours.open} –{" "}
              {hours.close}
            </small>
            <h1>
              Fresh from
              <br />
              the <em>fire.</em>
            </h1>
            <p>{s.description}</p>
            <Link className="cta" href="#favourites">
              Explore menu <ArrowUpRight size={19} />
            </Link>
            {s.reservations && (
              <Link className="book" href="#reservations">
                Reserve a table
              </Link>
            )}
          </div>
          <figure>
            <img
              src="/dish1.jpg"
              alt="A sharing plate of grilled chicken and toasted bread"
            />
            <figcaption>✳ &nbsp; {s.address}</figcaption>
          </figure>
        </section>
      )}
      {offers.map((o) => (
        <aside key={o.id} className="panel">
          <h3>{o.name}</h3>
          {o.description}
        </aside>
      ))}
      <div className="line" id={page ? undefined : "favourites"}>
        {page ? <h1>Our menu</h1> : <h2>House favourites</h2>}
        {!page && <Link href="/menu">View Full Menu <span aria-hidden="true">↗</span></Link>}
      </div>
      {page && (
        <div className="filters">
          {["", ...new Set(menu.map((d) => d.category))].map((k) => (
            <Link
              key={k}
              aria-current={(category || "") === k ? "page" : undefined}
              href={k ? "/menu?category=" + encodeURIComponent(k) : "/menu"}
            >
              {k || "All dishes"}
            </Link>
          ))}
        </div>
      )}
      <div className="dishes">
        {list.map((p) => (
          <Link key={p.id} href={"/menu/" + p.slug}>
            {p.image && <img src={p.image} alt={p.name} />}
            <div className="line">
              <h3>{p.name}</h3>
              <b>
                {p.price / 100} {c}
              </b>
            </div>
            <p>{p.description}</p>
            <small>
              <Clock size={14} /> {p.minutes} min{" "}
              {!p.available && " · Unavailable"}
            </small>
          </Link>
        ))}
      </div>
      {!list.length && <p>No dishes in this selection.</p>}
      {!page && (
        <>
          {s.reservations && (
            <section id="reservations" className="home-section booking-block">
              <div className="stack">
                <h2>Reserve a table</h2>
                <p>Tables are reserved for 90 minutes. Choose a time between {hours.open} and {hours.close} ({s.timezone}).</p>
                <small>Demo only · Please use fictional details.</small>
              </div>
              <RequestForm />
            </section>
          )}
          <About name={b.name} reservations={s.reservations}/>
          <Location name={b.name} place={place} open={open}/>
        </>
      )}
    </>
  );
}
