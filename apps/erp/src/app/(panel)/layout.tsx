import { orderCounts } from "@ruby/db";
import { requireAdmin } from "@/lib/session";
import { logout } from "../login/actions";
import { SideNav } from "./SideNav";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const counts = orderCounts();
  const storeUrl = process.env.STORE_URL || "http://localhost:3000";
  return (
    <div className="shell">
      <aside className="side">
        <div className="brand">
          <svg width="30" height="30" viewBox="0 0 40 40" aria-hidden="true">
            <rect x="8" y="2" width="25" height="36" rx="8" fill="#c8102e" />
            <path d="M12.5 11.2 15.4 7.6h6.2l2.9 3.6-6 7.2-6-7.2Z" fill="#fff" />
          </svg>
          <span>
            روبي ستور
            <small>الإدارة</small>
          </span>
        </div>
        <SideNav newOrders={counts.new} />
        <div className="side-foot">
          <span className="who">داخل باسم {admin.username}</span>
          <a href={storeUrl} target="_blank" rel="noreferrer">
            افتح المتجر
          </a>
          <form action={logout}>
            <button style={{ width: "100%" }}>خروج</button>
          </form>
        </div>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
