import { CONTACT } from '@/content/contact';
import { isComingSoon } from '@/lib/coming-soon';
import { Suspense } from 'react';
import { HeaderAccount } from './header-account';
import { SiteNavigation } from './site-navigation';
/** Navigation combines the collector tier and account controls. */
export function SiteHeader() {
  const comingSoon = isComingSoon();
  return <header className={`site-header${comingSoon ? ' site-header-launch' : ''}`}><Suspense fallback={<SiteNavigation preferences={null} loading comingSoon={comingSoon} />}><HeaderAccount comingSoon={comingSoon} /></Suspense></header>;
}

export function SiteFooter() {
  const comingSoon = isComingSoon();
  return <footer className="site-footer">
    <div className="footer-brand"><img src="/brand/dropfolio-profile.jpg" width={44} height={44} alt="" loading="lazy" /><div><strong className="brand-wordmark">Dropfolio</strong><span>Sports cards. Made personal.</span><small>© {new Date().getFullYear()} Dropfolio</small></div></div>
    <nav aria-label="Footer navigation"><a href="/contact">Contact</a><a href="/collectors-club/terms">Club terms</a><a href={`mailto:${CONTACT.general}`}>{CONTACT.general}</a>{comingSoon ? <a href="https://www.whatnot.com/user/dropfolio" target="_blank" rel="noopener noreferrer">Whatnot ↗</a> : <a href="/drops">View drops</a>}</nav>
  </footer>;
}
