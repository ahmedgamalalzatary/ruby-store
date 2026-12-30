import { orderCounts } from "@ruby/db";
import { requireAdmin } from "@/lib/session";
import { logout } from "../login/actions";
import { BrandMark } from "@/components/BrandMark";
import { SideNav } from "./SideNav";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const counts = orderCounts();
  const storeUrl = process.env.STORE_URL || "http://localhost:3000";
  return (
    <div className="shell">
      <aside className="side">
        <div className="brand">
          <BrandMark size={34} />
          <span>
            <b dir="ltr" lang="en">
              Ruby <em>Store</em>
            </b>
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
