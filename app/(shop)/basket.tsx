"use client";
import { useEffect, useState } from "react";
import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import type { Dish } from "@/lib/catalog";
type Item = { id: string; options: string[]; quantity: number };
function read(): Item[] {
  try {
    return JSON.parse(localStorage.getItem("basket") || "[]");
  } catch {
    return [];
  }
}
function save(items: Item[]) {
  localStorage.setItem("basket", JSON.stringify(items));
  window.dispatchEvent(new Event("basket"));
}
function useItems() {
  const [items, set] = useState<Item[]>([]);
  useEffect(() => {
    function update() {
      set(read());
    }
    update();
    window.addEventListener("basket", update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener("basket", update);
      window.removeEventListener("storage", update);
    };
  }, []);
  return items;
}
export function Basket() {
  const items = useItems();
  return (
    <Link className="cta" href="/cart">
      <ShoppingBag size={18} />
      Basket · {items.reduce((n, x) => n + x.quantity, 0)}
    </Link>
  );
}
function unit(p: Dish, options: string[]) {
  return (
    p.price +
    p.options
      .filter((o) => options.includes(o.id))
      .reduce((n, o) => n + o.price, 0)
  );
}
export function Add({ p, c }: { p: Dish; c: string }) {
  const [options, set] = useState<string[]>([]);
  return (
    <div className="stack">
      {p.options.map((o) => (
        <label key={o.id}>
          <input
            type="checkbox"
            checked={options.includes(o.id)}
            onChange={(e) =>
              set(
                e.target.checked
                  ? [
                      ...options.filter(
                        (id) =>
                          o.kind !== "Option" ||
                          p.options.find((a) => a.id === id)?.kind !== "Option",
                      ),
                      o.id,
                    ]
                  : options.filter((id) => id !== o.id),
              )
            }
          />
          {o.name} +{o.price / 100} {c}
        </label>
      ))}
      <button
        disabled={!p.available}
        onClick={() => {
          save([...read(), { id: p.id, options, quantity: 1 }]);
          location.assign("/cart");
        }}
      >
        {p.available
          ? "Add to basket · " + unit(p, options) / 100 + " " + c
          : "Unavailable"}
      </button>
    </div>
  );
}
export function Cart({
  menu,
  c,
  modes,
  checkout,
}: {
  menu: Dish[];
  c: string;
  modes: string[];
  checkout: boolean;
}) {
  const items = useItems(),
    [error, set] = useState(""),
    [busy, wait] = useState(false),
    [key] = useState(() => crypto.randomUUID());
  const rows = items.map((i) => {
    const p = menu.find((p) => p.id === i.id);
    return {
      ...i,
      p,
      valid:
        p?.available &&
        i.options.every((id) => p.options.some((o) => o.id === id)),
      amount: p ? unit(p, i.options) : 0,
    };
  });
  if (!items.length)
    return (
      <p>
        Your basket is empty. <Link href="/menu">Browse menu →</Link>
      </p>
    );
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault();
        wait(true);
        try {
          const body = {
            ...Object.fromEntries(new FormData(e.currentTarget)),
            key,
            items: rows.map(({ p, amount, valid, ...i }) => ({
              ...i,
              unit:
                String(Math.trunc(amount / 100)) +
                "." +
                String(amount % 100).padStart(2, "0"),
            })),
          };
          const data = await (
            await fetch("/api/orders", {
              method: "POST",
              body: JSON.stringify(body),
            })
          ).json();
          if (!data.reference) set(data.error);
          else {
            save([]);
            location.assign("/order-confirmation/" + data.reference);
          }
        } catch {
          set("Connection failed. Retry.");
        } finally {
          wait(false);
        }
      }}
    >
      {rows.map((x, i) => (
        <div className="line" key={i}>
          <div>
            <strong>{x.p?.name || "Removed dish"}</strong>
            <p>
              {x.valid
                ? x.p?.options
                    .filter((o) => x.options.includes(o.id))
                    .map((o) => o.name)
                    .join(", ")
                : "Unavailable · remove this item"}
            </p>
          </div>
          <small>
            {(x.amount * x.quantity) / 100} {c}
          </small>
          {checkout ? (
            <span>× {x.quantity}</span>
          ) : (
            <>
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() =>
                  save(
                    items
                      .map((v, j) =>
                        j === i ? { ...v, quantity: v.quantity - 1 } : v,
                      )
                      .filter((v) => v.quantity),
                  )
                }
              >
                −
              </button>
              {x.quantity}
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={x.quantity >= 25}
                onClick={() =>
                  save(
                    items.map((v, j) =>
                      j === i ? { ...v, quantity: v.quantity + 1 } : v,
                    ),
                  )
                }
              >
                +
              </button>
            </>
          )}
        </div>
      ))}
      <h2>
        Total · {rows.reduce((n, x) => n + x.amount * x.quantity, 0) / 100} {c}
      </h2>
      {!modes.length ? (
        "Ordering is closed."
      ) : rows.every((x) => x.valid) ? (
        checkout ? (
          <>
            <label>
              Order type
              <select name="mode">
                {modes.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <label>
              Name
              <input name="name" required minLength={2} />
            </label>
            <label>
              Phone
              <input name="phone" type="tel" required />
            </label>
            <label>
              Email (optional)
              <input type="email" name="email" />
            </label>
            <p>
              Sample restaurant · use fictional details. Pay at the counter.
            </p>
            <button disabled={busy}>Place order</button>
            <span role="alert">{error}</span>
          </>
        ) : (
          <Link className="cta" href="/checkout">
            Checkout
          </Link>
        )
      ) : null}
      <Link href={checkout ? "/cart" : "/menu"}>
        {checkout ? "Edit basket" : "Add another dish"} →
      </Link>
    </form>
  );
}
