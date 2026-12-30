import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "@fontsource-variable/alexandria";
import "./globals.css";
import { listCategories } from "@ruby/db";
import { BagProvider } from "@/components/BagProvider";
import { BagDrawer } from "@/components/BagDrawer";
import { Header } from "@/components/Header";
import { Logo } from "@/components/Logo";

export const metadata: Metadata = {
  title: { default: "روبي ستور | جرابات وإكسسوارات موبايل", template: "%s | روبي ستور" },
  description: "جرابات واسكرينات وشواحن وسماعات لكل موبايل، والدفع عند الاستلام في كل محافظات مصر.",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#eceded" };

// Every page reads the live catalogue.
export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const mains = listCategories().filter((c) => c.parent_id === null);
  return (
    <html lang="ar" dir="rtl" data-scroll-behavior="smooth">
      <body>
        <BagProvider>
          <Header />
          <main>{children}</main>
          <footer className="footer">
            <div className="wrap">
              <div className="footer-grid">
                <div>
                  <Logo />
                  <p>جرابات وإكسسوارات موبايل بتتوصل لحد بابك في أي محافظة، وتدفع وقت الاستلام.</p>
                </div>
                <div>
                  <h2>الأقسام</h2>
                  <ul>
                    {mains.map((c) => (
                      <li key={c.id}>
                        <Link href={`/products?category=${c.id}`}>{c.name}</Link>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h2>المتجر</h2>
                  <ul>
                    <li>
                      <Link href="/">الرئيسية</Link>
                    </li>
                    <li>
                      <Link href="/products">كل المنتجات</Link>
                    </li>
                    <li>
                      <Link href="/products?sort=new">وصل جديد</Link>
                    </li>
                  </ul>
                </div>
              </div>
              <p className="footer-bottom">© {new Date().getFullYear()} روبي ستور</p>
            </div>
          </footer>
          <BagDrawer />
        </BagProvider>
      </body>
    </html>
  );
}
