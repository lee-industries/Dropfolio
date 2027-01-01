import Link from 'next/link';
export function HomeHero() {
  return <section className="hero brand-hero" aria-labelledby="home-title">
    <div className="brand-hero-copy"><p className="eyebrow">Dropfolio / Sports cards</p><h1 id="home-title">Sports cards.<br /><span>Made personal.</span></h1><p className="lead">From the gridiron to the hardwood and the diamond. Find singles, explore curated collections, and collect around the teams you love.</p><div className="hero-actions"><Link className="button" href="/drops">View drops <span aria-hidden="true">↗</span></Link><a className="button ghost" href="#collectors-club">Learn about Collector’s Club <span aria-hidden="true">↓</span></a></div><ul className="brand-sports" aria-label="Sports we collect"><li>Football</li><li>Basketball</li><li>Baseball</li></ul></div>
    <div className="brand-hero-art"><div className="brand-logo-orbit"><img src="/brand/dropfolio-profile.jpg" alt="Dropfolio Sports Cards — football, basketball and baseball" width={256} height={256} fetchPriority="high" /></div><p>Your team. Your drop. Your collection.</p></div>
  </section>;
}
