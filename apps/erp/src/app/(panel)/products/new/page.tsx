import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { categoryOptions } from "@/lib/categoryOptions";
import { ProductForm } from "../ProductForm";

export const metadata: Metadata = { title: "منتج جديد" };

export default async function NewProductPage() {
  await requireAdmin();
  const categories = categoryOptions();
  return (
    <>
      <div className="head">
        <div>
          <Link href="/products" className="back">
            المنتجات
          </Link>
          <h1>منتج جديد</h1>
        </div>
      </div>
      {categories.length === 0 ? (
        <div className="panel empty">
          <b>أضف قسم الأول</b>
          كل منتج لازم يكون في قسم. <Link href="/categories">روح للأقسام</Link>
        </div>
      ) : (
        <ProductForm
          categories={categories}
          values={{
            id: null,
            name: "",
            description: "",
            price: "",
            compare_price: "",
            stock: "0",
            category_id: null,
            images: [],
            colors: [],
            is_active: true,
          }}
        />
      )}
    </>
  );
}
