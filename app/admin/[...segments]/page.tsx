import { Operations } from "../operations";
import { guard } from "@/lib/access";
import { notFound } from "next/navigation";
import { z } from "zod";
import Logout from "../logout";
import { Menu } from "../menu";
import { Work } from "../work";
import { Report } from "../report";
import "../staff.css";
const areas = [
  "dashboard",
  "orders",
  "kitchen",
  "menu",
  "customers",
  "inventory",
  "reservations",
  "promotions",
  "analytics",
  "staff",
  "settings",
];
export default async function Page({
  params,
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
  params: Promise<{ segments: string[] }>;
}) {
  const { segments } = await params;
  const [area, id, extra] = segments;
  if (
    !areas.includes(area) ||
    extra ||
    (id &&
      !(
        (area === "orders" && z.uuid().safeParse(id).success) ||
        (area === "menu" && ["categories", "products"].includes(id))
      ))
  )
    notFound();
  const user = await guard(area);
  return (
    <div className="workspace">
      <aside>
        <strong>◒ ServeFlow</strong>
        {areas
          .filter((a) => user.can(a))
          .map((a) => (
            <a
              key={a}
              aria-current={a === area ? "page" : undefined}
              href={"/admin/" + a}
            >
              {a}
            </a>
          ))}
      </aside>
      <main>
        <header>
          {user.name} · {user.role}
          <Logout />
        </header>
        <h1>{id && area === "menu" ? id : area}</h1>
        {area === "menu" ? (
          <Menu businessId={user.businessId} tab={id} />
        ) : ["dashboard", "analytics"].includes(area) ? (
          <Report />
        ) : ["inventory", "staff", "reservations", "promotions"].includes(
            area,
          ) ? (
          <Operations area={area} date={(await searchParams).date} />
        ) : (
          <Work area={area} id={id} />
        )}
      </main>
    </div>
  );
}
