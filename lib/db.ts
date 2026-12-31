import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
const g = globalThis as typeof globalThis & { prisma?: PrismaClient };
export const db = (g.prisma ??= new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
}));
export const business = () =>
  db.business.findUniqueOrThrow({
    where: { slug: process.env.BUSINESS_SLUG || "" },
    include: { businessSettingsRows: true },
  });
