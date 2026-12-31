"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  createProduct,
  deleteProduct,
  moveProduct,
  saveUpload,
  updateProduct,
  UserError,
  type ProductInput,
  type VariantInput,
} from "@ruby/db";
import { requireAdmin } from "@/lib/session";

/** "250" → 250, "" → null, anything else → NaN (rejected by the checks in the db package). */
function wholeNumber(value: FormDataEntryValue | null): number | null {
  const text = String(value ?? "")
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[,\s]/g, "");
  if (!text) return null;
  return /^\d+$/.test(text) ? Number(text) : Number.NaN;
}

/** One color as the product form sends it (inside the "colors" JSON field). */
interface ColorEntry {
  id: unknown;
  name: unknown;
  hex: unknown;
  price: unknown;
  compare_price: unknown;
  stock: unknown;
  order: unknown;
}

function parseColors(raw: FormDataEntryValue | null): ColorEntry[] {
  try {
    const list = JSON.parse(String(raw ?? "[]"));
    return Array.isArray(list) ? list.slice(0, 30) : [];
  } catch {
    return [];
  }
}

export async function saveProduct(_prev: string | null, form: FormData): Promise<string | null> {
  await requireAdmin();
  const id = Number(form.get("id")) || null;

  let input: ProductInput;
  try {
    // Photos in their final order: kept ones by path, new ones by their index among the uploads.
    const files = form.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
    const saved = new Map<number, string>();
    async function photos(entries: unknown[]): Promise<string[]> {
      const images: string[] = [];
      for (const entry of entries.map(String)) {
        if (entry.startsWith("keep:")) {
          const src = entry.slice(5);
          if (/^\/media\/[\w-]+\.(jpg|png|webp|avif|svg)$/.test(src)) images.push(src);
        } else if (entry.startsWith("new:")) {
          const n = Number(entry.slice(4));
          const file = files[n];
          if (!file) continue;
          if (!saved.has(n)) saved.set(n, saveUpload(new Uint8Array(await file.arrayBuffer()), file.type));
          images.push(saved.get(n)!);
        }
      }
      return images.slice(0, 8);
    }

    const variants: VariantInput[] = [];
    for (const c of parseColors(form.get("colors"))) {
      variants.push({
        id: Number(c.id) || null,
        name: String(c.name ?? ""),
        hex: String(c.hex ?? ""),
        price: wholeNumber(String(c.price ?? "")) ?? Number.NaN,
        comparePrice: wholeNumber(String(c.compare_price ?? "")),
        stock: wholeNumber(String(c.stock ?? "")) ?? 0,
        images: await photos(Array.isArray(c.order) ? c.order : []),
      });
    }

    const price = wholeNumber(form.get("price"));
    const stock = wholeNumber(form.get("stock"));
    input = {
      name: String(form.get("name") ?? ""),
      description: String(form.get("description") ?? ""),
      price: price ?? Number.NaN,
      comparePrice: wholeNumber(form.get("compare_price")),
      stock: stock ?? 0,
      categoryId: Number(form.get("category_id")),
      images: await photos(form.getAll("order")),
      variants,
      isActive: form.get("is_active") === "on",
    };
    if (id) updateProduct(id, input);
    else createProduct(input);
  } catch (err) {
    if (err instanceof UserError) return err.message;
    throw err;
  }
  revalidatePath("/products");
  redirect("/products?saved=1");
}

export async function removeProduct(form: FormData) {
  await requireAdmin();
  deleteProduct(Number(form.get("id")));
  revalidatePath("/products");
  redirect("/products?deleted=1");
}

/** One place up or down on a store page: «كل المنتجات» (no category) or the chosen category's page. */
export async function moveProductAction(form: FormData) {
  await requireAdmin();
  const category = Number(form.get("category"));
  moveProduct(
    Number(form.get("id")),
    Number.isInteger(category) && category > 0 ? category : null,
    form.get("direction") === "down" ? "down" : "up",
  );
  revalidatePath("/products");
}
