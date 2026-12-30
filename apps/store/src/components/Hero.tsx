"use client";

import { useState, type CSSProperties } from "react";
import Link from "next/link";
import { PhoneScene } from "./PhoneScene";
import { BoltIcon, CashIcon, TruckIcon } from "./icons";

const SWATCHES = [
  { name: "أسود", color: "#24272b", tint: "#d8dbde" },
  { name: "رصاصي", color: "#5b6067", tint: "#d0d3da" },
  { name: "كحلي", color: "#24365a", tint: "#c9d2db" },
  { name: "زيتي", color: "#4f5a3a", tint: "#cfd4c2" },
  { name: "رملي", color: "#b49a74", tint: "#e0d8c8" },
  { name: "أحمر", color: "#9e1b2a", tint: "#e3cfd1" },
];

export function Hero({ shopHref }: { shopHref: string }) {
  const [pick, setPick] = useState(0);
  const swatch = SWATCHES[pick];

  return (
    <section className="hero">
      <div className="wrap hero-grid">
        <div>
          <h1 className="hero-title">جراب يشبهك، لموبايل تحبه.</h1>
          <p className="hero-lead">
            جرابات واسكرينات وشواحن وسماعات لكل موبايل. اطلب في دقيقة، وادفع لما الطلب يوصل بابك.
          </p>
          <div className="hero-actions">
            <Link href={shopHref} className="btn btn-primary">
              تسوّق الجرابات
            </Link>
            <Link href="/products" className="btn btn-ghost">
              كل المنتجات
            </Link>
          </div>
          <ul className="hero-facts">
            <li>
              <CashIcon size={20} /> الدفع عند الاستلام
            </li>
            <li>
              <TruckIcon size={20} /> شحن 50 ج.م لأي محافظة
            </li>
            <li>
              <BoltIcon size={20} /> من غير ما تعمل حساب
            </li>
          </ul>
        </div>

        <div className="stage" style={{ "--case-tint": swatch.tint } as CSSProperties}>
          <div className="stage-blob" aria-hidden="true" />
          <div className="stage-shadow" aria-hidden="true" />
          <PhoneScene color={swatch.color} label={`موبايل في جراب سيليكون لونه ${swatch.name}`} />
          <span className="stage-hint" aria-hidden="true">
            اسحب ولِفّ الموبايل
          </span>
          <div className="swatches">
            <span className="swatches-label" id="swatch-label">
              جرّب لون: {swatch.name}
            </span>
            <div className="swatch-row" role="group" aria-labelledby="swatch-label">
              {SWATCHES.map((s, i) => (
                <button
                  key={s.color}
                  className="swatch"
                  style={{ "--sw": s.color } as CSSProperties}
                  aria-label={s.name}
                  aria-pressed={i === pick}
                  onClick={() => setPick(i)}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
