import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { adminForSession } from "@ruby/db";
import { sessionToken } from "@/lib/session";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "تسجيل الدخول" };

export default async function LoginPage() {
  if (adminForSession(await sessionToken())) redirect("/orders");
  return (
    <div className="login">
      <div className="login-box">
        <LoginForm />
      </div>
      <div className="login-art" aria-hidden="true">
        <svg viewBox="0 0 40 40">
          <rect x="8" y="2" width="25" height="36" rx="8" fill="#c8102e" />
          <path d="M12.5 11.2 15.4 7.6h6.2l2.9 3.6-6 7.2-6-7.2Z" fill="#fff" />
          <path d="M12.5 11.2h12M15.4 7.6l3.1 3.6 3.1-3.6M18.5 11.2v7.2" stroke="#c8102e" strokeWidth=".9" fill="none" />
        </svg>
      </div>
    </div>
  );
}
