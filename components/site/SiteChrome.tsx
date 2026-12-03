"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { uiStringsFor } from "@/lib/ui-strings";
import type { SiteConfig } from "@/lib/site-config";
import { MobileNav } from "./MobileNav";
import { PageViewTracker } from "./PageViewTracker";

type NavLink = { label: string; href: string };

import siteConfigJson from "@/lib/site-config.json";
const footerConfig = siteConfigJson as unknown as SiteConfig;

const BRAND = "Online Memorial";

const normPath = (p: string) => (p.length > 1 ? p.replace(/\/+$/, "") : p);

export function SiteHeader({ config, currentPath }: { config: SiteConfig; currentPath?: string }) {
  const t = uiStringsFor("en");
  const pathname = usePathname();
  const activePath = normPath(pathname ?? currentPath ?? "/");
  const isActive = (href: string) => activePath === normPath(href);
  const guideLinks = config.navGroups?.[0]?.items ?? [];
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
          <span className="brand-name">{config.brandName ?? BRAND}</span>
        </Link>
        <nav className="header-nav" aria-label={t.navAria}>
          {[...config.nav, ...guideLinks].map((l) => (
            <Link key={l.href} href={l.href} className="header-link" aria-current={isActive(l.href) ? "page" : undefined}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="header-actions">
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
            {footerConfig.brandLogo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={footerConfig.brandLogo} alt="" width={26} height={26} className="brand-mark" />
            ) : null}
            <span className="brand-name">{footerConfig.brandName ?? BRAND}</span>
          </div>
          {footerConfig.footerNote ? <p className="footer-note">{footerConfig.footerNote}</p> : null}
        </div>
        {(footerConfig.footerGroups ?? []).map((g) => (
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
        <p>© {new Date().getFullYear()} {footerConfig.brandName ?? BRAND}. {t.footerSmallprint}</p>
        <p>{t.footerPhotoCredit}</p>
        <p>
          {t.footerMadeWith}{" "}
          <a href="https://shipsite.ai" className="footer-link">ShipSite.ai</a>
        </p>
      </div>
    </footer>
  );
}
