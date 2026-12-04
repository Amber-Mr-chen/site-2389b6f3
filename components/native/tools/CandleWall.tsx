"use client";

import { useEffect, useState } from "react";

export type Candle = {
  id: number | string;
  person: string;
  message?: string | null;
  lit_at: string;
};

type WallData = { total: number; candles: Candle[] };

export function CandleIcon() {
  return (
    <svg viewBox="0 0 24 32" width="22" height="30" aria-hidden="true" className="candle-svg">
      <path
        className="flame-outer"
        d="M12 2.5 C15.6 6.8 17.2 9.5 17.2 12.2 A5.2 5.2 0 0 1 6.8 12.2 C6.8 9.5 8.4 6.8 12 2.5 Z"
        fill="var(--accent)"
      />
      <path
        className="flame-core"
        d="M12 7.6 C13.7 10 14.3 11.3 14.3 12.8 A2.3 2.3 0 0 1 9.7 12.8 C9.7 11.3 10.3 10 12 7.6 Z"
        fill="#f6d9a0"
      />
      <rect x="11.4" y="16.4" width="1.2" height="2.8" rx="0.6" fill="#5c4a3a" />
      <rect x="8" y="19.2" width="8" height="10.8" rx="2" fill="#efe6d4" />
      <rect x="8" y="19.2" width="8" height="2.6" rx="1.3" fill="#f8f1e2" />
    </svg>
  );
}

import { Flame } from "../FlameCanvas";

function shortDate(iso: string) {
  try {
    return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(iso));
  } catch {
    return "";
  }
}

export function CandleWall({
  heading,
  countTemplate,
  emptyLine,
  errorLine,
  newCandles,
  limit = 12,
}: {
  heading: string;
  countTemplate: string;
  emptyLine: string;
  errorLine: string;
  newCandles?: Candle[];
  limit?: number;
}) {
  const [data, setData] = useState<WallData | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/candles")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j: WallData) => {
        if (alive) setData(j);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  const base = data?.candles ?? [];
  const sharedId = (() => {
    try {
      return new URLSearchParams(window.location.search).get("candle");
    } catch {
      return null;
    }
  })();
  const extraIds = new Set((newCandles ?? []).map((c) => String(c.id)));
  const shown = [...(newCandles ?? []), ...base.filter((c) => !extraIds.has(String(c.id)))].slice(0, limit);
  const total = (data?.total ?? 0) + (newCandles?.filter((c) => !base.some((b) => String(b.id) === String(c.id))).length ?? 0);

  return (
    <section className="candle-wall" aria-label={heading}>
      <div className="candle-wall-head">
        <h2 className="candle-wall-heading">{heading}</h2>
        <p className="candle-count">{countTemplate.replace("{count}", String(total))}</p>
      </div>
      {failed ? (
        <p className="wall-note">{errorLine}</p>
      ) : shown.length === 0 ? (
        <p className="wall-note">{emptyLine}</p>
      ) : (
        <ul className="candle-grid">
          {shown.map((c) => (
            <li
              key={String(c.id)}
              id={`candle-${c.id}`}
              className={`candle-item${sharedId && String(c.id) === sharedId ? " is-shared" : ""}`}
              aria-current={sharedId && String(c.id) === sharedId ? "true" : undefined}
            >
              <Flame height={34} />
              <span className="candle-person">{c.person}</span>
              {c.message ? <span className="candle-message">“{c.message}”</span> : null}
              <time className="candle-when" dateTime={c.lit_at}>
                {shortDate(c.lit_at)}
              </time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
