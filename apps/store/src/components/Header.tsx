"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useBag } from "./BagProvider";
import { Logo } from "./Logo";
import { BagIcon, SearchIcon } from "./icons";

export function Header() {
  const path = usePathname();
  const bag = useBag();
  const [bump, setBump] = useState(false);

  useEffect(() => {
    if (!bag.addedAt) return;
    setBump(true);
    const t = setTimeout(() => setBump(false), 500);
    return () => clearTimeout(t);
  }, [bag.addedAt]);

  return (
    <header className="header">
      <div className="wrap header-row">
        <Link href="/" aria-label="روبي ستور، الرئيسية">
          <Logo />
        </Link>
        <nav className="nav" aria-label="الأقسام">
          <Link href="/" aria-current={path === "/" ? "page" : undefined}>
            الرئيسية
          </Link>
          <Link href="/products" aria-current={path.startsWith("/products") ? "page" : undefined}>
            كل المنتجات
          </Link>
        </nav>
        <form className="header-search" action="/products" role="search">
          <label htmlFor="q" className="sr-only">
            ابحث عن منتج
          </label>
          <input id="q" name="q" type="search" placeholder="دوّر على جراب، شاحن…" />
          <SearchIcon size={18} />
        </form>
        <button className={`bag-btn${bump ? " bump" : ""}`} onClick={bag.open}>
          <BagIcon size={20} />
          <span className="bag-label">الشنطة</span>
          <span className="bag-count num" aria-label={`${bag.count} قطعة`}>
            {bag.count}
          </span>
        </button>
      </div>
    </header>
  );
}
