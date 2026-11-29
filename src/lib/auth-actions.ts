"use server";

import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "./db";
import { passwordResetTokens, users } from "@/db/schema";
import { getSession } from "./session";
import { sendEmail } from "./email";
import { siteUrl } from "./site";

const safeNext = (v: FormDataEntryValue | null) => {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : "/account";
};
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const back = (path: string, error: string, extra = "") => redirect(`${path}?error=${encodeURIComponent(error)}${extra}`);

export async function login(form: FormData) {
  const email = str(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");
  const next = safeNext(form.get("next"));
  const user = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    back("/login", "That email and password don't match.", `&next=${encodeURIComponent(next)}`);
  }
  const session = await getSession();
  session.userId = user!.id;
  await session.save();
  redirect(next);
}

export async function signup(form: FormData) {
  const firstName = str(form, "firstName");
  const lastName = str(form, "lastName");
  const email = str(form, "email").toLowerCase();
  const phone = str(form, "phone") || null;
  const password = String(form.get("password") ?? "");
  if (!firstName || !lastName) back("/signup", "Please enter your first and last name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) back("/signup", "Please enter a valid email address.");
  if (password.length < 8 || !/\d/.test(password)) back("/signup", "Password needs at least 8 characters, including a number.");
  if (await db.query.users.findFirst({ where: eq(users.email, email) })) back("/signup", "An account with that email already exists. Try signing in.");

  const [user] = await db.insert(users).values({
    firstName, lastName, email, phone, passwordHash: await bcrypt.hash(password, 12), marketingOk: form.get("marketing") === "on",
  }).returning();
  const session = await getSession();
  session.userId = user.id;
  await session.save();
  redirect("/account?welcome=1");
}

export async function logout() {
  const session = await getSession();
  session.destroy();
  redirect("/");
}

const hash = (t: string) => crypto.createHash("sha256").update(t).digest("hex");

export async function requestReset(form: FormData) {
  const email = str(form, "email").toLowerCase();
  const user = email ? await db.query.users.findFirst({ where: eq(users.email, email) }) : null;
  if (user) {
    const token = crypto.randomBytes(32).toString("base64url");
    await db.insert(passwordResetTokens).values({
      userId: user.id, tokenHash: hash(token), expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    });
    await sendEmail(user.email, "Reset your Nyumbani password",
      `Hi ${user.firstName},\n\nUse this link to set a new password. It works for 30 minutes:\n${siteUrl()}/reset/${token}\n\nIf you didn't ask for this, you can ignore this email.`);
  }
  // Same answer either way, so nobody can test which emails have accounts.
  redirect("/reset?sent=1");
}

export async function resetPassword(form: FormData) {
  const token = str(form, "token");
  const password = String(form.get("password") ?? "");
  const record = await db.query.passwordResetTokens.findFirst({ where: eq(passwordResetTokens.tokenHash, hash(token)) });
  if (!record || record.usedAt || record.expiresAt < new Date()) back(`/reset/${token}`, "This link has expired. Ask for a new one.");
  if (password.length < 8 || !/\d/.test(password)) back(`/reset/${token}`, "Password needs at least 8 characters, including a number.");
  const passwordHash = await bcrypt.hash(password, 12);
  await db.transaction(async (tx) => {
    await tx.update(users).set({ passwordHash }).where(eq(users.id, record!.userId));
    await tx.update(passwordResetTokens).set({ usedAt: new Date() }).where(eq(passwordResetTokens.id, record!.id));
  });
  const session = await getSession();
  session.userId = record!.userId;
  await session.save();
  redirect("/account?reset=1");
}
