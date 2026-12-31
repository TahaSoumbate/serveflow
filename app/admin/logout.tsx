"use client";
export default function Logout() {
  return (
    <button
      onClick={async () => {
        try {
          if (
            (
              await fetch("/api/auth/sign-out", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: "{}",
              })
            ).ok
          )
            return location.replace("/admin/login");
        } catch {}
        alert("Unable to sign out. Retry.");
      }}
    >
      Sign out
    </button>
  );
}
