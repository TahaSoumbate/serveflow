import { business } from "@/lib/db";
import { notFound, redirect } from "next/navigation";
export default async function Page() {
  const s = (await business()).businessSettingsRows!;
  if (!s.reservations) notFound();
  redirect("/#reservations");
}
