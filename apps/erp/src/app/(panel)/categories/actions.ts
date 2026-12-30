"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  createCategory,
  deleteCategory,
  getCategory,
  saveUpload,
  updateCategory,
  UserError,
  type CategoryInput,
} from "@ruby/db";
import { requireAdmin } from "@/lib/session";

export async function saveCategory(_prev: string | null, form: FormData): Promise<string | null> {
  await requireAdmin();
  const id = Number(form.get("id")) || null;
  try {
    const parentRaw = String(form.get("parent_id") ?? "");
    let image: string | null = id ? (getCategory(id)?.image ?? null) : null;
    if (form.get("remove_image") === "on") image = null;
    const file = form.get("image");
    if (file instanceof File && file.size > 0) image = saveUpload(new Uint8Array(await file.arrayBuffer()), file.type);
    const sort = Number(String(form.get("sort_order") ?? "0").trim() || 0);
    const input: CategoryInput = {
      name: String(form.get("name") ?? ""),
      parentId: parentRaw ? Number(parentRaw) : null,
      sortOrder: Number.isFinite(sort) ? Math.trunc(sort) : 0,
      image,
    };
    if (id) updateCategory(id, input);
    else createCategory(input);
  } catch (err) {
    if (err instanceof UserError) return err.message;
    throw err;
  }
  revalidatePath("/categories");
  redirect(`/categories?saved=${id ? "edit" : "new"}`);
}

export async function removeCategory(_prev: string | null, form: FormData): Promise<string | null> {
  await requireAdmin();
  try {
    deleteCategory(Number(form.get("id")));
  } catch (err) {
    if (err instanceof UserError) return err.message;
    throw err;
  }
  revalidatePath("/categories");
  redirect("/categories?saved=deleted");
}
