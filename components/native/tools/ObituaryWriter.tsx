"use client";

import { useRef, useState } from "react";
import { formatMessage, uiStringsFor } from "@/lib/ui-strings";
import { attemptId, track } from "@/lib/events";
import {
  slugifyName,
  writeObituary,
  type ObitStyle,
} from "@/lib/obituary-templates";

type S = ReturnType<typeof uiStringsFor>;

type Answers = {
  name: string;
  years: string;
  hometown: string;
  family: string;
  work: string;
  memories: string;
};

type CloudBlock = "key" | "quota" | "daily" | null;

// first_paid_use fires once per page load (the paid funnel): the first job
// the paid lane runs after the purchase. The cloud route answers only with a
// pass (402 plan_required without one), so a success there is the paid lane.
let firstPaidUseSent = false;

const DEFAULTS: Answers = {
  name: "Margaret Ellis",
  years: "1941 – 2024",
  hometown: "Leeds",
  family: "Her daughter Anne, and the choir she led for thirty years",
  work: "A schoolteacher for 35 years",
  memories:
    "Sunday roasts, crosswords in pen, and a coat ready by the door for every stray dog in the street",
};

export function ObituaryWriter({ strings: t }: { strings: S }) {
  const [a, setA] = useState<Answers>(DEFAULTS);
  const [style, setStyle] = useState<ObitStyle>("warm");
  const [status, setStatus] = useState<"idle" | "working" | "done" | "editing" | "error">("idle");
  const [error, setError] = useState("");
  const [draft, setDraft] = useState("");
  const [copied, setCopied] = useState(false);
  const [cloudStatus, setCloudStatus] = useState<"idle" | "working">("idle");
  const [cloudError, setCloudError] = useState("");
  const [cloudBlock, setCloudBlock] = useState<CloudBlock>(null);
  const [allowance, setAllowance] = useState("");
  // Tool events: one task_start per attempt (later ones retry), one
  // task_complete per page load, and export on each copy or download.
  const startsRef = useRef(0);
  const completedRef = useRef(false);

  const ready = a.name.trim().length > 0;

  function set<K extends keyof Answers>(key: K, value: string) {
    setA((prev) => ({ ...prev, [key]: value }));
  }

  function loadSample() {
    setA({ ...DEFAULTS });
    setStatus("idle");
    setError("");
  }

  async function write() {
    if (!ready) {
      setStatus("error");
      setError(t.owErrorName);
      return;
    }
    setStatus("working");
    setError("");
    const attempt = attemptId();
    track("task_start", { tool: "obituary-writer", attempt_id: attempt, retry: startsRef.current++ > 0 });
    // A short, honest beat: the draft is composed on the device.
    await new Promise((r) => window.setTimeout(r, 450));
    setDraft(writeObituary(a, style));
    setStatus("done");
    track("obituary_drafted", { attempt_id: attempt, style });
    track("tool_job", { tool: "obituary-writer", attempt_id: attempt, ok: true });
    if (!completedRef.current) {
      completedRef.current = true;
      track("task_complete", { tool: "obituary-writer", attempt_id: attempt });
    }
  }

  async function cloudDraft() {
    setCloudStatus("working");
    setCloudError("");
    setCloudBlock(null);
    setAllowance("");
    const attempt = attemptId();
    try {
      const res = await fetch("/api/ai/obituary", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ answers: a, style }),
      });
      const used = res.headers.get("X-Allowance-Used");
      const limit = res.headers.get("X-Allowance-Limit");
      const resets = res.headers.get("X-Allowance-Resets-At");
      if (res.ok) {
        const data = (await res.json()) as { draft?: string };
        if (used && limit) {
          setAllowance(
            formatMessage(t.owAllowance, {
              used,
              limit,
              date: resets ? resets.slice(0, 10) : "next month",
            }),
          );
        }
        if (data.draft) setDraft(data.draft);
        setCloudStatus("idle");
        track("obituary_cloud", { attempt_id: attempt, ok: true });
        if (!firstPaidUseSent) {
          firstPaidUseSent = true;
          track("first_paid_use", { tool: "obituary-writer", attempt_id: attempt });
        }
        return;
      }
      const body = (await res.json().catch(() => ({}))) as { error?: string; resets_at?: string };
      if (res.status === 401) {
        setCloudError(t.owCloudSoon);
      } else if (res.status === 402) {
        setCloudBlock("quota");
        setCloudError(
          formatMessage(t.owCloudQuota, {
            n: "60",
            date: body.resets_at ? body.resets_at.slice(0, 10) : "next month",
          }),
        );
      } else if (res.status === 429) {
        setCloudBlock("daily");
        setCloudError(t.owCloudDaily);
      } else if (res.status === 503 && body.error === "llm_api_key_missing") {
        setCloudBlock("key");
        setCloudError(t.owCloudBlocked);
      } else {
        setCloudError(t.owCloudError);
      }
    } catch {
      track("task_error", { tool: "obituary-writer", attempt_id: attempt });
      setCloudError(t.owCloudError);
    }
    setCloudStatus("idle");
  }

  function copyDraft() {
    navigator.clipboard
      .writeText(draft)
      .then(() => {
        setCopied(true);
        track("export", { tool: "obituary-writer", format: "txt_copy", attempt_id: attemptId() });
        window.setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => {});
  }

  function downloadTxt() {
    const blob = new Blob([draft], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${slugifyName(a.name)}-obituary.txt`;
    link.click();
    URL.revokeObjectURL(url);
    track("export", { tool: "obituary-writer", format: "txt", attempt_id: attemptId() });
  }

  const state =
    status === "done" || status === "editing"
      ? "success"
      : status === "error"
        ? "error"
        : status === "working"
          ? "working"
          : "idle";

  const words = draft.trim() ? draft.trim().split(/\s+/).length : 0;

  return (
    <section
      id="obituary-writer"
      className="tool-card obituary-writer"
      data-capability="obituary-writer"
      data-operation="tool-spec"
      data-state={state}
    >
      <h2 className="tool-title">{t.owLegend}</h2>
      <p className="tool-intro">{t.owIntro}</p>

      <div className="example-row">
        <button type="button" className="btn btn-secondary btn-small" data-shipsite-example onClick={loadSample}>
          {t.owExampleLoad}
        </button>
        <span className="example-credit" data-shipsite-example-credit>{t.owExampleCredit}</span>
      </div>

      <div className="ow-loop">
        <div className="ow-form">
          <div className="tool-fields">
        <div className="field field-wide">
          <label htmlFor="ow-name">{t.owNameLabel}</label>
          <input
            id="ow-name"
            data-tool-input="name"
            value={a.name}
            onChange={(e) => set("name", e.target.value)}
            autoComplete="off"
          />
        </div>
        <div className="field">
          <label htmlFor="ow-years">{t.owYearsLabel}</label>
          <input
            id="ow-years"
            data-tool-input="years"
            value={a.years}
            onChange={(e) => set("years", e.target.value)}
            autoComplete="off"
          />
        </div>
        <div className="field">
          <label htmlFor="ow-hometown">{t.owHometownLabel}</label>
          <input
            id="ow-hometown"
            data-tool-input="hometown"
            value={a.hometown}
            onChange={(e) => set("hometown", e.target.value)}
            autoComplete="off"
          />
        </div>
        <div className="field field-wide">
          <label htmlFor="ow-family">{t.owFamilyLabel}</label>
          <input
            id="ow-family"
            data-tool-input="family"
            value={a.family}
            onChange={(e) => set("family", e.target.value)}
            autoComplete="off"
          />
        </div>
        <div className="field field-wide">
          <label htmlFor="ow-work">{t.owWorkLabel}</label>
          <input
            id="ow-work"
            data-tool-input="work"
            value={a.work}
            onChange={(e) => set("work", e.target.value)}
            autoComplete="off"
          />
        </div>
        <div className="field field-wide">
          <label htmlFor="ow-memories">{t.owMemoriesLabel}</label>
          <textarea
            id="ow-memories"
            data-tool-input="memories"
            rows={2}
            value={a.memories}
            onChange={(e) => set("memories", e.target.value)}
          />
        </div>
        <details className="more-options">
          <summary>{t.owMoreOptions}</summary>
          <div className="field">
            <label htmlFor="ow-style">{t.owStyleLabel}</label>
            <select
              id="ow-style"
              value={style}
              onChange={(e) => setStyle(e.target.value as ObitStyle)}
            >
              <option value="warm">{t.owStyleWarm}</option>
              <option value="traditional">{t.owStyleTraditional}</option>
              <option value="celebration">{t.owStyleCelebration}</option>
            </select>
          </div>
        </details>
          </div>

          <div className="capability-actions">
        <button
          type="submit"
          data-jtbd-action="write-draft"
          className="btn btn-primary btn-publish"
          onClick={write}
        >
          {status === "working" ? t.owSubmitWorking : t.owSubmit}
        </button>
          </div>
        </div>

        <div className="tool-result" data-tool-output data-tool-blocker={cloudBlock === "key" ? "llm_api_key_missing" : undefined}>
        {status === "idle" && <p className="result-hint">{t.owResultEmpty}</p>}
        {status === "working" && <p className="progress-label">{t.owSubmitWorking}</p>}
        {(status === "done" || status === "editing") && (
          <article className="draft-result">
            <div className="draft-head">
              <h3 className="draft-title">{t.owDraftTitle}</h3>
              <span className="word-count">{formatMessage(t.owWords, { n: words })}</span>
            </div>
            <div className={`draft-text${status === "editing" ? " is-hidden" : ""}`}>
              {draft.split(/\n{2,}/).map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            {status === "editing" && (
              <textarea
                className="draft-editor"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={12}
                aria-label={t.owEdit}
              />
            )}
            <div className="draft-actions">
              <button type="button" className="btn btn-secondary btn-small" onClick={copyDraft}>
                {copied ? t.owCopied : t.owCopy}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-small"
                onClick={() => setStatus(status === "editing" ? "done" : "editing")}
              >
                {status === "editing" ? t.owDoneEditing : t.owEdit}
              </button>
              <button type="button" className="btn btn-secondary btn-small" onClick={downloadTxt}>
                {t.owDownload}
              </button>
            </div>
            <div className="cloud-lane">
              <button
                type="button"
                className="btn btn-outline"
                disabled={cloudStatus === "working"}
                onClick={cloudDraft}
              >
                {cloudStatus === "working" ? t.owCloudWorking : t.owCloud}
              </button>
              <p className="cloud-note">{t.owCloudNote}</p>
              {allowance !== "" && <p className="cloud-allowance">{allowance}</p>}
              {cloudError !== "" && (
                <p className="cloud-message" role="status">
                  {cloudError}
                </p>
              )}
            </div>
          </article>
        )}
        {status === "error" && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        </div>
      </div>
    </section>
  );
}
