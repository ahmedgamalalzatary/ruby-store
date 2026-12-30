import type { Metadata } from "next";
import Link from "next/link";
import { listOrders, orderCounts, ORDER_STATUSES, STATUS_LABELS, type OrderStatus } from "@ruby/db";
import { dateTime, money } from "@ruby/db/format";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "الطلبات" };

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const raw = (await searchParams).status;
  const status = ORDER_STATUSES.includes(raw as OrderStatus) ? (raw as OrderStatus) : undefined;
  const orders = listOrders(status);
  const counts = orderCounts();
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <>
      <div className="head">
        <div>
          <h1>الطلبات</h1>
          <p>كل طلب جاي من المتجر، الدفع عند الاستلام.</p>
        </div>
      </div>

      <nav className="tabs" aria-label="حالة الطلب">
        <Link href="/orders" aria-current={!status ? "page" : undefined}>
          الكل <span className="n num">{total}</span>
        </Link>
        {ORDER_STATUSES.map((s) => (
          <Link key={s} href={`/orders?status=${s}`} aria-current={status === s ? "page" : undefined}>
            {STATUS_LABELS[s]} <span className="n num">{counts[s]}</span>
          </Link>
        ))}
      </nav>

      <div className="panel">
        {orders.length === 0 ? (
          <div className="empty">
            <b>مفيش طلبات هنا</b>
            {status ? "مفيش طلبات بالحالة دي دلوقتي." : "أول ما حد يطلب من المتجر هيظهر طلبه هنا."}
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>الطلب</th>
                  <th>العميل</th>
                  <th>المحافظة</th>
                  <th>القطع</th>
                  <th>الإجمالي</th>
                  <th>الحالة</th>
                  <th>التاريخ</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <Link href={`/orders/${o.id}`} className="num" style={{ fontWeight: 700 }}>
                        #{o.id}
                      </Link>
                    </td>
                    <td>
                      <Link href={`/orders/${o.id}`}>{o.customer_name}</Link>
                      <span className="sub num">{o.phone}</span>
                    </td>
                    <td>{o.governorate}</td>
                    <td className="num">{o.item_count}</td>
                    <td>{money(o.total)}</td>
                    <td>
                      <span className={`badge ${o.status}`}>{STATUS_LABELS[o.status]}</span>
                    </td>
                    <td>{dateTime(o.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
