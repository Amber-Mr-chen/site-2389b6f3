"use client";

// Light a virtual candle: the ritual tool. One required field (your name),
// an optional note, a flame that burns (CSS animation, the owner asked for a
// living flame), a blow-out/relight toggle, and the community wall.

import { useEffect, useRef, useState } from "react";

import type { UiStrings } from "@/lib/ui-strings";

type Candle = { id: string; person: string; message: string | null; lit_at: string };

export default function CandleLighter({ t, id }: { t: UiStrings; id: string }) {
  const [yourName, setYourName] = useState("");
  const [forName, setForName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [lit, setLit] = useState<{ person: string; forName: string; at: string } | null>(null);
  const [blown, setBlown] = useState(false);
  const [wall, setWall] = useState<Candle[]>([]);
  const [count, setCount] = useState<number | null>(null);

  const submitting = useRef(false);
  const candleKeys = useRef(new Map<string, string>());

  const nameRef = useRef<HTMLInputElement | null>(null);
  const flameRef = useRef<HTMLDivElement | null>(null);

  const loadWall = async () => {
    try {
      const res = await fetch("/api/candles?limit=12", { headers: { Accept: "application/json" } });
      if (!res.ok) return;
      const data = (await res.json()) as { count?: number; candles?: Candle[] };
      setWall(data.candles ?? []);
      setCount(typeof data.count === "number" ? data.count : null);
    } catch {
      /* the wall is decorative in its worst moment; the ritual still works */
    }
  };

  useEffect(() => {
    void loadWall();
  }, []);

  const light = async () => {
    if (submitting.current) return;
    if (!yourName.trim()) {
      setError(t.vcNameRequired);
      nameRef.current?.focus();
      return;
    }
    submitting.current = true;
    const signature = JSON.stringify([yourName.trim(), forName.trim(), message.trim()]);
    let key = candleKeys.current.get(signature);
    try { key = key || sessionStorage.getItem(`candle:${signature}`) || undefined; } catch {}
    key = key || crypto.randomUUID();
    candleKeys.current.set(signature, key);
    try { sessionStorage.setItem(`candle:${signature}`, key); } catch {}
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/candles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          request_id: key,
          person: yourName.trim(),
          message: forName.trim() ? `For ${forName.trim()}${message.trim() ? ` — ${message.trim()}` : ""}` : message.trim(),
          memorial_slug: "community",
        }),
      });
      if (!res.ok) throw new Error("light_failed");
      setLit({ person: yourName.trim(), forName: forName.trim(), at: new Date().toLocaleTimeString() });
      setBlown(false);
      void loadWall();
    } catch {
      setError(t.toolError);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  const toggleFlame = () => setBlown((value) => !value);

  return (
    <section className="tool-card" id={id} data-tool="candle-lighter" data-capability="candle-lighter" data-operation="tool-spec" data-state={busy ? "working" : error ? "error" : lit ? "success" : "idle"} aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`}>{t.vcHeading}</h2>
      <div className="candle-stage">
        <div ref={flameRef} className={`candle${blown ? " blown" : ""}`} aria-hidden="true">
          <div className="glow" />
          <div className="flame" />
          <div className="wick" />
          <div className="wax" />
        </div>
      </div>
      {lit ? (
        <p data-tool-output="candle" style={{ textAlign: "center", fontWeight: 600 }}>
          {t.vcLit} — {lit.person}
          {lit.forName ? `, ${lit.forName}` : ""} {t.vcAdded}
        </p>
      ) : null}
      <div className="tool-frame">
        <div className="field">
          <label className="field-label" htmlFor={`${id}-yname`}>{t.vcYourNameLabel}</label>
          <input
            ref={nameRef}
            id={`${id}-yname`}
            type="text"
            data-tool-input="your-name"
            value={yourName}
            placeholder={t.vcYourNamePlaceholder}
            autoComplete="off"
            aria-required="true"
            onChange={(event) => setYourName(event.target.value)}
          />
        </div>
        <div className="field">
          <label className="field-label" htmlFor={`${id}-fname`}>{t.vcNameLabel}</label>
          <input
            id={`${id}-fname`}
            type="text"
            value={forName}
            placeholder={t.vcNamePlaceholder}
            onChange={(event) => setForName(event.target.value)}
          />
        </div>
        <div className="field">
          <label className="field-label" htmlFor={`${id}-msg`}>{t.vcMessageLabel}</label>
          <input
            id={`${id}-msg`}
            type="text"
            value={message}
            placeholder={t.vcMessagePlaceholder}
            onChange={(event) => setMessage(event.target.value)}
          />
        </div>
      </div>
      {error ? (
        <p className="field-error" role="alert">
          {error}
        </p>
      ) : null}
      <p style={{ marginTop: "1.1rem", display: "flex", gap: "0.7rem", flexWrap: "wrap" }}>
        <button
          type="button"
          className="btn btn-primary"
          data-tool-primary
          data-jtbd-action="run"
          aria-busy={busy ? "true" : undefined}
          onClick={light}
        >
          {t.vcLight}
        </button>
        {lit ? (
          <button
            type="button"
            className="btn btn-secondary"
            aria-pressed={!blown}
            onClick={toggleFlame}
          >
            {blown ? t.vcLight : t.vcBlowOut}
          </button>
        ) : null}
      </p>
      <p className="hint tool-note">{t.vcCaption}</p>

      <div aria-live="polite">
        <h3>{t.vcWallHeading}</h3>
        {count !== null ? <p className="hint">{t.vcCount.replace("{n}", String(count))}</p> : null}
        {wall.length === 0 ? (
          <p className="hint">{t.vcWallEmpty}</p>
        ) : (
          <div className="wall-grid" data-tool-output="wall">
            {wall.map((candle) => (
              <div key={candle.id} className="wall-card">
                <div className="mini-flame" aria-hidden="true" />
                <p className="who">{candle.person}</p>
                {candle.message ? <p>{candle.message}</p> : null}
                <p className="when">
                  {new Date(candle.lit_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
