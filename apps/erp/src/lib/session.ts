import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminForSession, SESSION_DAYS, type Admin } from "@ruby/db";

const COOKIE = "ruby_erp_session";

export async function sessionToken(): Promise<string | undefined> {
  return (await cookies()).get(COOKIE)?.value;
}

export async function setSession(token: string) {
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 86_400,
  });
}

export async function clearSession() {
  (await cookies()).delete(COOKIE);
}

/** The signed-in admin, or a redirect to the sign-in page. Every page and action calls this. */
export async function requireAdmin(): Promise<Admin> {
  const admin = adminForSession(await sessionToken());
  if (!admin) redirect("/login");
  return admin;
}
