import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrder, STATUS_LABELS } from "@ruby/db";
import { dateTime, money } from "@ruby/db/format";
import { requireAdmin } from "@/lib/session";
import { StatusPicker } from "./StatusPicker";

type Params = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  return { title: `طلب #${(await params).id}` };
}

export default async function OrderPage({ params }: { params: Params }) {
  await requireAdmin();
  const { id } = await params;
  const order = /^\d+$/.test(id) ? getOrder(Number(id)) : null;
  if (!order) notFound();
  const whatsapp = `https://wa.me/2${order.phone}`;

  return (
    <>
      <div className="head">
        <div>
          <Link href="/orders" className="back">
            الطلبات
          </Link>
          <h1>
            طلب <span className="num">#{order.id}</span>{" "}
            <span className={`badge ${order.status}`}>{STATUS_LABELS[order.status]}</span>
          </h1>
          <p>{dateTime(order.created_at)}</p>
        </div>
        <div className="actions">
          <a className="btn" href={`tel:${order.phone}`}>
            اتصل بالعميل
          </a>
          <a className="btn" href={whatsapp} target="_blank" rel="noreferrer">
            واتساب
          </a>
        </div>
      </div>

      <div className="split">
        <div style={{ display: "grid", gap: 20 }}>
          <section className="panel">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>المنتج</th>
                    <th>السعر</th>
                    <th>الكمية</th>
                    <th>الإجمالي</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item, i) => (
                    <tr key={i}>
                      <td>
                        {item.product_id ? (
                          <Link href={`/products/${item.product_id}`}>{item.name}</Link>
                        ) : (
                          <>
                            {item.name}
                            <span className="sub">المنتج اتمسح</span>
                          </>
                        )}
                      </td>
                      <td>{money(item.price)}</td>
                      <td className="num">{item.quantity}</td>
                      <td>{money(item.price * item.quantity)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="totals">
              <div>
                <span>المنتجات</span>
                <span>{money(order.subtotal)}</span>
              </div>
              <div>
                <span>الشحن</span>
                <span>{money(order.shipping)}</span>
              </div>
              <div className="grand">
                <span>يتحصّل من العميل</span>
                <span>{money(order.total)}</span>
              </div>
            </div>
          </section>

          <section className="panel panel-pad">
            <h2>بيانات التوصيل</h2>
            <dl className="kv">
              <dt>الاسم</dt>
              <dd>{order.customer_name}</dd>
              <dt>الموبايل</dt>
              <dd className="num" style={{ justifySelf: "start" }}>
                {order.phone}
              </dd>
              <dt>المحافظة</dt>
              <dd>{order.governorate}</dd>
              <dt>العنوان</dt>
              <dd>{order.address}</dd>
              {order.notes && (
                <>
                  <dt>ملاحظات</dt>
                  <dd>{order.notes}</dd>
                </>
              )}
            </dl>
          </section>
        </div>

        <section className="panel panel-pad">
          <h2>حالة الطلب</h2>
          <StatusPicker orderId={order.id} status={order.status} />
        </section>
      </div>
    </>
  );
}
