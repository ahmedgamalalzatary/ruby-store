"use client";

import { useActionState } from "react";
import { ORDER_STATUSES, STATUS_HINTS, STATUS_LABELS, type OrderStatus } from "@ruby/db/format";
import { changeStatus } from "./actions";

export function StatusPicker({ orderId, status }: { orderId: number; status: OrderStatus }) {
  const [error, action, pending] = useActionState(changeStatus, null);
  return (
    <form action={action} className="form">
      <input type="hidden" name="id" value={orderId} />
      <div className="steps" role="group" aria-label="غيّر الحالة">
        {ORDER_STATUSES.map((s) => (
          <button key={s} name="status" value={s} aria-pressed={s === status} disabled={pending}>
            <span>{STATUS_LABELS[s]}</span>
            <small>{STATUS_HINTS[s]}</small>
          </button>
        ))}
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <small style={{ color: "var(--muted)" }}>إلغاء الطلب بيرجّع قطعه للمخزون، ورجوعه من الإلغاء بيخصمها تاني.</small>
    </form>
  );
}
