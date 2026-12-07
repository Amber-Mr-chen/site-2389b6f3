// The site's shared header and footer.
//
// The platform's FrozenCopy and NativeToolHome render these against the site
// config, so their props take the whole SiteConfig: the header carries the
// brand (config.brandLogo when it is set, the drawn candle mark otherwise),
// config.nav as the visible header strip and the one primary action; the
// footer carries config.footerGroups, the smallprint and config.footerNote.
// Their whole look is the site's own design (a candlelit ground with one gold
// accent), styled in app/globals.css.

"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Container } from "../Layout";
import { uiStringsFor, type UiStrings } from "@/lib/ui-strings";
import { AccountArea } from "../AccountArea";
import type { SiteConfig } from "@/lib/site-config";

export type ChromeLink = { label: string; href: string };
export type ChromeGroup = { title: string; links: ChromeLink[] };

export type SiteHeaderProps = {
  config: SiteConfig;
  language?: string;
  /** Optional override; without it the header reads the real pathname. */
  currentPath?: string;
};

export type SiteFooterProps = {
  config: SiteConfig;
  language?: string;
  currentPath?: string;
};

function BrandMark() {
  return (
    <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true" focusable="false">
      <circle cx="15" cy="15" r="14" fill="var(--accent-soft)" />
      <path
        d="M15 5c2.6 3 4.4 5 4.4 8a4.4 4.4 0 0 1-8.8 0c0-3 1.8-5 4.4-8Z"
        fill="var(--accent)"
      />
      <rect x="11.5" y="16.5" width="7" height="8.5" rx="1.6" fill="#efe3cf" />
    </svg>
  );
}

function brandImage(config: SiteConfig) {
  return config.brandLogo ? (
    <img className="brand-logo" src={config.brandLogo} alt="" width={30} height={30} />
  ) : (
    <BrandMark />
  );
}

function normalizeHref(link: ChromeLink) {
  return link.href.startsWith("/") ? link.href : "/";
}

function isCurrentPath(current: string, href: string) {
  return current === href || (href !== "/" && current.startsWith(href));
}

export function SiteHeader({ config, language, currentPath }: SiteHeaderProps) {
  const t: UiStrings = uiStringsFor(language ?? config.language ?? "en");
  const pathname = usePathname();
  const current = currentPath ?? pathname ?? "/";
  const [open, setOpen] = useState(false);
  const links = config.nav.map((link) => (
    <a
      key={link.href}
      href={normalizeHref(link)}
      aria-current={isCurrentPath(current, normalizeHref(link)) ? "page" : undefined}
    >
      {link.label}
    </a>
  ));
  return (
    <header className="site-header">
      <Container className="site-header-inner">
        <a className="brand" href="/">
          {brandImage(config)}
          {config.brandName}
        </a>
        <nav className="main-nav" aria-label={t.navLabel}>
          {links}
        </nav>
        <div className="header-actions">
          <a className="header-cta" href="/create-a-memorial-page/">
            {t.startMemorial}
          </a>
          <AccountArea />
          <button type="button" className="menu-btn" aria-expanded={open} aria-controls="phone-menu" onClick={() => setOpen(!open)}>
            {open ? t.close : t.menu}
          </button>
        </div>
      </Container>
      {open ? (
        <div className="phone-menu" id="phone-menu">
          <Container>
            <nav aria-label={t.navLabel}>
              <a href="/create-a-memorial-page/">{t.startMemorial}</a>
              {links}
              <AccountArea layout="list" />
            </nav>
          </Container>
        </div>
      ) : null}
    </header>
  );
}

export function SiteFooter({ config, language }: SiteFooterProps) {
  const t: UiStrings = uiStringsFor(language ?? config.language ?? "en");
  const footerGroups: ChromeGroup[] = config.footerGroups ?? [];
  return (
    <footer className="site-footer">
      <Container>
        <div className="footer-grid">
          <div>
            <a className="brand" href="/">
              {brandImage(config)}
              {config.brandName}
            </a>
            <p className="smallprint footer-note">{config.footerNote}</p>
          </div>
          {footerGroups.map((group) => (
            <div className="footer-group" key={group.title}>
              <h3>{group.title}</h3>
              <ul>
                {group.links.map((link) => (
                  <li key={link.href}>
                    <a href={normalizeHref(link)}>{link.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="smallprint" style={{ marginTop: "var(--space-group)" }}>
          {t.skipToContent === "Skip to content" ? `© ${new Date().getFullYear()} ${config.brandName}. Written for the people remembering.` : ""}
        </p>
      </Container>
    </footer>
  );
}
