"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import Link from "next/link";
import { saveCategory } from "./actions";

export interface CategoryFormValues {
  id: number | null;
  name: string;
  parent_id: number | null;
  sort_order: number;
  image: string | null;
}

export function CategoryForm({
  values,
  parents,
}: {
  values: CategoryFormValues;
  /** Where this category may go: every category except itself and its own sub categories. */
  parents: { id: number; name: string; depth: number }[];
}) {
  const [error, formAction, pending] = useActionState(saveCategory, null);
  const [fileName, setFileName] = useState<string | null>(null);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    startTransition(() => formAction(form));
  }

  const parentName = parents.find((p) => p.id === values.parent_id)?.name;

  return (
    <form onSubmit={onSubmit} className="form" key={`${values.id}-${values.parent_id}`}>
      <h2>
        {values.id ? `تعديل «${values.name}»` : parentName ? `قسم فرعي جديد تحت «${parentName}»` : "قسم جديد"}
      </h2>
      {values.id && <input type="hidden" name="id" value={values.id} />}
      <div className="field">
        <label htmlFor="cat-name">الاسم</label>
        <input id="cat-name" name="name" className="input" defaultValue={values.name} required maxLength={60} />
      </div>
      <div className="field">
        <label htmlFor="cat-parent">تحت قسم</label>
        <select id="cat-parent" name="parent_id" className="input" defaultValue={values.parent_id ?? ""}>
          <option value="">لا، ده قسم رئيسي</option>
          {parents.map((p) => (
            <option key={p.id} value={p.id}>
              {"\u00A0\u00A0\u00A0".repeat(p.depth)}
              {p.depth > 0 ? "↳ " : ""}
              {p.name}
            </option>
          ))}
        </select>
        <small>القسم الرئيسي بيظهر في الصفحة الرئيسية للمتجر، والفرعي جوّاه.</small>
      </div>
      <div className="field">
        <label htmlFor="cat-sort">الترتيب</label>
        <input
          id="cat-sort"
          name="sort_order"
          className="input num"
          inputMode="numeric"
          defaultValue={values.sort_order}
          style={{ maxWidth: 120 }}
        />
        <small>الأصغر يظهر الأول.</small>
      </div>
      <div className="field">
        <label htmlFor="cat-image">صورة القسم (اختياري)</label>
        {values.image && (
          <div className="actions">
            <img src={values.image} alt="" className="thumb" />
            <label className="check" style={{ padding: "6px 10px" }}>
              <input type="checkbox" name="remove_image" />
              <span>شيل الصورة</span>
            </label>
          </div>
        )}
        <label className="btn" style={{ justifySelf: "start" }}>
          {fileName ?? (values.image ? "غيّر الصورة" : "اختار صورة")}
          <input
            id="cat-image"
            name="image"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="sr-only"
            onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
          />
        </label>
        <small>بتظهر في مربعات الأقسام في الصفحة الرئيسية.</small>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="actions">
        <button className="btn btn-primary" disabled={pending}>
          {pending ? "بنحفظ…" : values.id ? "احفظ" : "أضف القسم"}
        </button>
        {(values.id || values.parent_id) && (
          <Link href="/categories" className="btn">
            إلغاء
          </Link>
        )}
      </div>
    </form>
  );
}
