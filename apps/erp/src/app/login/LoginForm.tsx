"use client";

import { useActionState } from "react";
import { login } from "./actions";

export function LoginForm() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="form">
      <div>
        <h1>إدارة روبي ستور</h1>
        <p>سجّل دخولك عشان تدير الطلبات والمنتجات والأقسام.</p>
      </div>
      <div className="field">
        <label htmlFor="username">اسم المستخدم</label>
        <input id="username" name="username" className="input" autoComplete="username" dir="ltr" required autoFocus />
      </div>
      <div className="field">
        <label htmlFor="password">كلمة السر</label>
        <input
          id="password"
          name="password"
          type="password"
          className="input"
          autoComplete="current-password"
          dir="ltr"
          required
        />
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button className="btn btn-primary" disabled={pending}>
        {pending ? "بندخّلك…" : "دخول"}
      </button>
    </form>
  );
}
