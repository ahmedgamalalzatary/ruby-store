import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { adminForSession } from "@ruby/db";
import { sessionToken } from "@/lib/session";
import { BrandMark } from "@/components/BrandMark";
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
        <BrandMark />
        <p dir="ltr" lang="en">
          Ruby <em>Store</em>
        </p>
      </div>
    </div>
  );
}
