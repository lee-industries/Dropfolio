/** The storefront's header and footer. */
export function SiteHeader() {
  return <header className="site-header">
    <a className="logo" href="/"><span className="logo-mark" aria-hidden="true">◆</span>Dropfolio</a>
    <nav><a href="/#sets">Sets</a><a href="/#mystery">Mystery</a><a href="/shop">Shop</a><a href="/blog">Blog</a><a href="/#how">How it works</a></nav>
  </header>;
}

export function SiteFooter() {
  return <footer className="site-footer">
    <span>© {new Date().getFullYear()} Dropfolio · Curated Pokémon and sports card drops</span>
    <nav><a href="/blog">Blog</a><a href="/shop">Shop</a><a href="/admin">Admin</a></nav>
  </footer>;
}
