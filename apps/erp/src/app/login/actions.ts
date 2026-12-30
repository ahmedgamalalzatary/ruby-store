"use server";

import { redirect } from "next/navigation";
import { signIn, signOut } from "@ruby/db";
import { clearSession, sessionToken, setSession } from "@/lib/session";

// Slows down password guessing: a failed attempt waits before answering.
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function login(_prev: string | null, form: FormData): Promise<string | null> {
  const username = String(form.get("username") ?? "");
  const password = String(form.get("password") ?? "");
  if (!username || !password) return "اكتب اسم المستخدم وكلمة السر";
  let token: string | null;
  try {
    token = signIn(username, password);
  } catch {
    return "حساب الإدارة مش متظبط على السيرفر (ADMIN_USERNAME و ADMIN_PASSWORD)";
  }
  if (!token) {
    await wait(800);
    return "اسم المستخدم أو كلمة السر غلط";
  }
  await setSession(token);
  redirect("/orders");
}

export async function logout() {
  signOut(await sessionToken());
  await clearSession();
  redirect("/login");
}
