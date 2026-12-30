"use server";

import { revalidatePath } from "next/cache";
import { setOrderStatus, UserError, type OrderStatus } from "@ruby/db";
import { requireAdmin } from "@/lib/session";

export async function changeStatus(_prev: string | null, form: FormData): Promise<string | null> {
  await requireAdmin();
  const id = Number(form.get("id"));
  try {
    setOrderStatus(id, String(form.get("status")) as OrderStatus);
  } catch (err) {
    if (err instanceof UserError) return err.message;
    throw err;
  }
  revalidatePath("/", "layout");
  return null;
}
