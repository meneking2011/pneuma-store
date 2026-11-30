import Link from "next/link";

export default function Footer() {
  return (
    <footer className="site-foot">
      <span>© {new Date().getFullYear()} Pneumora</span>
      <nav aria-label="Footer">
        <Link href="/shop">Shop</Link>
        <Link href="/checkout">Checkout</Link>
      </nav>
    </footer>
  );
}
