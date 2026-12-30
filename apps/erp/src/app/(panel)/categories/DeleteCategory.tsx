"use client";

import { startTransition, useActionState } from "react";
import { removeCategory } from "./actions";

export function DeleteCategory({ id, name }: { id: number; name: string }) {
  const [error, action, pending] = useActionState(removeCategory, null);
  return (
    <>
      <button
        type="button"
        className="btn btn-sm btn-danger"
        disabled={pending}
        onClick={() => {
          if (!confirm(`تمسح قسم «${name}»؟`)) return;
          const form = new FormData();
          form.set("id", String(id));
          startTransition(() => action(form));
        }}
      >
        امسح
      </button>
      {error && (
        <p className="error" role="alert" style={{ flexBasis: "100%", fontSize: "0.85rem" }}>
          {error}
        </p>
      )}
    </>
  );
}
