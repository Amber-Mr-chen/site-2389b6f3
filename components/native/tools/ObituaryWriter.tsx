"use client";

// The obituary writer: a free on-device draft from the facts a family gives,
// with a paid cloud rewrite beside it. Labels come from lib/ui-strings via
// props — this file never imports lib/site-config.

import { useEffect, useRef, useState } from "react";

import { OfferCard, PaywallMoments, type PaywallOffer } from "@/components/Paywall";
import { formatMessage } from "@/lib/ui-strings";

type Strings = {
  owHeading: string;
  owNameLabel: string;
  owNamePlaceholder: string;
  owBornLabel: string;
  owBornPlaceholder: string;
  owDiedLabel: string;
  owDiedPlaceholder: string;
  owLivedLabel: string;
  owLivedPlaceholder: string;
  owWorkLabel: string;
  owWorkPlaceholder: string;
  owFamilyLabel: string;
  owFamilyPlaceholder: string;
  owQualitiesLabel: string;
  owQualitiesPlaceholder: string;
  owStyleLabel: string;
  owStyleWarm: string;
  owStyleFormal: string;
  owStyleBrief: string;
  owDividerHint: string;
  owPrivacyHint: string;
  owWriteReady: string;
  owWriteWaiting: string;
  owWriting: string;
  owErrorEmpty: string;
  owResultLabel: string;
  owCopy: string;
  owCopied: string;
  owDownload: string;
  owEditHint: string;
  owCloudButton: string;
  owCloudBusy: string;
  owCloudHint: string;
  owCloudAuth: string;
  owCloudAuthAction: string;
  owCloudPlan: string;
  owCloudPlanAction: string;
  owCloudQuota: string;
  owCloudKey: string;
  owCloudFailed: string;
  owCloudDone: string;
  mbOfferTitle: string;
  mbOfferB1: string;
  mbOfferB2: string;
};

type Style = "warm" | "formal" | "brief";

const CLOUD_STATES = { idle: "idle", busy: "busy", auth: "auth", plan: "plan", quota: "quota", key: "key", failed: "failed", done: "done" } as const;

