"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useBag } from "./BagProvider";
import { Logo } from "./Logo";
import { CartIcon, CloseIcon, MenuIcon, SearchIcon } from "./icons";

export function Header() {
  const path = usePathname();
  const bag = useBag();
  const [bump, setBump] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!bag.addedAt) return;
    setBump(true);
    const t = setTimeout(() => setBump(false), 500);
    return () => clearTimeout(t);
  }, [bag.addedAt]);

  // A new page closes the open panels.
  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [path]);

  useEffect(() => {
    if (searchOpen) searchInput.current?.focus();
  }, [searchOpen]);

  const links = [
    { href: "/", label: "الرئيسية", current: path === "/" },
    { href: "/products", label: "كل المنتجات", current: path.startsWith("/products") },
  ];

  return (
    <header className="header">
      <div className="wrap header-row">
        <Link href="/" aria-label="روبي ستور، الرئيسية" className="header-logo">
          <Logo />
        </Link>
        <nav className="nav" aria-label="الصفحات">
          {links.map((l) => (
            <Link key={l.href} href={l.href} aria-current={l.current ? "page" : undefined}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="header-actions">
          <button
            className="square-btn"
            aria-label={searchOpen ? "اقفل البحث" : "ابحث عن منتج"}
            aria-expanded={searchOpen}
            aria-controls="site-search"
            onClick={() => setSearchOpen(!searchOpen)}
          >
            {searchOpen ? <CloseIcon size={20} /> : <SearchIcon size={20} />}
          </button>
          <button className={`cart-btn${bump ? " bump" : ""}`} onClick={bag.open}>
            <CartIcon size={20} />
            <span className="cart-label">السلة</span>
            <span className="cart-count num" aria-label={`${bag.count} قطعة`}>
              {bag.count}
            </span>
          </button>
          <button
            className="square-btn menu-btn"
            aria-label="القائمة"
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <CloseIcon size={20} /> : <MenuIcon size={20} />}
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="header-panel" id="site-search">
          <form className="wrap search-bar" action="/products" role="search">
            <label htmlFor="q" className="sr-only">
              ابحث عن منتج
            </label>
            <SearchIcon size={20} />
            <input ref={searchInput} id="q" name="q" type="search" placeholder="دوّر على جراب، شاحن، سماعة…" />
            <button className="btn btn-primary">بحث</button>
          </form>
        </div>
      )}

      {menuOpen && (
        <nav className="header-panel mobile-nav" id="site-menu" aria-label="الصفحات">
          <div className="wrap">
            {links.map((l) => (
              <Link key={l.href} href={l.href} aria-current={l.current ? "page" : undefined}>
                {l.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
