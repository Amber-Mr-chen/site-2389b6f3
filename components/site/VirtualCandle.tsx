"use client";

// The virtual candle. The flame is drawn on a canvas — an animated flame, or a
// still one when the visitor prefers reduced motion. Lighting a candle records
// it with the Worker; the visitor's own candle joins the wall at once, so the
// wall is honest even while the network answers.
// DOM contract (tool-specs.json, virtual-candle):
//   root[data-capability="candle-lighter"][data-operation="tool-spec"]
//   root[data-state="idle"|"error"|"success"]
//   inputs[data-tool-input="for-whom"|"your-name"], .capability-actions
//   button.primary, wall [data-candle-wall] with [data-candle] children.

import { useEffect, useRef, useState } from "react";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";

type WallCandle = {
  person: string;
  sender?: string;
  message?: string;
  lit_at?: string;
};

type Flame = { lit: boolean; hours: number };

export default function VirtualCandle({ strings: t }: { strings: UiStrings }) {
  const [person, setPerson] = useState("");
  const [sender, setSender] = useState("");
  const [message, setMessage] = useState("");
  const [hours, setHours] = useState(2);
  const [error, setError] = useState("");
  const [flame, setFlame] = useState<Flame>({ lit: false, hours: 2 });
  const [wall, setWall] = useState<WallCandle[]>([]);
  const [pending, setPending] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<number>(0);

  const ready = person.trim().length > 0 || sender.trim().length > 0;

  useEffect(() => {
    let alive = true;
    fetch("/api/candles")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: unknown) => {
        if (!alive || !data) return;
        const list = Array.isArray(data) ? data : ((data as { candles?: unknown[] }).candles ?? []);
        setWall(
          list
            .filter((c): c is Record<string, unknown> => !!c && typeof c === "object")
            .map((c) => ({
              person: typeof c.person === "string" ? c.person : typeof c.name === "string" ? c.name : "",
              sender: typeof c.sender === "string" ? c.sender : typeof c.from === "string" ? c.from : undefined,
              message: typeof c.message === "string" ? c.message : undefined,
              lit_at: typeof c.lit_at === "string" ? c.lit_at : undefined,
            }))
            .filter((c) => c.person),
        );
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  // The flame: a canvas drawn every frame while lit, still once when the
  // visitor prefers reduced motion.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !flame.lit) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let stop = false;
    const draw = (time: number) => {
      if (stop) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      // wax and wick
      ctx.fillStyle = "#f3e6cf";
      ctx.fillRect(w / 2 - 14, h * 0.55, 28, h * 0.45);
      ctx.strokeStyle = "#4a3a26";
      ctx.beginPath();
      ctx.moveTo(w / 2, h * 0.55);
      ctx.lineTo(w / 2, h * 0.45);
      ctx.stroke();
      // glow
      const sway = reduced ? 0 : Math.sin(time / 320) * 3;
      const flick = reduced ? 1 : 0.9 + Math.sin(time / 190) * 0.1;
      const grad = ctx.createRadialGradient(w / 2, h * 0.34, 4, w / 2, h * 0.34, 70 * flick);
      grad.addColorStop(0, "rgba(255, 214, 132, 0.85)");
      grad.addColorStop(1, "rgba(255, 214, 132, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      // flame body
      const flameGrad = ctx.createRadialGradient(w / 2 + sway, h * 0.4, 2, w / 2 + sway, h * 0.4, 26 * flick);
      flameGrad.addColorStop(0, "#fff6df");
      flameGrad.addColorStop(0.5, "#ffc95e");
      flameGrad.addColorStop(1, "rgba(255, 150, 40, 0)");
      ctx.fillStyle = flameGrad;
      ctx.beginPath();
      ctx.ellipse(w / 2 + sway, h * 0.4, 13 * flick, 26 * flick, 0, 0, Math.PI * 2);
      ctx.fill();
      if (!reduced) frameRef.current = requestAnimationFrame(draw);
    };
    frameRef.current = requestAnimationFrame(draw);
    return () => {
      stop = true;
      cancelAnimationFrame(frameRef.current);
    };
  }, [flame.lit]);

  function light() {
    if (!ready) {
      setError(t.vcNameRequired);
      return;
    }
    setError("");
    const who = person.trim() || sender.trim();
    setFlame({ lit: true, hours });
    const candle: WallCandle = { person: who, sender: person.trim() && sender.trim() ? sender.trim() : undefined, message: message.trim() || undefined, lit_at: new Date().toISOString() };
    setWall((prev) => [candle, ...prev]);
    setPending(true);
    fetch("/api/candles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ person: candle.person, sender: candle.sender, message: candle.message, hours }),
    })
      .then(() => setPending(false))
      .catch(() => setPending(false));
  }

  function blowOut() {
    setFlame({ lit: false, hours });
  }

  const state = error ? "error" : flame.lit ? "success" : "idle";

  return (
    <div className="tool-card candle-tool" data-capability="candle-lighter" data-operation="tool-spec" data-state={state}>
      <div className="candle-stage">
        {flame.lit ? (
          <canvas
            ref={canvasRef}
            width={160}
            height={220}
            className="candle-canvas"
            role="img"
            aria-label={formatMessage(t.vcHoursValue, { hours })}
          />
        ) : (
          <div className="candle-canvas candle-unlit" aria-hidden="true" />
        )}
        {flame.lit ? <p className="candle-status">{t.vcLit}</p> : null}
      </div>
      <div className="tool-fields">
        <label className="field">
          <span className="field-label">{t.vcNameLabel}</span>
          <input
            type="text"
            data-tool-input="for-whom"
            value={person}
            placeholder={t.vcNamePlaceholder}
            onChange={(e) => {
              setPerson(e.target.value);
              if (error) setError("");
            }}
          />
        </label>
        <label className="field">
          <span className="field-label">{t.vcYourNameLabel}</span>
          <input type="text" data-tool-input="your-name" value={sender} placeholder={t.vcYourNamePlaceholder} onChange={(e) => setSender(e.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">{t.vcMessageLabel}</span>
          <textarea rows={2} data-tool-input="candle-message" value={message} placeholder={t.vcMessagePlaceholder} onChange={(e) => setMessage(e.target.value)} />
        </label>
        <label className="field candle-hours">
          <span className="field-label">{t.vcHoursLabel}</span>
          <span className="slider-row">
            <input
              type="range"
              min={0.5}
              className="slider"
              max={4}
              step={0.5}
              value={hours}
              aria-valuetext={formatMessage(t.vcHoursValue, { hours })}
              onChange={(e) => setHours(Number(e.target.value))}
            />
            <output>{formatMessage(t.vcHoursValue, { hours })}</output>
          </span>
        </label>
        {error ? (
          <p className="tool-error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="capability-actions">
          {!flame.lit ? (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                data-shipsite-example
                onClick={() => {
                  setPerson("Margaret Cole");
                  setSender("David");
                  setMessage("A light for you, Aunt Margaret. We miss you every day.");
                  setError("");
                }}
              >
                {t.exampleLoad}
              </button>
              <p className="example-credit" data-shipsite-example-credit>
                {t.exampleCredit}
              </p>
            </>
          ) : null}
          {flame.lit ? (
            <button type="button" className="btn btn-secondary btn-block" onClick={blowOut}>
              {t.vcBlowOut}
            </button>
          ) : (
            <button
              type="button"
              className={"btn btn-primary primary btn-block" + (ready ? "" : " btn-notready")}
              aria-disabled={ready ? undefined : "true"}
              onClick={light}
            >
              {ready ? t.vcLight : t.vcNameRequired}
            </button>
          )}
        </div>
        {flame.lit ? <p className="field-hint">{pending ? t.vcPending : t.vcAdded}</p> : null}
      </div>

      <section className="candle-wall" data-candle-wall data-tool-output={wall.length ? "candle-wall" : undefined}>
        <h3>{t.vcWallHeading}</h3>
        {wall.length ? (
          <>
            <p className="field-hint">{formatMessage(t.vcCount, { count: wall.length })}</p>
            <ul className="candle-wall-list">
              {wall.slice(0, 24).map((candle, i) => (
                <li key={`${candle.person}-${i}`} data-candle>
                  <span className="candle-wall-flame" aria-hidden="true" />
                  <span className="candle-wall-name">{candle.person}</span>
                  <span className="candle-wall-by">{candle.sender ? `Lit by ${candle.sender}` : ""}</span>
                  {candle.message ? <span className="candle-wall-msg">{candle.message}</span> : null}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="field-hint">{t.vcWallEmpty}</p>
        )}
      </section>
    </div>
  );
}
