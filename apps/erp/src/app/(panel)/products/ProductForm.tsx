"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { saveProduct } from "./actions";

export interface CategoryOption {
  id: number;
  name: string;
  depth: number;
}

export interface ColorValues {
  id: number | null;
  name: string;
  hex: string;
  price: string;
  compare_price: string;
  stock: string;
  images: string[];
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
  colors: ColorValues[];
  is_active: boolean;
}

const MAX_PHOTOS = 8;

type Photo = { key: string; kind: "keep"; src: string } | { key: string; kind: "new"; file: File; src: string };

interface ColorState {
  key: string;
  id: number | null;
  name: string;
  hex: string;
  price: string;
  compare_price: string;
  stock: string;
  photos: Photo[];
}

const kept = (images: string[]): Photo[] => images.map((src) => ({ key: src, kind: "keep" as const, src }));

let nextKey = 0;
const newKey = () => `color-${++nextKey}`;

export function ProductForm({ values, categories }: { values: ProductValues; categories: CategoryOption[] }) {
  const [error, formAction, pending] = useActionState(saveProduct, null);
  const [photos, setPhotos] = useState<Photo[]>(() => kept(values.images));
  const [price, setPrice] = useState(values.price);
  const [comparePrice, setComparePrice] = useState(values.compare_price);
  const [stock, setStock] = useState(values.stock);
  const [colors, setColors] = useState<ColorState[]>(() =>
    values.colors.map((c) => ({ ...c, key: newKey(), photos: kept(c.images) })),
  );
  const hasColors = colors.length > 0;

  // Free the preview URLs of new photos when they leave the form.
  const urls = useRef(new Set<string>());
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);
  const preview = (file: File) => {
    const src = URL.createObjectURL(file);
    urls.current.add(src);
    return src;
  };

  function addColor() {
    setColors((all) => [
      ...all,
      // The first color starts from the product's own price, stock and photos.
      all.length === 0
        ? { key: newKey(), id: null, name: "", hex: "#18181b", price, compare_price: comparePrice, stock, photos }
        : { key: newKey(), id: null, name: "", hex: "#18181b", price: "", compare_price: "", stock: "0", photos: [] },
    ]);
  }

  function editColor(key: string, change: Partial<ColorState>) {
    setColors((all) => all.map((c) => (c.key === key ? { ...c, ...change } : c)));
  }

  function moveColor(index: number, by: number) {
    setColors((all) => {
      const next = [...all];
      const [item] = next.splice(index, 1);
      next.splice(Math.max(0, Math.min(next.length, index + by)), 0, item);
      return next;
    });
  }

  // Submitted by hand (not <form action>) so React doesn't clear the fields when the save is refused.
  // New photos go in one "photos" list; each photo list refers to them by their index there.
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    form.delete("photos");
    let n = 0;
    const order = (list: Photo[]) =>
      list.map((p) => {
        if (p.kind === "keep") return `keep:${p.src}`;
        form.append("photos", p.file);
        return `new:${n++}`;
      });
    if (hasColors) {
      const payload = colors.map((c) => ({
        id: c.id,
        name: c.name,
        hex: c.hex,
        price: c.price,
        compare_price: c.compare_price,
        stock: c.stock,
        order: order(c.photos),
      }));
      form.set("colors", JSON.stringify(payload));
    } else {
      form.set("colors", "[]");
      for (const entry of order(photos)) form.append("order", entry);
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

          {!hasColors && (
            <section className="panel panel-pad">
              <h2>الصور</h2>
              <PhotoPicker photos={photos} onChange={setPhotos} preview={preview} label="صورة" />
              <p className="hint">أول صورة هي اللي بتظهر في المتجر.</p>
            </section>
          )}

          <section className="panel panel-pad form" aria-labelledby="colors-title">
            <div className="colors-head">
              <div>
                <h2 id="colors-title">الألوان</h2>
                <p className="hint">
                  {hasColors
                    ? "لكل لون سعره ومخزونه وصوره. أول لون هو اللي بيظهر الأول في المتجر."
                    : "لو المنتج ليه أكتر من لون، أضف الألوان هنا وكل لون بسعره ومخزونه وصوره."}
                </p>
              </div>
              <button type="button" className="btn" onClick={addColor}>
                + أضف لون
              </button>
            </div>

            {colors.map((c, i) => (
              <fieldset key={c.key} className="color-card">
                <legend className="sr-only">اللون {i + 1}</legend>
                <div className="color-top">
                  <label className="color-dot" style={{ background: c.hex }}>
                    <span className="sr-only">درجة اللون {i + 1}</span>
                    <input type="color" value={c.hex} onChange={(e) => editColor(c.key, { hex: e.target.value })} />
                  </label>
                  <input
                    className="input"
                    value={c.name}
                    onChange={(e) => editColor(c.key, { name: e.target.value })}
                    placeholder="اسم اللون، مثلًا أسود"
                    aria-label={`اسم اللون ${i + 1}`}
                    maxLength={40}
                    required
                  />
                  <div className="color-tools">
                    <button type="button" onClick={() => moveColor(i, -1)} disabled={i === 0} aria-label="قدّم اللون">
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => moveColor(i, 1)}
                      disabled={i === colors.length - 1}
                      aria-label="أخّر اللون"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => setColors((all) => all.filter((x) => x.key !== c.key))}
                      aria-label={`احذف اللون ${c.name || i + 1}`}
                    >
                      ✕
                    </button>
                  </div>
                </div>
                <div className="row row-3">
                  <NumberField
                    label="السعر (ج.م)"
                    value={c.price}
                    onChange={(v) => editColor(c.key, { price: v })}
                    required
                  />
                  <NumberField
                    label="قبل الخصم"
                    value={c.compare_price}
                    onChange={(v) => editColor(c.key, { compare_price: v })}
                  />
                  <NumberField label="المخزون" value={c.stock} onChange={(v) => editColor(c.key, { stock: v })} />
                </div>
                <PhotoPicker
                  photos={c.photos}
                  onChange={(next) =>
                    setColors((all) =>
                      all.map((x) => (x.key === c.key ? { ...x, photos: typeof next === "function" ? next(x.photos) : next } : x)),
                    )
                  }
                  preview={preview}
                  label={`صورة ${c.name || `اللون ${i + 1}`}`}
                />
              </fieldset>
            ))}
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
            {hasColors ? (
              <p className="hint">السعر والمخزون بيتحددوا لكل لون في قسم الألوان.</p>
            ) : (
              <>
                <div className="row">
                  <NumberField id="price" name="price" label="السعر (ج.م)" value={price} onChange={setPrice} required />
                  <NumberField
                    id="compare_price"
                    name="compare_price"
                    label="قبل الخصم"
                    value={comparePrice}
                    onChange={setComparePrice}
                  />
                </div>
                <NumberField id="stock" name="stock" label="الكمية في المخزون" value={stock} onChange={setStock} />
              </>
            )}
          </section>

          <section className="panel panel-pad form">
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

