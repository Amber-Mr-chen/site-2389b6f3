import Link from "next/link";
import { uiStringsFor } from "@/lib/ui-strings";
import { MobileNav } from "./MobileNav";
import { SignInButton } from "./SignInButton";
import { PageViewTracker } from "./PageViewTracker";

type NavLink = { label: string; href: string };
type FooterGroup = { title: string; links: NavLink[] };
type SiteConfigLite = {
  nav: NavLink[];
  navGroups?: { label: string; links: NavLink[] }[];
  brandLogo?: string | null;
  footerGroups: FooterGroup[];
  footerNote?: string;
  siteName?: string;
};

import siteConfigJson from "@/lib/site-config.json";
const config = siteConfigJson as unknown as SiteConfigLite;

const BRAND = "Online Memorial";

export function SiteHeader({ activePath }: { activePath: string }) {
  const t = uiStringsFor("en");
  const guideLinks = config.navGroups?.[0]?.links ?? [];
  const menuLinks: NavLink[] = [...config.nav, ...guideLinks, { label: t.headerCta, href: "/#memorial-builder" }];
  return (
    <header className="site-header">
      <a className="skip-link" href="#main">{t.skipToContent}</a>
      <div className="container header-bar">
        <Link href="/" className="brand">
          {config.brandLogo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={config.brandLogo} alt="" width={30} height={30} className="brand-mark" />
          ) : null}
          <span className="brand-name">{config.siteName ?? BRAND}</span>
        </Link>
        <nav className="header-nav" aria-label={t.navAria}>
          {config.nav.map((l) => (
            <Link key={l.href} href={l.href} className="header-link" aria-current={activePath === l.href ? "page" : undefined}>
              {l.label}
            </Link>
          ))}
          {guideLinks.map((l) => (
            <Link key={l.href} href={l.href} className="header-link" aria-current={activePath === l.href ? "page" : undefined}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="header-actions">
          <SignInButton />
          <Link href="/#memorial-builder" className="btn btn-primary btn-header-cta">
            {t.headerCta}
          </Link>
        </div>
        <MobileNav
          links={menuLinks}
          activePath={activePath}
          menuLabel={t.navMenu}
          closeLabel={t.navClose}
          ctaLabel={t.headerCta}
          navAria={t.navMenuAria}
        />
      </div>
      <PageViewTracker route={activePath} />
    </header>
  );
}

export function SiteFooter() {
  const t = uiStringsFor("en");
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <div className="brand">
            {config.brandLogo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={config.brandLogo} alt="" width={26} height={26} className="brand-mark" />
            ) : null}
            <span className="brand-name">{config.siteName ?? BRAND}</span>
          </div>
          {config.footerNote ? <p className="footer-note">{config.footerNote}</p> : null}
        </div>
        {config.footerGroups.map((g) => (
          <nav key={g.title} className="footer-group" aria-label={g.title}>
            <h2 className="footer-heading">{g.title}</h2>
            <ul className="footer-links">
              {g.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="footer-link">{l.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="container footer-smallprint">
        <p>© {new Date().getFullYear()} {config.siteName ?? BRAND}. {t.footerSmallprint}</p>
        <p>{t.footerPhotoCredit}</p>
        <p>
          {t.footerMadeWith}{" "}
          <a href="https://shipsite.ai" className="footer-link">ShipSite.ai</a>
        </p>
      </div>
    </footer>
  );
}
