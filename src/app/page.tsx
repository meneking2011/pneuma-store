import Image from "next/image";
import Link from "next/link";

export default function HomePage() {
  return (
    <main className="page-shell">
      <div className="glow glow-a" aria-hidden="true" />
      <div className="glow glow-b" aria-hidden="true" />
      <header className="nav glass">
        <Link href="/" className="brand" aria-label="Pneuma Store home">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
          <span>PNEUMA <span className="brand-muted">/ STORE</span></span>
        </Link>
        <nav aria-label="Main navigation"><Link href="/shop">Shop</Link><Link href="/collections/nigeria">Nigeria</Link><Link href="/collections/us">United States</Link></nav>
        <Link href="/cart" className="bag">Your bag <span aria-hidden="true">↗</span></Link>
      </header>

      <section className="hero" aria-labelledby="hero-title">
        <div className="visual" aria-label="A sculptural massage gun concept, turning gently as you scroll">
          <div className="vortex vortex-one" aria-hidden="true" /><div className="vortex vortex-two" aria-hidden="true" />
          <div className="product-wrap"><Image className="product-image" src="/images/recovery-gun.svg" alt="Midnight navy recovery massage gun with violet and peach accents" width={680} height={680} priority /></div>
          <span className="visual-label label-top">RECOVERY / 01</span><span className="visual-label label-bottom">A LIGHTER WAY TO FEEL</span>
        </div>
        <div className="hero-copy">
          <p className="eyebrow"><i /> RESTORE YOUR RHYTHM</p>
          <h1 id="hero-title">Sleep deep.<br /><span>Wake lighter.</span></h1>
          <p className="lead">Thoughtful recovery essentials for a softer landing at the end of every day.</p>
          <div className="actions"><Link className="primary" href="/shop">Explore the collection <b aria-hidden="true">↗</b></Link><Link className="secondary" href="/collections/nigeria">Power your home</Link></div>
          <p className="micro">— &nbsp; REST BETTER. LIVE LIGHTER.</p>
        </div>
      </section>

      <section className="intro"><div><p className="eyebrow">MADE FOR THE IN-BETWEEN</p><h2>A little more ease,<br /><span>in every day.</span></h2></div><p>From deeper rest to a more resilient home, Pneuma brings thoughtful recovery and everyday essentials into one calmer space.</p></section>
      <section className="catalog" aria-labelledby="catalog-title"><div className="catalog-head"><div><p className="eyebrow">THE COLLECTION</p><h2 id="catalog-title">Find your <span>reset.</span></h2></div><p>Thoughtful essentials, coming into focus.</p></div><div className="empty glass"><span className="empty-mark" aria-hidden="true">✳</span><p className="eyebrow">YOUR NEXT FAVOURITE IS ON ITS WAY</p><h3>Good things take shape.</h3><p>Published products will appear here from the live Pneuma catalogue. No sample products are shown.</p></div></section>
      <footer><span>© {new Date().getFullYear()} PNEUMA STORE</span><span>RESTORE YOUR RHYTHM.</span></footer>
    </main>
  );
}
