"use client";

import { useState } from "react";
import { formatMessage, uiStringsFor } from "@/lib/ui-strings";
import { attemptId, track } from "@/lib/events";

type S = ReturnType<typeof uiStringsFor>;

// The home page's guestbook demonstration: messages land in the family's
// review queue on the example memorial page and are shown only after approval.
const EXAMPLE_SLUG = "margaret-ellis";

export function CondolenceForm({ strings: t }: { strings: S }) {
  const [visitorName, setVisitorName] = useState("");
  const [condolence, setCondolence] = useState("");
  const [status, setStatus] = useState<"idle" | "working" | "done" | "error">("idle");
  const [error, setError] = useState("");
  // The name the visitor's condolence was filed under, shown in the done line
  // after a successful send (the fields themselves reset to empty).
  const [doneName, setDoneName] = useState("");

  const ready = condolence.trim().length > 0 && visitorName.trim().length > 0;

  // The worked example: fills both inputs with the sample condolence.
  function loadSample() {
    setVisitorName("Cousin Ruth");
    setCondolence(
      "You were the heartbeat of every family Christmas. I miss you more than words can say.",
    );
  }

  async function send() {
    if (condolence.trim() === "") {
      setStatus("error");
      setError(t.cfErrorEmpty);
      return;
    }
    if (visitorName.trim() === "") {
      setStatus("error");
      setError(t.cfErrorName);
      return;
    }
    setDoneName(visitorName.trim());
    const attempt = attemptId();
    setStatus("working");
    setError("");
    try {
      const res = await fetch("/api/guestbook", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          memorial_slug: EXAMPLE_SLUG,
          visitor_name: visitorName.trim(),
          condolence: condolence.trim(),
        }),
      });
      if (res.status === 429) {
        setStatus("error");
        setError(t.cfLimit);
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      setStatus("done");
      // Real condolences carry the visitor's own name: the worked example
      // values exist only behind "Load the worked example" and are cleared
      // again after a send.
      setVisitorName("");
      setCondolence("");
      track("condolence_sent", { attempt_id: attempt });
    } catch {
      setStatus("error");
      setError(t.cfErrorNetwork);
    }
  }

  const state =
    status === "done" ? "success" : status === "error" ? "error" : status === "working" ? "working" : "idle";

  return (
    <section
      id="condolence-form"
      className="tool-card condolence-form"
      data-capability="condolence-form"
      data-operation="tool-spec"
      data-state={state}
      aria-label={t.cfLegend}
    >
      <h2 className="tool-title">{t.cfLegend}</h2>
      <p className="tool-intro">{t.cfIntro}</p>

      <div className="example-row">
        <button type="button" className="btn btn-secondary btn-small" data-shipsite-example onClick={loadSample}>
          {t.cfExampleLoad}
        </button>
        <span className="example-credit" data-shipsite-example-credit>{t.cfExampleCredit}</span>
      </div>

      <div className="tool-fields">
        <div className="field">
          <label htmlFor="cf-name">{t.cfNameLabel}</label>
          <input
            id="cf-name"
            data-tool-input="visitor-name"
            value={visitorName}
            onChange={(e) => setVisitorName(e.target.value)}
            autoComplete="off"
          />
        </div>
        <div className="field field-wide">
          <label htmlFor="cf-message">{t.cfMessageLabel}</label>
          <textarea
            id="cf-message"
            data-tool-input="condolence"
            rows={3}
            value={condolence}
            onChange={(e) => setCondolence(e.target.value)}
            placeholder={t.cfMessagePlaceholder}
          />
        </div>
      </div>

      <div className="capability-actions">
        <button
          type="submit"
          data-jtbd-action="post-condolence"
          className={`btn btn-primary btn-publish`}
          onClick={send}
        >
          {status === "working" ? t.cfSubmitWorking : ready ? t.cfSubmit : t.cfSubmitNeedMessage}
        </button>
      </div>

      <div className="tool-result" data-tool-output>
        {status === "idle" && <p className="result-hint">{t.cfEmptyResult}</p>}
        {status === "working" && <p className="progress-label">{t.cfSubmitWorking}</p>}
        {status === "done" && (
          <p className="done-line" role="status">
            {formatMessage(t.cfDone, { name: doneName })}
          </p>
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
