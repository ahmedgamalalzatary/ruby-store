import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "@fontsource-variable/alexandria";
import "./globals.css";
import { descendantIds, listCategories, listProducts } from "@ruby/db";
import { BagProvider } from "@/components/BagProvider";
import { BagDrawer } from "@/components/BagDrawer";
import { Header } from "@/components/Header";
import { Logo } from "@/components/Logo";
import { CashIcon } from "@/components/icons";

export const metadata: Metadata = {
  title: { default: "روبي ستور | جرابات وإكسسوارات موبايل", template: "%s | روبي ستور" },
  description: "جرابات واسكرينات وشواحن وسماعات لكل موبايل، والدفع عند الاستلام في كل محافظات مصر.",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

// Every page reads the live catalogue.
export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const categories = listCategories();
  const used = new Set(listProducts({ activeOnly: true }).map((p) => p.category_id));
  const mains = categories.filter(
    (c) => c.parent_id === null && descendantIds(categories, c.id).some((id) => used.has(id)),
  );
  return (
    <html lang="ar" dir="rtl" data-scroll-behavior="smooth">
      <body>
        <BagProvider>
          <Header />
          <main>{children}</main>
          <footer className="footer">
            <div className="wrap">
              <div className="footer-grid">
                <div className="footer-about">
                  <Logo />
                  <p>جرابات وإكسسوارات موبايل بتتوصل لحد بابك في أي محافظة، وتدفع وقت الاستلام.</p>
                </div>
                <div>
                  <h2>روابط سريعة</h2>
                  <ul>
                    <li>
                      <Link href="/">الرئيسية</Link>
                    </li>
                    <li>
                      <Link href="/products">كل المنتجات</Link>
                    </li>
                    <li>
                      <Link href="/products?sort=price-asc">الأرخص الأول</Link>
                    </li>
                  </ul>
                </div>
                {mains.length > 0 && (
                  <div>
                    <h2>الأقسام الرئيسية</h2>
                    <ul>
                      {mains.map((c) => (
                        <li key={c.id}>
                          <Link href={`/products?category=${c.id}`}>{c.name}</Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
              <div className="footer-bottom">
                <p>© {new Date().getFullYear()} جميع الحقوق محفوظة لمتجر Ruby Store.</p>
                <span className="footer-pay">
                  <CashIcon size={18} />
                  الدفع عند الاستلام
                </span>
              </div>
            </div>
          </footer>
          <BagDrawer />
        </BagProvider>
      </body>
    </html>
  );
}
