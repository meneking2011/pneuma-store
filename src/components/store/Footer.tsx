import Link from "next/link";

export default function Footer() {
  return (
    <footer className="site-foot">
      <span>© {new Date().getFullYear()} Pneuma</span>
      <nav aria-label="Footer">
        <Link href="/shop">Shop</Link>
        <Link href="/checkout">Checkout</Link>
        <Link href="/affiliate">Affiliates</Link>
      </nav>
    </footer>
  );
}
