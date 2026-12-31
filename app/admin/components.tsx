"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export function Edit({
  action,
  id,
  children,
  label = "Save",
}: {
  action: string;
  id?: string;
  children?: React.ReactNode;
  label?: string;
}) {
  const [msg, set] = useState(""),
    router = useRouter();
  return (
    <form
      className="edit"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        set("Saving…");
        try {
          const r = await fetch("/api/manage", {
            method: "POST",
            body: new FormData(form),
          });
          if (!r.ok) throw Error();
          if (!id) form.reset();
          set("Saved");
          router.refresh();
          setTimeout(() => set(""), 1800);
        } catch {
          set("Could not save. Check fields, access and linked records.");
        }
      }}
    >
      <input type="hidden" name="action" value={action} />
      {id && <input type="hidden" name="id" value={id} />}
      {children}
      <button disabled={msg === "Saving…"}>{label}</button>
      <span role="status">{msg}</span>
    </form>
  );
}
export function Search({
  rows,
}: {
  rows: { name: string; node: React.ReactNode }[];
}) {
  const [q, set] = useState("");
  const matches = rows.filter((row) =>
    row.name.toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <>
      <input
        aria-label="Search"
        placeholder="Search…"
        value={q}
        onChange={(e) => set(e.target.value)}
      />
      {matches.length ? (
        matches.map((r) => <div key={r.name}>{r.node}</div>)
      ) : (
        <p>No matching records.</p>
      )}
    </>
  );
}
