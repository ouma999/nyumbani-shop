import { getIronSession, type SessionOptions } from "iron-session";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "./db";
import { users } from "@/db/schema";

export type SessionData = { userId?: string };

const options = (): SessionOptions => {
  const password = process.env.SESSION_SECRET;
  if (!password || password.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters");
  return {
    password,
    cookieName: "nyumbani_session",
    cookieOptions: { secure: process.env.NODE_ENV === "production", httpOnly: true, sameSite: "lax" },
  };
};

export async function getSession() {
  return getIronSession<SessionData>(await cookies(), options());
}

export async function currentUser() {
  const session = await getSession();
  if (!session.userId) return null;
  return (await db.query.users.findFirst({ where: eq(users.id, session.userId) })) ?? null;
}

export async function isAdmin() {
  const user = await currentUser();
  if (!user) return false;
  const admins = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  return admins.includes(user.email.toLowerCase());
}
