import Link from "next/link";

import { siteConfig } from "@/lib/site-config";

/* The site's own chrome: SiteHeader (skip link, brand, grouped nav, phone menu)
   and SiteFooter (footer groups from config, smallprint). Free-first site per
   the owner's decision: no sign-in and no checkout controls anywhere. */

export function SkipLink() {
  return (
    <a className="skip-link" href="#main">
      Skip to content
    </a>
  );
}

function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false">
      <path
        d="M12 2.6c1.1 2.6 3.4 4 3.4 7.2 0 1.5-.7 2.7-1.6 3.5.3-.7.3-1.7-.3-2.7-.7-1.2-1.9-2-2.5-3.7-.9 1.2-1.9 2.6-1.9 4.5 0 1.2.5 2.2 1.2 2.9-1.5-.4-2.7-1.9-2.7-4 0-3.5 3.3-4.8 4.4-7.7z"
        fill="var(--accent)"
      />
      <rect x="8.6" y="14.6" width="6.8" height="6.4" rx="1.4" fill="var(--secondary)" />
      <rect x="11.2" y="13.1" width="1.6" height="1.8" rx="0.8" fill="var(--accent)" />
    </svg>
  );
}

function SiteBrand({ path }: { path: string }) {
  return (
    <Link className="brand" href="/" aria-current={path === "/" ? "page" : undefined}>
      <BrandMark />
      <span className="brand-name">{siteConfig.brandName}</span>
    </Link>
  );
}

/** The shared header. Every page renders it with the page's own path. */
export function SiteHeader({ path }: { path: string }) {
  const guides = siteConfig.navGroups?.[0]?.items ?? [];
  const pricing = siteConfig.nav;
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <SiteBrand path={path} />
        <nav className="site-nav" aria-label="Main">
          <div className="nav-group">
            {guides.map((item) => (
              <Link
                key={item.href}
                className="nav-link"
                href={item.href}
                aria-current={path === item.href ? "page" : undefined}
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="nav-group">
            {pricing.map((item) => (
              <Link
                key={item.href}
                className="nav-link"
                href={item.href}
                aria-current={path === item.href ? "page" : undefined}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
        <Link className="btn btn-primary header-cta" href="/">
          Start a memorial page
        </Link>
        <details className="nav-menu">
          <summary aria-label="Open menu">Menu</summary>
          <div className="nav-menu-panel">
            <Link className="nav-menu-link" href="/" aria-current={path === "/" ? "page" : undefined}>
              Create a page
            </Link>
            {guides.map((item) => (
              <Link
                key={item.href}
                className="nav-menu-link"
                href={item.href}
                aria-current={path === item.href ? "page" : undefined}
              >
                {item.label}
              </Link>
            ))}
            {pricing.map((item) => (
              <Link key={item.href} className="nav-menu-link" href={item.href} aria-current={path === item.href ? "page" : undefined}>
                {item.label}
              </Link>
            ))}
          </div>
        </details>
      </div>
    </header>
  );
}

/** The shared footer: every published page is reachable from it. */
export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="footer-brand">
          <SiteBrand path="never" />
          <p className="footer-note">{siteConfig.footerNote}</p>
        </div>
        <div className="footer-groups">
          {siteConfig.footerGroups?.map((group) => (
            <nav className="footer-group" key={group.title} aria-label={group.title}>
              <h2 className="footer-group-title">{group.title}</h2>
              <ul>
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link className="footer-link" href={link.href}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
    </footer>
  );
}
