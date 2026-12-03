"use client";

import Link from "next/link";
import { useState } from "react";
import { SignInButton } from "./SignInButton";

type NavLink = { label: string; href: string };

export function MobileNav({
  links,
  activePath,
  menuLabel,
  closeLabel,
  ctaLabel,
  navAria,
}: {
  links: NavLink[];
  activePath: string;
  menuLabel: string;
  closeLabel: string;
  ctaLabel: string;
  navAria: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mobile-nav">
      <button
        type="button"
        className="menu-btn"
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen((v) => !v)}
      >
        <span aria-hidden="true" className="menu-icon">{open ? "✕" : "☰"}</span>
        <span className="menu-word">{open ? closeLabel : menuLabel}</span>
      </button>
      {open ? (
        <div id="mobile-menu" className="mobile-menu">
          <nav aria-label={navAria}>
            <ul className="mobile-menu-list">
              {links.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="mobile-menu-link"
                    aria-current={activePath === l.href ? "page" : undefined}
                    onClick={() => setOpen(false)}
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mobile-menu-actions">
            <SignInButton />
          </div>
        </div>
      ) : null}
    </div>
  );
}
