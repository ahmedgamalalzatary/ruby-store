"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createProduct, deleteProduct, saveUpload, updateProduct, UserError, type ProductInput } from "@ruby/db";
import { requireAdmin } from "@/lib/session";

/** "250" → 250, "" → null, anything else → NaN (rejected by the checks in the db package). */
function wholeNumber(value: FormDataEntryValue | null): number | null {
  const text = String(value ?? "")
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[,\s]/g, "");
  if (!text) return null;
  return /^\d+$/.test(text) ? Number(text) : Number.NaN;
}

const HEX = /^#[0-9a-f]{6}$/i;

export async function saveProduct(_prev: string | null, form: FormData): Promise<string | null> {
  await requireAdmin();
  const id = Number(form.get("id")) || null;

  let input: ProductInput;
  try {
    // Photos in their final order: kept ones by path, new ones by their index among the uploads.
    const files = form.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
    const images: string[] = [];
    for (const entry of form.getAll("order").map(String)) {
      if (entry.startsWith("keep:")) {
        const src = entry.slice(5);
        if (/^\/media\/[\w-]+\.(jpg|png|webp|avif|svg)$/.test(src)) images.push(src);
      } else if (entry.startsWith("new:")) {
        const file = files[Number(entry.slice(4))];
        if (file) images.push(saveUpload(new Uint8Array(await file.arrayBuffer()), file.type));
      }
    }
    const color = String(form.get("color") ?? "");
    const price = wholeNumber(form.get("price"));
    const stock = wholeNumber(form.get("stock"));
    input = {
      name: String(form.get("name") ?? ""),
      description: String(form.get("description") ?? ""),
      price: price ?? Number.NaN,
      comparePrice: wholeNumber(form.get("compare_price")),
      stock: stock ?? 0,
      categoryId: Number(form.get("category_id")),
      images: images.slice(0, 8),
      color: HEX.test(color) ? color : null,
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
