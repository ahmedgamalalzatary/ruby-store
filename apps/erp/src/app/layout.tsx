import type { Metadata } from "next";
import "@fontsource-variable/alexandria";
import "./erp.css";

export const metadata: Metadata = {
  title: { default: "إدارة روبي ستور", template: "%s | إدارة روبي ستور" },
  icons: { icon: "/icon.svg" },
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
