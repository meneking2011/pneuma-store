import Link from "next/link";
export default function HomePage() {
  return <main className="page-shell">
    <div className="glow glow-a" aria-hidden="true" /><div className="glow glow-b" aria-hidden="true" />
    <header className="nav glass">
      <Link href="/" className="brand"><span className="brand-mark">✳</span>PNEUMA <span className="brand-muted">/ STORE</span></Link>
      <nav><Link href="/shop">Shop</Link><Link href="/collections/nigeria">Nigeria</Link><Link href="/collections/us">United States</Link></nav>
      <Link href="/cart" className="bag">Your bag ↗</Link>
    </header>
    <section className="hero">
      <div className="hero-copy">
        <p className="eyebrow"><i /> RESTORE YOUR RHYTHM</p>
        <h1>Sleep deep.<br/><span>Wake light.</span></h1>
        <p className="lead">Targeted support for back and neck recovery, designed for relief, comfort, and better rest.</p>
        <div className="actions"><Link className="primary" href="/shop">Explore the collection <b>↗</b></Link><Link className="secondary" href="/collections/nigeria">Power your home</Link></div>
        <p className="micro">— &nbsp; REST BETTER. LIVE LIGHTER.</p>
      </div>
      <div className="visual" aria-label="Abstract luminous form">
        <div className="ring ring-one"/><div className="ring ring-two"/><div className="core"><div/></div>
        <span className="visual-label label-top">01 / RECOVERY</span><span className="visual-label label-bottom">A LIGHTER WAY TO FEEL</span>
      </div>
    </section>
    <section className="intro"><div><p className="eyebrow">MADE FOR THE IN-BETWEEN</p><h2>A little more ease,<br/><span>in every day.</span></h2></div><p>From deeper rest to a more resilient home, Pneuma brings thoughtful recovery and everyday essentials into one calmer space.</p></section>
    <section className="catalog"><div className="catalog-head"><div><p className="eyebrow">THE COLLECTION</p><h2>Find your <span>reset.</span></h2></div><p>Thoughtful essentials, coming into focus.</p></div><div className="empty glass"><span>✳</span><p className="eyebrow">YOUR NEXT FAVOURITE IS ON ITS WAY</p><h3>Good things take shape.</h3><p>Published products will appear here from the live Pneuma catalogue. No sample products are shown.</p></div></section>
    <footer><span>© {new Date().getFullYear()} PNEUMA STORE</span><span>RESTORE YOUR RHYTHM.</span></footer>
  </main>;
}
