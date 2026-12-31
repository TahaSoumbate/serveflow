import { headers } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { auth } from "./auth";
import { business, db } from "./db";
export async function staff() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const b = await business();
  const member = await db.userRole.findFirst({
    where: { businessId: b.id, userId: session.user.id, active: true },
    include: {
      role: {
        include: { rolePermissionRows: { include: { permission: true } } },
      },
    },
  });
  if (!member) return null;
  const grants = member.role.rolePermissionRows.map((p) => p.permission.code);
  return {
    businessId: b.id,
    userId: member.userId,
    name: session.user.name,
    role: member.role.name,
    grants,
    can: (code: string) =>
      member.role.name === "Administrator" ||
      (code !== "staff" && grants.includes(code)),
  };
}
export async function guard(code: string) {
  const s = await staff();
  if (!s) redirect("/admin/login");
  if (!s.can(code)) notFound();
  return s;
}
