// The site's shared header and footer.
//
// Every top-level page the site publishes is reachable from one of these two:
// the header carries the brand, the nav (config.nav) and the one primary
// action; the footer carries config.footerGroups, the smallprint and
// config.footerNote. Their whole look is the site's own design (a candlelit
// ground with one gold accent), styled in app/globals.css.

"use client";

import { useState } from "react";
import { Container } from "../Layout";
import { uiStringsFor, type UiStrings } from "@/lib/ui-strings";
import { AccountArea } from "../AccountArea";

export type ChromeLink = { label: string; href: string };
export type ChromeGroup = { title: string; links: ChromeLink[] };
export type ChromeProps = {
  brandName: string;
  nav: ChromeLink[];
  footerGroups: ChromeGroup[];
  footerNote: string;
  path?: string;
  language?: string;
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

export function SiteHeader({ brandName, nav, path, language }: Omit<ChromeProps, "footerGroups" | "footerNote">) {
  const t: UiStrings = uiStringsFor(language ?? "en");
  const [open, setOpen] = useState(false);
  const href = (link: ChromeLink) => (link.href.startsWith("/") ? link.href : "/");
  const isCurrent = (link: ChromeLink) => path !== undefined && (path === href(link) || (href(link) !== "/" && path.startsWith(href(link))));
  const links = nav.map((link) => (
    <a key={link.href} href={href(link)} aria-current={isCurrent(link) ? "page" : undefined}>
      {link.label}
    </a>
  ));
  return (
    <header className="site-header">
      <Container className="site-header-inner">
        <a className="brand" href="/">
          <BrandMark />
          {brandName}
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
              <a href="/light-a-virtual-candle/">Light a virtual candle</a>
              <a href="/online-obituary-writer/">Write an obituary</a>
              <a href="/funeral-qr-code/">Funeral QR code</a>
              <a href="/about/">About</a>
              <a href="/contact/">Contact</a>
              <AccountArea layout="list" />
            </nav>
          </Container>
        </div>
      ) : null}
    </header>
  );
}

export function SiteFooter({ brandName, footerGroups, footerNote, path, language }: Omit<ChromeProps, "nav">) {
  const t: UiStrings = uiStringsFor(language ?? "en");
  return (
    <footer className="site-footer">
      <Container>
        <div className="footer-grid">
          <div>
            <a className="brand" href="/">
              <BrandMark />
              {brandName}
            </a>
            <p className="smallprint footer-note">{footerNote}</p>
          </div>
          {footerGroups.map((group) => (
            <div className="footer-group" key={group.title}>
              <h3>{group.title}</h3>
              <ul>
                {group.links.map((link) => (
                  <li key={link.href}>
                    <a href={link.href.startsWith("/") ? link.href : "/"}>
                      {link.label}
                      {path !== undefined && path === link.href ? null : null}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="smallprint" style={{ marginTop: "var(--space-group)" }}>
          {t.skipToContent === "Skip to content" ? `© ${new Date().getFullYear()} ${brandName}. Written for the people remembering.` : ""}
        </p>
      </Container>
    </footer>
  );
}
