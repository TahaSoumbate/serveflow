import { business } from "@/lib/db";
import { Basket } from "./basket";
import Link from "next/link";
import { UtensilsCrossed } from "lucide-react";
import { Footer } from "./hospitality";
import { venue } from "@/lib/venue";
import "./shop.css";
import "./hospitality.css";
export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return { title: (await business()).name, referrer: "no-referrer" as const };
}
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const b = await business(),
    s = b.businessSettingsRows!;
  return (
    <div className="shop">
      <header id="top">
        <Link href="/" className="brand">
          {s.logo ? (
            <img width="36" src={s.logo} alt="" />
          ) : (
            <UtensilsCrossed />
          )}
          {b.name}
        </Link>
        <nav>
          <Link href="/#favourites">Menu</Link>
          {s.reservations && <Link href="/#reservations">Reservations</Link>}
          <Link href="/#about">About Us</Link>
          <Link href="/#visit">Visit Us</Link>
        </nav>
        <Basket />
      </header>
      <main>{children}</main>
      <Footer name={b.name} place={venue(s)}/>
    </div>
  );
}
