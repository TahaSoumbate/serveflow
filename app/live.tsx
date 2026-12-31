"use client";
import { useRouter, usePathname } from "next/navigation";
import { useEffect } from "react";
export default function Live() {
  const path = usePathname(),
    router = useRouter();
  useEffect(() => {
    if (path === "/admin/login") return;
    let timer: number, debounce: number;
    function refresh() {
      if (document.visibilityState === "visible") router.refresh();
    }
    function schedule(ms: number) {
      clearInterval(timer);
      timer = window.setInterval(refresh, ms);
    }
    schedule(5000);
    const channel = path.startsWith("/admin")
      ? "staff"
      : path.split("/").find((v) => /^[a-f0-9]{64}$/.test(v)) || "menu";
    const source = new EventSource("/api/live?channel=" + channel);
    source.onmessage = (e) => {
      if (e.data === "fallback") {
        schedule(5000);
        source.close();
        return;
      }
      schedule(45000);
      clearTimeout(debounce);
      debounce = window.setTimeout(refresh, 200);
    };
    source.onerror = () => schedule(5000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      source.close();
      clearInterval(timer);
      clearTimeout(debounce);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router, path]);
  return null;
}
