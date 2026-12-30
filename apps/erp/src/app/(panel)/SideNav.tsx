"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function SideNav({ newOrders }: { newOrders: number }) {
  const path = usePathname();
  const items = [
    { href: "/orders", label: "الطلبات", badge: newOrders },
    { href: "/products", label: "المنتجات" },
    { href: "/categories", label: "الأقسام" },
  ];
  return (
    <nav aria-label="القائمة">
      {items.map((i) => (
        <Link key={i.href} href={i.href} aria-current={path.startsWith(i.href) ? "page" : undefined}>
          <span>{i.label}</span>
          {i.badge ? (
            <span className="pill num" aria-label={`${i.badge} طلب جديد`}>
              {i.badge}
            </span>
          ) : null}
        </Link>
      ))}
    </nav>
  );
}
