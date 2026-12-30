"use client";

import { removeProduct } from "../actions";

export function DeleteProduct({ id, name }: { id: number; name: string }) {
  return (
    <form
      action={removeProduct}
      onSubmit={(e) => {
        if (!confirm(`تمسح «${name}» نهائيًا؟ الطلبات القديمة هتفضل محتفظة باسمه وسعره.`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button className="btn btn-danger">امسح المنتج</button>
    </form>
  );
}
