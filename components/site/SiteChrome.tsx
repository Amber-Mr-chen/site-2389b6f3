"use client";

// The site's shared header and footer, in the approved vigil design (dark
// ground, one warm amber accent). Exports SiteHeader and SiteFooter; every
// page renders both.

import PrivacyChoices from "./PrivacyChoices";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { AccountArea } from "@/components/AccountArea";
import { siteConfig } from "@/lib/site-config";
import type { SiteConfig } from "@/lib/site-config";

type ChromeProps = { config?: SiteConfig; language?: string; currentPath?: string };

const samePath = (href: string, pathname: string) => {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href.endsWith("/") ? href : `${href}/`);
};

function Flame() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M12 2c1.2 3.2 4.6 4.6 4.6 9a4.6 4.6 0 0 1-9.2 0c0-1.6.6-2.7 1.4-3.9.3 1 .9 1.7 1.8 2.2C10.3 6.9 11 4.5 12 2z"
        fill="#e8a13c"
      />
      <path d="M7 20.5h10" stroke="#e8a13c" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function SiteHeader({ config = siteConfig, language, currentPath }: ChromeProps) {
  const routedPath = usePathname() ?? "/";
  const pathname = currentPath ?? routedPath;
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const nav = config.nav ?? [];
  const primary = nav ?? [];
  const footerGroups = config.footerGroups ?? [];
  const guides = footerGroups.find((group) => group.title === "Guides")?.links ?? [];

  const navLink = (item: { label: string; href: string }) => {
    const active = samePath(item.href, pathname);
    return (
      <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className="sm-headerlink">
        {item.label}
      </Link>
    );
  };

  return (
    <header className="sm-header">
      <a href="#main" className="sm-skiplink">
        Skip to content
      </a>
      <div className="sm-headerrow">
        <Link href="/" className="sm-brand" aria-label="Everlight Memorial, home">
          {config.brandLogo ? (
            <img src={config.brandLogo} alt="" className="brand-logo" width={26} height={26} />
          ) : (
            <Flame />
          )}
          <span>Everlight Memorial</span>
        </Link>

        <nav aria-label="Main navigation" className="sm-nav">
          {primary.map(navLink)}
          <details className="sm-menudetails">
            <summary className="sm-headerlink">Guides</summary>
            <div className="sm-menu">
              {guides.map((item) => (
                <Link key={item.href} href={item.href} className="sm-menuitem">
                  {item.label}
                </Link>
              ))}
            </div>
          </details>
        </nav>

        <div className="sm-headright">
          <AccountArea />
          <Link href="/create-a-memorial-page/" className="sm-headercta">
            Create a memorial page
          </Link>
          <button
            type="button"
            className="sm-burger"
            aria-expanded={open}
            aria-controls="sm-mobile-menu"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </div>

      {open ? (
        <nav id="sm-mobile-menu" aria-label="Main navigation, menu" className="sm-mobilenav">
          {primary.map(navLink)}
          <p className="sm-mobileheading">Guides</p>
          {guides.map(navLink)}
          <p className="sm-mobileheading">Site</p>
          <Link href="/pricing/" className="sm-headerlink">
            Pricing
          </Link>
          <Link href="/about/" className="sm-headerlink">
            About
          </Link>
          <Link href="/contact/" className="sm-headerlink">
            Contact
          </Link>
          <AccountArea layout="list" />
        </nav>
      ) : null}
    </header>
  );
}

export function SiteFooter({ config = siteConfig, language }: ChromeProps) {
  const footerGroups = config.footerGroups ?? [];
  return (
    <footer className="sm-footer">
      <div className="sm-footergrid">
        {footerGroups.map((group) => (
          <div key={group.title} className="sm-footgroup">
            <p className="sm-footheading">{group.title}</p>
            {group.links.map((link) => (
              <Link key={link.href} href={link.href} className="sm-footlink">
                {link.label}
              </Link>
            ))}
          </div>
        ))}
      </div>
      <div className="sm-footnote">
        <p>© {new Date().getFullYear()} Everlight Memorial</p>
        <p>
          Contact: <a href="mailto:hello@onlinememorial.shop">hello@onlinememorial.shop</a>
        </p>
        <p><a href="mailto:hello@onlinememorial.shop?subject=Image%20complaint">Report an image concern</a> — include the page link and identify the photo.</p>
        <p>Operated by Everlight Memorial · onlinememorial.shop</p>
        <PrivacyChoices />
        {siteConfig.footerNote ? <p>{siteConfig.footerNote}</p> : null}
      </div>
    </footer>
  );
}
