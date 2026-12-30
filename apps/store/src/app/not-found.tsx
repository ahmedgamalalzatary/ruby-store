import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap lost">
      <h1>الصفحة دي مش موجودة</h1>
      <p>يمكن المنتج اتشال أو الرابط فيه غلطة.</p>
      <Link href="/products" className="btn btn-primary">
        شوف كل المنتجات
      </Link>
    </div>
  );
}