function NumberField({
  id,
  name,
  label,
  value,
  onChange,
  required,
}: {
  id?: string;
  name?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <label className="field">
      <span className="label">{label}</span>
      <input
        id={id}
        name={name}
        className="input num"
        inputMode="numeric"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
      />
    </label>
  );
}

function PhotoPicker({
  photos,
  onChange,
  preview,
  label,
}: {
  photos: Photo[];
  onChange: (next: Photo[] | ((current: Photo[]) => Photo[])) => void;
  preview: (file: File) => string;
  /** Names the photos for screen readers, e.g. "صورة أسود". */
  label: string;
}) {
  const fileInput = useRef<HTMLInputElement>(null);

  function addFiles(list: FileList | null) {
    if (!list) return;
    const added: Photo[] = [...list].slice(0, MAX_PHOTOS).map((file) => {
      const src = preview(file);
      return { key: src, kind: "new", file, src };
    });
    onChange((p) => [...p, ...added].slice(0, MAX_PHOTOS));
    if (fileInput.current) fileInput.current.value = "";
  }

  function move(index: number, by: number) {
    onChange((p) => {
      const next = [...p];
      const [item] = next.splice(index, 1);
      next.splice(Math.max(0, Math.min(next.length, index + by)), 0, item);
      return next;
    });
  }

  return (
    <div className="photos">
      {photos.map((p, i) => (
        <div key={p.key} className="photo">
          <img src={p.src} alt={`${label} ${i + 1}`} />
          {i === 0 && <span className="tag">الأساسية</span>}
          <div className="photo-tools">
            <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="قدّمها">
              →
            </button>
            <button
              type="button"
              onClick={() => onChange((all) => all.filter((x) => x.key !== p.key))}
              aria-label={`احذف ${label} ${i + 1}`}
            >
              ✕
            </button>
            <button type="button" onClick={() => move(i, 1)} disabled={i === photos.length - 1} aria-label="أخّرها">
              ←
            </button>
          </div>
        </div>
      ))}
      {photos.length < MAX_PHOTOS && (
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
  );
}
