"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { GOVERNORATES, money, SHIPPING_FEE as SHIPPING } from "@ruby/db/format";
import { checkout, refreshBag } from "@/app/actions";
import { lineKey, useBag, type BagLine } from "./BagProvider";
import { BagIcon, CheckIcon, CloseIcon } from "./icons";

type Step = "bag" | "details" | "done";

export function BagDrawer() {
  const bag = useBag();
  const [step, setStep] = useState<Step>("bag");
  const [error, setError] = useState<string | null>(null);
  const [placed, setPlaced] = useState<{ orderId: number; phone: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const panel = useRef<HTMLDivElement>(null);

  // Re-read prices and stock whenever the bag opens.
  const { isOpen, lines, replace } = bag;
  useEffect(() => {
    if (!isOpen || lines.length === 0) return;
    let live = true;
    refreshBag(lines.map((l) => ({ id: l.id, variantId: l.variantId }))).then((fresh) => {
      if (!live) return;
      const next: BagLine[] = lines.map((l) => {
        const f = fresh.find((x) => lineKey(x) === lineKey(l));
        if (!f || !f.name) return { ...l, stock: 0 };
        return { ...l, name: f.name, colorName: f.colorName ?? l.colorName, price: f.price || l.price, image: f.image ?? l.image, stock: f.stock };
      });
      if (JSON.stringify(next) !== JSON.stringify(lines)) replace(next);
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on open
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && bag.close();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [isOpen, bag]);

  useEffect(() => {
    if (!isOpen && step === "done") setStep("bag");
  }, [isOpen, step]);

  if (!isOpen) return null;

  const blocked = bag.lines.some((l) => l.stock < l.qty);
  const total = bag.subtotal + SHIPPING;

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setError(null);
    startTransition(async () => {
      const result = await checkout({
        customerName: String(form.get("name") ?? ""),
        phone: String(form.get("phone") ?? ""),
        governorate: String(form.get("governorate") ?? ""),
        address: String(form.get("address") ?? ""),
        notes: String(form.get("notes") ?? ""),
        items: bag.lines.map((l) => ({ productId: l.id, variantId: l.variantId, quantity: l.qty })),
      });
      if (result.ok) {
        setPlaced({ orderId: result.orderId, phone: result.phone });
        bag.clear();
        setStep("done");
      } else {
        setError(result.error);
      }
    });
  }

  const title = step === "details" ? "بيانات التوصيل" : step === "done" ? "تم الطلب" : "السلة";

  return (
    <>
      <div className="scrim" onClick={bag.close} />
      <div className="drawer" role="dialog" aria-modal="true" aria-label={title} ref={panel} tabIndex={-1}>
        <div className="drawer-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={bag.close} aria-label="إغلاق">
            <CloseIcon />
          </button>
        </div>

        {step === "done" && placed ? (
          <div className="drawer-body">
            <div className="done">
              <div className="done-mark">
                <CheckIcon size={40} />
              </div>
              <h3>
                طلبك رقم <span className="num">#{placed.orderId}</span> وصلنا
              </h3>
              <p>
                هنكلمك على <span className="num">{placed.phone}</span> نأكد الطلب، وتدفع لما يوصلك.
              </p>
              <Link href="/products" className="btn btn-ghost" onClick={bag.close}>
                كمّل تسوّق
              </Link>
            </div>
          </div>
        ) : bag.lines.length === 0 ? (
          <div className="drawer-body">
            <div className="bag-empty">
              <BagIcon size={48} />
              <b>السلة فاضية</b>
              <p>اختار جراب يعجبك وهتلاقيه هنا.</p>
              <Link href="/products" className="btn btn-primary" onClick={bag.close}>
                تسوّق المنتجات
              </Link>
            </div>
          </div>
        ) : step === "bag" ? (
          <>
            <div className="drawer-body">
              {bag.lines.map((l) => (
                <div className="line" key={lineKey(l)}>
                  <div className="line-tile">{l.image && <img src={l.image} alt="" />}</div>
                  <div>
                    <Link href={`/products/${l.id}`} className="line-name" onClick={bag.close}>
                      {l.name}
                    </Link>
                    {l.colorName && <p className="line-color">اللون: {l.colorName}</p>}
                    {l.stock === 0 ? (
                      <p className="line-warn">خلص من المخزون، احذفه عشان تكمّل</p>
                    ) : l.stock < l.qty ? (
                      <p className="line-warn">المتاح {l.stock} بس، قلّل الكمية</p>
                    ) : null}
                    <div className="line-row">
                      <div className="stepper small">
                        <button
                          onClick={() => bag.setQty(lineKey(l), l.qty + 1)}
                          disabled={l.qty >= Math.min(20, l.stock)}
                          aria-label={`زوّد ${l.name} ${l.colorName ?? ""}`.trim()}
                        >
                          +
                        </button>
                        <output className="num" aria-live="polite">
                          {l.qty}
                        </output>
                        <button
                          onClick={() => bag.setQty(lineKey(l), l.qty - 1)}
                          disabled={l.qty <= 1}
                          aria-label={`قلّل ${l.name} ${l.colorName ?? ""}`.trim()}
                        >
                          −
                        </button>
                      </div>
                      <b>{money(l.price * l.qty)}</b>
                    </div>
                    <button className="line-remove" onClick={() => bag.remove(lineKey(l))}>
                      احذف
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="drawer-foot">
              <Totals subtotal={bag.subtotal} total={total} />
              <button className="btn btn-primary btn-block" disabled={blocked} onClick={() => setStep("details")}>
                كمّل الطلب
              </button>
            </div>
          </>
        ) : (
          <form className="form" onSubmit={submit} style={{ display: "contents" }}>
            <div className="drawer-body">
              <div className="form">
                <div className="field">
                  <label htmlFor="f-name">الاسم</label>
                  <input id="f-name" name="name" autoComplete="name" required minLength={2} />
                </div>
                <div className="field">
                  <label htmlFor="f-phone">رقم الموبايل</label>
                  <input
                    id="f-phone"
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    dir="ltr"
                    placeholder="01xxxxxxxxx"
                    required
                  />
                  <small>هنكلمك عليه نأكد الطلب.</small>
                </div>
                <div className="field">
                  <label htmlFor="f-gov">المحافظة</label>
                  <select id="f-gov" name="governorate" required defaultValue="">
                    <option value="" disabled>
                      اختار المحافظة
                    </option>
                    {GOVERNORATES.map((g) => (
                      <option key={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="f-address">العنوان بالتفصيل</label>
                  <textarea
                    id="f-address"
                    name="address"
                    autoComplete="street-address"
                    placeholder="المنطقة، الشارع، رقم العمارة والدور"
                    required
                    minLength={5}
                  />
                </div>
                <div className="field">
                  <label htmlFor="f-notes">ملاحظات (اختياري)</label>
                  <input id="f-notes" name="notes" placeholder="مثلاً: موديل الموبايل أو أنسب وقت للتوصيل" />
                </div>
                {error && (
                  <p className="form-error" role="alert">
                    {error}
                  </p>
                )}
                <button type="button" className="back-link" onClick={() => setStep("bag")}>
                  رجوع للسلة
                </button>
              </div>
            </div>
            <div className="drawer-foot">
              <Totals subtotal={bag.subtotal} total={total} cod />
              <button className="btn btn-primary btn-block" disabled={pending}>
                {pending ? "بنسجل طلبك…" : "أكّد الطلب"}
              </button>
            </div>
          </form>
        )}
      </div>
    </>
  );
}

function Totals({ subtotal, total, cod }: { subtotal: number; total: number; cod?: boolean }) {
  return (
    <div className="totals">
      <div>
        <span>المنتجات</span>
        <span>{money(subtotal)}</span>
      </div>
      <div>
        <span>الشحن لأي محافظة</span>
        <span>{money(SHIPPING)}</span>
      </div>
      <div className="grand">
        <span>{cod ? "تدفع عند الاستلام" : "الإجمالي"}</span>
        <span>{money(total)}</span>
      </div>
    </div>
  );
}
