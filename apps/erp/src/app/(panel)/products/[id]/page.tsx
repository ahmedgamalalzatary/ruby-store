import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProduct } from "@ruby/db";
import { requireAdmin } from "@/lib/session";
import { categoryOptions } from "@/lib/categoryOptions";
import { ProductForm } from "../ProductForm";
import { DeleteProduct } from "./DeleteProduct";

type Params = Promise<{ id: string }>;

export const metadata: Metadata = { title: "تعديل منتج" };

export default async function EditProductPage({ params }: { params: Params }) {
  await requireAdmin();
  const { id } = await params;
  const p = /^\d+$/.test(id) ? getProduct(Number(id)) : null;
  if (!p) notFound();
  const storeUrl = process.env.STORE_URL || "http://localhost:3000";

  return (
    <>
      <div className="head">
        <div>
          <Link href="/products" className="back">
            المنتجات
          </Link>
          <h1>{p.name}</h1>
        </div>
        <div className="actions">
          <a className="btn" href={`${storeUrl}/products/${p.id}`} target="_blank" rel="noreferrer">
            شوفه في المتجر
          </a>
          <DeleteProduct id={p.id} name={p.name} />
        </div>
      </div>
      <ProductForm
        categories={categoryOptions()}
        values={{
          id: p.id,
          name: p.name,
          description: p.description,
          price: String(p.price),
          compare_price: p.compare_price === null ? "" : String(p.compare_price),
          stock: String(p.stock),
          category_id: p.category_id,
          images: p.images,
          colors: p.variants.map((v) => ({
            id: v.id,
            name: v.name,
            hex: v.hex,
            price: String(v.price),
            compare_price: v.compare_price === null ? "" : String(v.compare_price),
            stock: String(v.stock),
            images: v.images,
          })),
          is_active: p.is_active,
        }}
      />
    </>
  );
}
