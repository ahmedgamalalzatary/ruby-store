"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import Link from "next/link";
import { saveProduct } from "./actions";

export interface CategoryOption {
  id: number;
  name: string;
  depth: number;
}

export interface ProductValues {
  id: number | null;
  name: string;
  description: string;
  price: string;
  compare_price: string;
  stock: string;
  category_id: number | null;
  images: string[];
  color: string;
  is_active: boolean;
}

/** Soft backdrops for the photo tile on the storefront. */
const TILE_COLORS = [
  { name: "خرساني", hex: "#d8dbde" },
  { name: "رمادي أزرق", hex: "#c9d2db" },
  { name: "زيتي", hex: "#cfd4c2" },
  { name: "رملي", hex: "#e0d8c8" },
  { name: "حديدي", hex: "#d0d3da" },
  { name: "كحلي فاتح", hex: "#c5cbd8" },
  { name: "فاتح", hex: "#e6e8ea" },
];

type Photo = { key: string; kind: "keep"; src: string } | { key: string; kind: "new"; file: File; src: string };

export function ProductForm({ values, categories }: { values: ProductValues; categories: CategoryOption[] }) {
  const [error, formAction, pending] = useActionState(saveProduct, null);
  const [photos, setPhotos] = useState<Photo[]>(() =>
    values.images.map((src) => ({ key: src, kind: "keep" as const, src })),
  );
  const [color, setColor] = useState(values.color || TILE_COLORS[0].hex);
  const fileInput = useRef<HTMLInputElement>(null);

  // Free the preview URLs of new photos when they leave the form.
  const urls = useRef(new Set<string>());
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  function addFiles(list: FileList | null) {
    if (!list) return;
    const added: Photo[] = [...list].slice(0, 8).map((file) => {
      const src = URL.createObjectURL(file);
      urls.current.add(src);
      return { key: src, kind: "new", file, src };
    });
    setPhotos((p) => [...p, ...added].slice(0, 8));
    if (fileInput.current) fileInput.current.value = "";
  }

  function move(index: number, by: number) {
    setPhotos((p) => {
      const next = [...p];
      const [item] = next.splice(index, 1);
      next.splice(Math.max(0, Math.min(next.length, index + by)), 0, item);
      return next;
    });
  }

  // Submitted by hand (not <form action>) so React doesn't clear the fields when the save is refused.
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    form.delete("photos");
    form.delete("order");
    let n = 0;
    for (const p of photos) {
      if (p.kind === "keep") form.append("order", `keep:${p.src}`);
      else {
        form.append("photos", p.file);
        form.append("order", `new:${n++}`);
      }
    }
    startTransition(() => formAction(form));
  }

  return (
    <form onSubmit={onSubmit} className="form">
      {values.id && <input type="hidden" name="id" value={values.id} />}
      <div className="form-grid">
        <div className="form">
          <section className="panel panel-pad form">
            <div className="field">
              <label htmlFor="name">اسم المنتج</label>
              <input id="name" name="name" className="input" defaultValue={values.name} required maxLength={120} />
            </div>
            <div className="field">
              <label htmlFor="description">الوصف</label>
              <textarea id="description" name="description" className="input" defaultValue={values.description} />
              <small>اكتب الخامة والمقاس والموبايلات اللي يناسبها.</small>
            </div>
          </section>

          <section className="panel panel-pad">
            <h2>الصور</h2>
            <div className="photos">
              {photos.map((p, i) => (
                <div key={p.key} className="photo" style={{ "--tile": color } as CSSProperties}>
                  <img src={p.src} alt={`صورة ${i + 1}`} />
                  {i === 0 && <span className="tag">الأساسية</span>}
                  <div className="photo-tools">
                    <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="قدّمها">
                      →
                    </button>
                    <button
                      type="button"
                      onClick={() => setPhotos((all) => all.filter((x) => x.key !== p.key))}
                      aria-label={`احذف صورة ${i + 1}`}
                    >
                      ✕
                    </button>
                    <button
                      type="button"
                      onClick={() => move(i, 1)}
                      disabled={i === photos.length - 1}
                      aria-label="أخّرها"
                    >
                      ←
                    </button>
                  </div>
                </div>
              ))}
              {photos.length < 8 && (
                <label className="drop">
                  <span>
                    + أضف صور
                    <br />
                    JPG أو PNG أو WEBP
                  </span>
                  <input
                    ref={fileInput}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    multiple
                    className="sr-only"
                    onChange={(e) => addFiles(e.target.files)}
                  />
                </label>
              )}
            </div>
            <p style={{ marginTop: 10, color: "var(--muted)", fontSize: "0.8rem" }}>
              أول صورة هي اللي بتظهر في المتجر. صورة بخلفية شفافة (PNG) بتبان أحلى على لون الخلفية.
            </p>
          </section>
        </div>

        <div className="form">
          <section className="panel panel-pad form">
            <div className="field">
              <label htmlFor="category_id">القسم</label>
              <select
                id="category_id"
                name="category_id"
                className="input"
                defaultValue={values.category_id ?? ""}
                required
              >
                <option value="" disabled>
                  اختار القسم
                </option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {"\u00A0\u00A0\u00A0".repeat(c.depth)}
                    {c.depth > 0 ? "↳ " : ""}
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="row">
              <div className="field">
                <label htmlFor="price">السعر (ج.م)</label>
                <input
                  id="price"
                  name="price"
                  className="input num"
                  inputMode="numeric"
                  defaultValue={values.price}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="compare_price">قبل الخصم</label>
                <input
                  id="compare_price"
                  name="compare_price"
                  className="input num"
                  inputMode="numeric"
                  defaultValue={values.compare_price}
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor="stock">الكمية في المخزون</label>
              <input id="stock" name="stock" className="input num" inputMode="numeric" defaultValue={values.stock} />
            </div>
          </section>

          <section className="panel panel-pad form">
            <div className="field">
              <span className="label" id="color-label">
                لون خلفية الصورة
              </span>
              <div className="swatches" role="radiogroup" aria-labelledby="color-label">
                {TILE_COLORS.map((c) => (
                  <label key={c.hex} style={{ "--c": c.hex } as CSSProperties} title={c.name}>
                    <input
                      type="radio"
                      name="color"
                      value={c.hex}
                      checked={color === c.hex}
                      onChange={() => setColor(c.hex)}
                      aria-label={c.name}
                    />
                  </label>
                ))}
              </div>
            </div>
            <label className="check">
              <input type="checkbox" name="is_active" defaultChecked={values.is_active} />
              <span>
                ظاهر في المتجر
                <small>شيل العلامة عشان تخفيه من غير ما تمسحه.</small>
              </span>
            </label>
          </section>

          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <div className="actions">
            <button className="btn btn-primary" disabled={pending}>
              {pending ? "بنحفظ…" : values.id ? "احفظ التعديلات" : "أضف المنتج"}
            </button>
            <Link href="/products" className="btn">
              إلغاء
            </Link>
          </div>
        </div>
      </div>
    </form>
  );
}
