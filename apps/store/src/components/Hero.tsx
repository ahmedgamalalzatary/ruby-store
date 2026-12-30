import Link from "next/link";
import { money, SHIPPING_FEE } from "@ruby/db/format";
import { ArrowIcon, BoltIcon, CashIcon, TagIcon, TruckIcon } from "./icons";

export function Hero({ dealHref }: { dealHref: string | null }) {
  return (
    <section className="hero">
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <span className="pill">
            <BoltIcon size={16} />
            جرابات وإكسسوارات لكل موبايل
          </span>
          <h1 className="hero-title">
            ارتق بتجربة هاتفك مع <span>أداء لا يتوقف</span>
          </h1>
          <p className="hero-lead">
            جرابات ضد الصدمات، سكرينات، شواحن وكابلات وسماعات. اطلب في دقيقة من غير حساب، وادفع لما الطلب يوصل
            بابك.
          </p>
          <div className="hero-actions">
            <Link href="/products" className="btn btn-primary btn-lg">
              تسوق الآن
              <ArrowIcon size={20} />
            </Link>
            {dealHref ? (
              <Link href={dealHref} className="btn btn-light btn-lg">
                <TagIcon size={18} />
                تصفح العروض
              </Link>
            ) : (
              <Link href="/products?sort=price-asc" className="btn btn-light btn-lg">
                <TagIcon size={18} />
                الأرخص الأول
              </Link>
            )}
          </div>
        </div>

        <div className="hero-media">
          <img src="/hero.jpg" alt="سماعات لاسلكية وعلبة شحنها على خلفية حمراء" width={1400} height={933} />
          <div className="float-chip float-top">
            <span className="float-icon">
              <CashIcon size={20} />
            </span>
            <span>
              <small>الدفع</small>
              <b>عند الاستلام</b>
            </span>
          </div>
          <div className="float-chip float-bottom">
            <span className="float-icon">
              <TruckIcon size={20} />
            </span>
            <span>
              <small>شحن لأي محافظة</small>
              <b>{money(SHIPPING_FEE)} بس</b>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
