"use client";
import { useState } from "react";
export default function Login() {
  const [error, set] = useState("");
  return (
    <main className="center">
      <form
        className="panel"
        onSubmit={async (e) => {
          e.preventDefault();
          set("Signing in…");
          try {
            const r = await fetch("/api/auth/sign-in/email", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(
                Object.fromEntries(new FormData(e.currentTarget)),
              ),
            });
            if (r.ok) location.assign("/admin");
            else set("Sign-in failed. Check your credentials.");
          } catch {
            set("Connection failed. Please retry.");
          }
        }}
      >
        <strong>ServeFlow / Staff</strong>
        <h1>Welcome back</h1>
        <label>
          Email
          <input name="email" type="email" required autoComplete="username" />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            required
            autoComplete="current-password"
          />
        </label>
        <button>Sign in</button>
        <p role="status">{error}</p>
      </form>
    </main>
  );
}
