"use client";

// The home page's live candle strip: the candles burning now, drawn as flame
// chips with the names beneath, and the real count from /api/candles. A
// visitor who wants to add one follows the link to the candle page.
import { useEffect, useState } from "react";
import { type UiStrings } from "@/lib/ui-strings";

type Candle = { id: string | number; person?: string; who?: string; name?: string; sender?: string; lit_by?: string; message?: string };

function personOf(c: Candle): string {
  return c.person ?? c.who ?? c.name ?? "Someone";
}
function litByOf(c: Candle): string {
  return c.sender ?? c.lit_by ?? c.who ?? "";
}

export default function CandleStrip({
  strings: t,
  moreHref = "/light-a-virtual-candle/",
  moreLabel,
}: {
  strings: UiStrings;
  moreHref?: string;
  moreLabel: string;
}) {
  const [candles, setCandles] = useState<Candle[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/candles", { headers: { accept: "application/json" } })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: unknown) => {
        if (!alive) return;
        const list = Array.isArray(data)
          ? (data as Candle[])
          : data && typeof data === "object" && Array.isArray((data as { candles?: Candle[] }).candles)
            ? ((data as { candles: Candle[] }).candles)
            : [];
        setCandles(list.slice(-12));
        setLoaded(true);
      })
      .catch(() => {
        if (alive) setLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="candle-strip">
      <div className="candle-strip-row">
        {candles.length === 0 && loaded ? <p className="candle-strip-empty">{t.vcWallEmpty}</p> : null}
        {candles.map((c, i) => (
          <figure className="flame-chip" key={c.id ?? i}>
            <span className="flame" aria-hidden="true">
              <svg viewBox="0 0 16 24" width="14" height="21">
                <path
                  d="M8 1 C11 6 13 9 13 14 A5 5 0 0 1 3 14 C3 9 5 6 8 1 Z"
                  fill="var(--flame, #f2a93b)"
                />
                <path d="M8 8 C9.5 11 10.5 12.4 10.5 15 A2.5 2.5 0 0 1 5.5 15 C5.5 12.4 6.5 11 8 8 Z" fill="#fbe29a" />
              </svg>
            </span>
            <figcaption>
              <strong>{personOf(c)}</strong>
              {litByOf(c) ? <span>{litByOf(c)}</span> : null}
            </figcaption>
          </figure>
        ))}
      </div>
      <p className="candle-strip-meta">
        {candles.length > 0 ? formatCount(t.vcCount, candles.length) : null}
        <a href={moreHref}>{moreLabel}</a>
      </p>
    </div>
  );
}

function formatCount(template: string, count: number): string {
  return template.replace("{count}", String(count));
}
