import { staff } from "@/lib/access";
import { redirect } from "next/navigation";
export const dynamic = "force-dynamic";
export default async function Index() {
  const s = await staff();
  redirect(
    !s
      ? "/admin/login"
      : "/admin/" + (s.can("dashboard") ? "dashboard" : s.grants[0] || "login"),
  );
}
