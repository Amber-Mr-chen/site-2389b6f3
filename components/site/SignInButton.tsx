"use client";

import { useEffect, useState } from "react";
import { uiStringsFor } from "@/lib/ui-strings";

const t = uiStringsFor("en");

export function SignInButton() {
  const [ready, setReady] = useState<boolean | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/auth/config")
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { sign_in_ready?: boolean } | null) => {
        if (alive) setReady(Boolean(j && j.sign_in_ready));
      })
      .catch(() => {
        if (alive) setReady(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  if (ready === null) {
    return (
      <span className="signin-link signin-pending" aria-hidden="true">
        {t.signIn}
      </span>
    );
  }
  if (!ready) {
    return (
      <button type="button" className="signin-link" disabled aria-disabled="true">
        {t.signInSoon}
      </button>
    );
  }
  return (
    <a className="signin-link" href="/api/auth/google/start" data-shipsite-google-login="true">
      {t.signIn}
    </a>
  );
}