export default function ObituaryWriter({ t, offer, id }: { t: Strings; offer: PaywallOffer; id: string }) {
  const [answers, setAnswers] = useState({ name: "", born: "", died: "", lived: "", work: "", family: "", qualities: "" });
  const [style, setStyle] = useState<Style>("warm");
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [cloud, setCloud] = useState<(typeof CLOUD_STATES)[keyof typeof CLOUD_STATES]>("idle");
  const [cloudDraft, setCloudDraft] = useState("");
  // The Google sign-in the cloud rewrite can ask for returns to this page, not to the home page:
  // the Worker reads the `return` query param (never `returnTo`).
  const [here, setHere] = useState("/");
  useEffect(() => { setHere(`${window.location.pathname}${window.location.search}`); }, []);

  const nameRef = useRef<HTMLInputElement | null>(null);
  const ready = answers.name.trim().length > 0;

  const set = (key: keyof typeof answers) => (event: { target: { value: string } }) =>
    setAnswers((prev) => ({ ...prev, [key]: event.target.value }));

  const sentence = (parts: string[]) => parts.filter(Boolean).join(" ");

  const writeDraft = () => {
    const name = answers.name.trim();
    if (!name) {
      setError(t.owErrorEmpty);
      nameRef.current?.focus();
      return;
    }
    setError(null);
    const first = name.split(/\s+/)[0];
    const years = [answers.born.trim(), answers.died.trim()].filter(Boolean).join(" – ");
    const opener =
      style === "formal"
        ? sentence([`${name},`, answers.born.trim() ? `born ${answers.born.trim()},` : "", answers.died.trim() ? `passed away on ${answers.died.trim()}.` : "passed away."])
        : style === "brief"
          ? sentence([`${name},`, years ? years : "", "— remembered with love."])
          : sentence([`It is with heavy hearts that we say goodbye to ${name},`, answers.born.trim() ? `born ${answers.born.trim()},` : "", answers.died.trim() ? `who passed away on ${answers.died.trim()}.` : ""]);
    const middle = sentence([
      answers.lived.trim() ? `${first} lived in ${answers.lived.trim()},` : "",
      answers.work.trim() ? `and spent the working years as ${answers.work.trim()}.` : answers.lived.trim() ? "where the life was lived among friends and neighbours." : "",
    ]);
    const close = sentence([
      answers.qualities.trim() ? `${first} will be remembered for ${answers.qualities.trim()}.` : "",
      answers.family.trim() ? `${first} is survived by ${answers.family.trim()}.` : "",
    ]);
    const closing = style === "formal" ? "A service will be held privately with the family." : "A gathering to share memories will be announced by the family.";
    const body = [opener, middle, close, style === "brief" ? "" : closing].filter(Boolean).join("\n\n");
    setDraft(body);
  };

  const rewriteWithCloud = async () => {
    setBusy(true);
    setCloud(CLOUD_STATES.busy);
    try {
      const res = await fetch("/api/ai/obituary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          style: `${style} and dignified`,
          answers: {
            name: answers.name.trim(),
            years: [answers.born.trim(), answers.died.trim()].filter(Boolean).join(" – "),
            hometown: answers.lived.trim(),
            family: answers.family.trim(),
            work: answers.work.trim(),
            memories: answers.qualities.trim(),
          },
        }),
      });
      const data = (await res.json().catch(() => null)) as { draft?: string; error?: string; detail?: string } | null;
      if (res.ok && data?.draft) {
        setCloudDraft(data.draft);
        setCloud(CLOUD_STATES.done);
      } else if (res.status === 401) {
        setCloud(CLOUD_STATES.auth);
      } else if (res.status === 402) {
        setCloud(CLOUD_STATES.plan);
      } else if (res.status === 403) {
        setCloud(CLOUD_STATES.quota);
      } else if (res.status === 503) {
        setCloud(CLOUD_STATES.key);
      } else {
        setCloud(CLOUD_STATES.failed);
      }
    } catch {
      setCloud(CLOUD_STATES.failed);
    } finally {
      setBusy(false);
    }
  };

  const copyDraft = async () => {
    const text = cloudDraft || draft;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* the textarea is selectable either way */
    }
    setCopied(true);
  };

  const downloadDraft = () => {
    const blob = new Blob([cloudDraft || draft], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${(answers.name.trim() || "obituary").toLowerCase().replace(/\s+/g, "-")}-obituary.txt`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const notReadyLabel = `${t.owWriteWaiting} · ${t.owErrorEmpty}`;

  const fields: { key: keyof typeof answers; spec: string; label: string; placeholder: string; textarea?: boolean }[] = [
    { key: "name", spec: "name", label: t.owNameLabel, placeholder: t.owNamePlaceholder },
    { key: "lived", spec: "lived-in", label: t.owLivedLabel, placeholder: t.owLivedPlaceholder },
    { key: "work", spec: "work", label: t.owWorkLabel, placeholder: t.owWorkPlaceholder },
    { key: "family", spec: "family", label: t.owFamilyLabel, placeholder: t.owFamilyPlaceholder },
    { key: "qualities", spec: "qualities", label: t.owQualitiesLabel, placeholder: t.owQualitiesPlaceholder, textarea: true },
  ];

  return (
    <PaywallMoments>
      <section className="tool-card" id={id} data-tool="obituary-writer" data-capability="obituary-writer" data-operation="tool-spec" data-state={busy ? "working" : error ? "error" : draft ? "success" : "idle"} aria-label={t.owHeading}>
        <h2>{t.owHeading}</h2>
        <div className="tool-frame">
          <div className="tool-frame two">
            <div className="field">
              <label className="field-label" htmlFor={`${id}-born`}>{t.owBornLabel}</label>
              <input id={`${id}-born`} type="text" data-tool-input="born" value={answers.born} placeholder={t.owBornPlaceholder} onChange={set("born")} />
            </div>
            <div className="field">
              <label className="field-label" htmlFor={`${id}-died`}>{t.owDiedLabel}</label>
              <input id={`${id}-died`} type="text" data-tool-input="died" value={answers.died} placeholder={t.owDiedPlaceholder} onChange={set("died")} />
            </div>
          </div>
          {fields.map((f) => (
            <div className="field" key={f.key}>
              <label className="field-label" htmlFor={`${id}-${f.key}`}>{f.label}</label>
              {f.textarea ? (
                <textarea id={`${id}-${f.key}`} data-tool-input={f.spec} value={answers[f.key]} placeholder={f.placeholder} rows={2} onChange={set(f.key)} />
              ) : (
                <input id={`${id}-${f.key}`} type="text" data-tool-input={f.spec} value={answers[f.key]} placeholder={f.placeholder} autoComplete="off" onChange={set(f.key)} />
              )}
            </div>
          ))}
          <div className="field">
            <label className="field-label" htmlFor={`${id}-style`}>{t.owStyleLabel}</label>
            <select id={`${id}-style`} value={style} onChange={(event) => setStyle(event.target.value as Style)}>
              <option value="warm">{t.owStyleWarm}</option>
              <option value="formal">{t.owStyleFormal}</option>
              <option value="brief">{t.owStyleBrief}</option>
            </select>
          </div>
          <p className="hint">{t.owDividerHint}</p>
        </div>

        {error ? <p className="field-error" role="alert">{error}</p> : null}

        <p style={{ marginTop: "1.25rem" }}>
          <button
            type="button"
            className="btn btn-primary"
            data-tool-primary
            data-jtbd-action="run"
            aria-disabled={!ready || busy ? "true" : undefined}
            aria-busy={busy ? "true" : undefined}
            onClick={writeDraft}
          >
            {busy ? t.owWriting : ready ? t.owWriteReady : notReadyLabel}
          </button>
        </p>

        {draft ? (
          <div className="result-card" data-tool-output="result" role="region" aria-label={t.owResultLabel}>
            <p className="field-label" style={{ display: "block", marginBottom: "0.4rem" }}>{t.owResultLabel}</p>
            <textarea
              className="draft-editor"
              value={draft}
              rows={10}
              onChange={(event) => { setDraft(event.target.value); setCloudDraft(""); if (cloud === "done") setCloud("idle"); }}
              aria-label={t.owResultLabel}
            />
            <p className="hint">{t.owEditHint}</p>
            <p className="share-row">
              <button type="button" className="btn btn-secondary" onClick={copyDraft}>
                {copied ? t.owCopied : t.owCopy}
              </button>
              <button type="button" className="btn btn-secondary" onClick={downloadDraft}>
                {t.owDownload}
              </button>
            </p>
            <p className="hint" style={{ marginTop: "1rem" }}>{t.owCloudHint}</p>
            <button type="button" className="btn btn-secondary" aria-busy={cloud === CLOUD_STATES.busy ? "true" : undefined} onClick={rewriteWithCloud}>
              {cloud === CLOUD_STATES.busy ? t.owCloudBusy : t.owCloudButton}
            </button>
            {cloud === CLOUD_STATES.done && cloudDraft ? (
              <div className="cloud-draft" role="region" aria-label={t.owCloudDone}>
                <p className="field-label" style={{ display: "block", margin: "0.9rem 0 0.4rem" }}>{t.owCloudDone}</p>
                <p className="cloud-text">{cloudDraft}</p>
              </div>
            ) : null}
            {cloud === CLOUD_STATES.auth ? (
              <p className="hint" style={{ marginTop: "0.6rem" }}>
                {t.owCloudAuth} <a href={`/api/auth/google/start?return=${encodeURIComponent(here)}`}>{t.owCloudAuthAction}</a>
              </p>
            ) : null}
            {cloud === CLOUD_STATES.plan ? (
              <p className="hint" style={{ marginTop: "0.6rem" }}>
                {t.owCloudPlan} <a href="/pricing/">{t.owCloudPlanAction}</a>
              </p>
            ) : null}
            {cloud === CLOUD_STATES.quota ? <p className="hint" style={{ marginTop: "0.6rem" }}>{t.owCloudQuota.replace("{limit}", "60").replace("{resets}", "in 31 days")}</p> : null}
            {cloud === CLOUD_STATES.key || cloud === CLOUD_STATES.failed ? <p className="hint" style={{ marginTop: "0.6rem" }}>{cloud === CLOUD_STATES.key ? t.owCloudKey : t.owCloudFailed}</p> : null}
            <OfferCard moment="result" offer={offer} title={t.mbOfferTitle} bullets={[t.mbOfferB1, t.mbOfferB2]} workaround={formatMessage(t.owCloudQuota, { limit: 60, resets: "in 31 days" })} />
          </div>
        ) : null}
        <p className="hint" style={{ marginTop: "0.9rem" }}>{t.owPrivacyHint}</p>
      </section>
    </PaywallMoments>
  );
}
