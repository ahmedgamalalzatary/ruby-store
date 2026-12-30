"use server";

import { getProduct, normalizePhone, placeOrder, UserError } from "@ruby/db";

export interface BagProduct {
  id: number;
  name: string;
  price: number;
  image: string | null;
  color: string | null;
  /** 0 when the product was hidden or deleted. */
  stock: number;
}

/** Today's price and stock for what is in a visitor's bag (the bag itself lives in their browser). */
export async function refreshBag(ids: number[]): Promise<BagProduct[]> {
  return ids.slice(0, 50).map((id) => {
    const p = getProduct(Number(id));
    if (!p || !p.is_active) return { id, name: "", price: 0, image: null, color: null, stock: 0 };
    return { id, name: p.name, price: p.price, image: p.images[0] ?? null, color: p.color, stock: p.stock };
  });
}

export interface CheckoutInput {
  customerName: string;
  phone: string;
  governorate: string;
  address: string;
  notes: string;
  items: { productId: number; quantity: number }[];
}

export type CheckoutResult = { ok: true; orderId: number; phone: string } | { ok: false; error: string };

export async function checkout(input: CheckoutInput): Promise<CheckoutResult> {
  try {
    const orderId = placeOrder({
      customerName: String(input.customerName ?? ""),
      phone: String(input.phone ?? ""),
      governorate: String(input.governorate ?? ""),
      address: String(input.address ?? ""),
      notes: String(input.notes ?? "").slice(0, 500),
      items: (Array.isArray(input.items) ? input.items : []).slice(0, 50).map((i) => ({
        productId: Number(i.productId),
        quantity: Number(i.quantity),
      })),
    });
    return { ok: true, orderId, phone: normalizePhone(input.phone)! };
  } catch (err) {
    if (err instanceof UserError) return { ok: false, error: err.message };
    console.error(err);
    return { ok: false, error: "حصلت مشكلة وإحنا بنسجل الطلب، جرّب تاني بعد شوية" };
  }
}
