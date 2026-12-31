import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { db } from "./db";
export const auth = betterAuth({
  database: prismaAdapter(db, { provider: "postgresql" }),
  emailAndPassword: { enabled: true, disableSignUp: true },
  session: { expiresIn: 28800, updateAge: 3600 },
  advanced: {
    database: { generateId: "uuid" },
    useSecureCookies: process.env.BETTER_AUTH_URL?.startsWith("https://"),
  },
  rateLimit: { enabled: true },
});
