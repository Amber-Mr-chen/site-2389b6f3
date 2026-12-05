"use client";

import { useRef, useState } from "react";
import { uiStringsFor } from "@/lib/ui-strings";
import { attemptId, track } from "@/lib/events";
import { Flame } from "../FlameCanvas";
import type { Candle } from "./CandleWall";

type S = ReturnType<typeof uiStringsFor>;

type LitResult = Candle & { rank: number; candle_url: string };

export function CandleLighter({
  strings: t,
  onLit,
}: {
  strings: S;
  onLit?: (candle: Candle) => void;
}) {
  const [person, setPerson] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "working" | "lit" | "error">("idle");
  const [error, setError] = useState("");
  const [lit, setLit] = useState<LitResult | null>(null);
  const [copied, setCopied] = useState(false);
  // The tool events the plan requires: one start per attempt (later ones retry),
  // one complete per page load, and one export per copy of the result.
  const startsRef = useRef(0);
  const completedRef = useRef(false);

  const ready = person.trim().length > 0;

  // The worked example: fills both inputs with the sample remembrance.
  function loadSample() {
    setPerson("Eleanor Thompson");
    setMessage("Always in our hearts");
  }

  async function light() {
    if (!ready) {
      setStatus("error");
      setError(t.clErrorName);
      return;
    }
    const attempt = attemptId();
    track("task_start", { tool: "candle-lighter", attempt_id: attempt, retry: startsRef.current++ > 0 });
    setStatus("working");
    setError("");
    try {
      const res = await fetch("/api/candles", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ person: person.trim(), message: message.trim() }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as LitResult;
      setLit(data);
      setStatus("lit");
      onLit?.({ id: data.id, person: data.person, message: data.message, lit_at: data.lit_at });
      track("candle_lit", { attempt_id: attempt });
      track("tool_job", { tool: "candle-lighter", attempt_id: attempt, ok: true });
      if (!completedRef.current) {
        completedRef.current = true;
        track("task_complete", { tool: "candle-lighter", attempt_id: attempt });
      }
    } catch {
      track("task_error", { tool: "candle-lighter", attempt_id: attempt });
      setStatus("error");
      setError(t.clErrorNetwork);
    }
  }

  async function copyLink(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      track("export", { tool: "candle-lighter", format: "link_copy", attempt_id: attemptId() });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* the link stays visible and selectable */
    }
  }

  const state =
    status === "lit" ? "success" : status === "error" ? "error" : status === "working" ? "working" : "idle";

  return (
    <section
      id="candle-lighter"
      className="tool-card candle-lighter"
      data-capability="candle-lighter"
      data-operation="tool-spec"
      data-state={state}
    >
      <h2 className="tool-title">{t.clLegend}</h2>
      <p className="tool-intro">{t.clIntro}</p>

      <div className="example-row">
        <button type="button" className="btn btn-secondary btn-small" data-shipsite-example onClick={loadSample}>
          {t.clExampleLoad}
        </button>
        <span className="example-credit" data-shipsite-example-credit>{t.clExampleCredit}</span>
      </div>

      <div
        className="candle-stage"
        data-lit={status === "lit" ? "lit" : status === "working" ? "working" : "idle"}
        aria-hidden="true"
      >
        <Flame height={150} />
      </div>

      <div className="tool-fields">
        <div className="field field-wide">
          <label htmlFor="cl-person">{t.clPersonLabel}</label>
          <input
            id="cl-person"
            data-tool-input="person"
            placeholder={t.clPersonPh}
            value={person}
            onChange={(e) => setPerson(e.target.value)}
            autoComplete="off"
          />
        </div>
        <div className="field field-wide">
          <label htmlFor="cl-message">{t.clMessageLabel}</label>
          <input
            id="cl-message"
            data-tool-input="message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={t.clMessagePlaceholder}
          />
        </div>
      </div>

      <div className="capability-actions">
        <button
          type="submit"
          data-jtbd-action="light-basic"
          className="btn btn-primary btn-publish"
          aria-busy={status === "working"}
          onClick={light}
        >
          {status === "working" ? t.clSubmitWorking : t.clSubmit}
        </button>
      </div>

      <div className="tool-result" data-tool-output>
        {status === "working" && <p className="progress-label">{t.clSubmitWorking}</p>}
        {status === "lit" && lit && (
          <div className="lit-result">
            <p className="lit-line">
              {lit.message && lit.message.trim() !== ""
                ? t.clLitFor.replace("{person}", lit.person).replace("{message}", lit.message).replace("{n}", String(lit.rank))
                : t.clLitNoMessage.replace("{person}", lit.person).replace("{n}", String(lit.rank))}
            </p>
            <div className="share-row">
              <span className="share-url">{lit.candle_url}</span>
              <button
                type="button"
                className="btn btn-secondary btn-small"
                onClick={() => copyLink(lit.candle_url)}
              >
                {copied ? t.clCopied : t.clCopy}
              </button>
            </div>
            <p className="wall-note">{t.clWallNote}</p>
          </div>
        )}
        {status === "error" && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </section>
  );
}
