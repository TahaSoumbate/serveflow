"use client";
import { useState } from "react";
export default function RequestForm() {
  const [msg, set] = useState("");
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault();
        set("Checking…");
        const f = e.currentTarget;
        try {
          const res = await fetch("/api/reservations", {
            method: "POST",
            body: JSON.stringify(Object.fromEntries(new FormData(f))),
          });
          if (res.ok) {
            set("Request received · awaiting confirmation");
            f.reset();
          } else set((await res.json()).error);
        } catch {
          set("Connection lost. Retry.");
        }
      }}
    >
      {Object.entries({
        name: "text",
        phone: "tel",
        email: "email",
        date: "date",
        time: "time",
        guests: "number",
      }).map(([name, type]) => (
        <label key={name} className="capitalize">
          {name}
          <input
            name={name}
            type={type}
            min={type === "number" ? 1 : undefined}
            required
          />
        </label>
      ))}
      <button disabled={msg === "Checking…"}>Request table</button>
      <p role="status">{msg}</p>
    </form>
  );
}
