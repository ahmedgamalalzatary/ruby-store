"use server";

import { getProduct, normalizePhone, placeOrder, UserError } from "@ruby/db";

export interface BagProduct {
  id: number;
  variantId: number | null;
  name: string;
  colorName: string | null;
  price: number;
  image: string | null;
  /** 0 when the product (or its color) was hidden or deleted, or no longer matches the bag. */
  stock: number;
}

/** Today's price and stock for what is in a visitor's bag (the bag itself lives in their browser). */
export async function refreshBag(lines: { id: number; variantId: number | null }[]): Promise<BagProduct[]> {
  return (Array.isArray(lines) ? lines : []).slice(0, 50).map((line) => {
    const id = Number(line?.id);
    const variantId = line?.variantId == null ? null : Number(line.variantId);
    const gone = { id, variantId, name: "", colorName: null, price: 0, image: null, stock: 0 };
    const p = getProduct(id);
    if (!p || !p.is_active) return gone;
    if (p.variants.length === 0) {
      if (variantId !== null) return { ...gone, name: p.name };
      return { ...gone, name: p.name, price: p.price, image: p.images[0] ?? null, stock: p.stock };
    }
    const v = p.variants.find((x) => x.id === variantId);
    if (!v) return { ...gone, name: p.name };
    return { id, variantId, name: p.name, colorName: v.name, price: v.price, image: v.images[0] ?? null, stock: v.stock };
  });
}

export interface CheckoutInput {
  customerName: string;
  phone: string;
  governorate: string;
  address: string;
  notes: string;
  items: { productId: number; variantId: number | null; quantity: number }[];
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
        variantId: i.variantId == null ? null : Number(i.variantId),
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
