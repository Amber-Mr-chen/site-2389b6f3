"use client";

// The obituary writer. The free draft is written on the visitor's own device
// from the details they give — nothing is uploaded, nothing is sent anywhere.
// DOM contract (tool-specs.json, obituary-writer):
//   root[data-capability="obituary-writer"][data-operation="tool-spec"]
//   root[data-state="idle"|"error"|"success"]
//   inputs[data-tool-input="name"|"born"|"died"|"lived-in"|"work"|"family"|"qualities"],
//   .capability-actions button.primary, result [data-tool-output].

import { useRef, useState } from "react";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";

type Tone = "warm" | "formal" | "brief";

function sentenceCase(value: string): string {
  const v = value.trim();
  return v ? v.charAt(0).toUpperCase() + v.slice(1) : v;
}

export default function ObituaryWriter({ strings: t }: { strings: UiStrings }) {
  const [name, setName] = useState("");
  const [born, setBorn] = useState("");
  const [died, setDied] = useState("");
  const [livedIn, setLivedIn] = useState("");
  const [work, setWork] = useState("");
  const [family, setFamily] = useState("");
  const [qualities, setQualities] = useState("");
  const [tone, setTone] = useState<Tone>("warm");
  const [error, setError] = useState("");
  const [result, setResult] = useState("");
  const [copied, setCopied] = useState(false);
  const [cloudState, setCloudState] = useState<"idle" | "busy" | "auth" | "plan" | "quota" | "key" | "failed" | "done">("idle");
  const [cloudQuota, setCloudQuota] = useState<{ limit: string; resets: string } | null>(null);
  const resultRef = useRef<HTMLTextAreaElement>(null);

  const ready = name.trim().length > 0;

  function paragraph(values: string[]): string {
    return values.filter(Boolean).join(" ");
  }

  function draft(): string[] {
    const n = name.trim();
    const intro = `${n}${livedIn.trim() ? `, of ${livedIn.trim()},` : ","}`;
    const p1 = born.trim()
      ? `${intro} was born in ${born.trim()} and passed away${died.trim() ? ` on ${died.trim()}` : ""}.`
      : `${intro} passed away${died.trim() ? ` on ${died.trim()}` : ""}.`;

    const p2 = paragraph([
      work.trim() ? `Their life's work was ${work.trim().replace(/\.$/, "")}.` : "",
      qualities.trim()
        ? `The people around them will remember ${n} for ${qualities.trim().replace(/\.$/, "")}.`
        : "",
    ]);

    const p3 = paragraph([
      family.trim() ? sentenceCase(family.trim().replace(/\.$/, "")) + "." : "",
      `They are deeply missed by everyone whose days were brighter for knowing them.`,
    ]);

    const p4 =
      tone === "brief"
        ? `A gathering to share memories will be announced by the family.`
        : `Friends are invited to share a memory, and to light a candle in ${n.split(/\s+/)[0]}'s name, on the family's memorial page.`;
    return [p1, p2, p3, p4];
  }

  function write() {
    if (!ready) {
      setError(t.owErrorEmpty);
      return;
    }
    setError("");
    setResult(draft().join("\n\n"));
    setTimeout(() => resultRef.current?.focus(), 0);
  }

  function copy() {
    navigator.clipboard?.writeText(result).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function download() {
    const a = document.createElement("a");
    a.download = "obituary-draft.txt";
    a.href = URL.createObjectURL(new Blob([result], { type: "text/plain" }));
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const state = error ? "error" : result ? "success" : "idle";

  const fields: Array<{
    id: string;
    label: string;
    placeholder: string;
    value: string;
    set: (v: string) => void;
  }> = [
    { id: "name", label: t.owNameLabel, placeholder: t.owNamePlaceholder, value: name, set: setName },
    { id: "born", label: t.owBornLabel, placeholder: t.owBornPlaceholder, value: born, set: setBorn },
    { id: "died", label: t.owDiedLabel, placeholder: t.owDiedPlaceholder, value: died, set: setDied },
    { id: "lived-in", label: t.owLivedLabel, placeholder: t.owLivedPlaceholder, value: livedIn, set: setLivedIn },
    { id: "work", label: t.owWorkLabel, placeholder: t.owWorkPlaceholder, value: work, set: setWork },
    { id: "family", label: t.owFamilyLabel, placeholder: t.owFamilyPlaceholder, value: family, set: setFamily },
    { id: "qualities", label: t.owQualitiesLabel, placeholder: t.owQualitiesPlaceholder, value: qualities, set: setQualities },
  ];

  async function writeCloud() {
    setCloudState("busy");
    try {
      const res = await fetch("/api/ai/obituary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers: {
            name: name.trim(),
            years: [born.trim(), died.trim()].filter(Boolean).join(" – "),
            hometown: livedIn.trim(),
            family: family.trim(),
            work: work.trim(),
            memories: [work.trim(), qualities.trim()].filter(Boolean).join("; "),
          },
          style: tone,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { draft?: string; drafts_limit?: number };
        if (data.draft) {
          setResult(data.draft);
          setCloudQuota({
            limit: typeof data.drafts_limit === "number" ? String(data.drafts_limit) : "",
            resets: "",
          });
          setCloudState("done");
          setError("");
          resultRef.current?.focus();
        } else {
          setCloudState("failed");
        }
        return;
      }
      if (res.status === 401) setCloudState("auth");
      else if (res.status === 402) setCloudState("plan");
      else if (res.status === 403) {
        try {
          const data = (await res.json()) as { resets_at?: string };
          const resets = data.resets_at ? new Date(data.resets_at).toLocaleDateString() : "";
          setCloudQuota({ limit: "", resets });
        } catch {
          setCloudQuota({ limit: "", resets: "" });
        }
        setCloudState("quota");
      } else if (res.status === 503) setCloudState("key");
      else setCloudState("failed");
    } catch {
      setCloudState("failed");
    }
  }

  return (
    <div className="tool-card" data-capability="obituary-writer" data-operation="tool-spec" data-state={state}>
      <div className="tool-fields">
        {fields.map((f, i) => (
          <label className="field" key={f.id}>
            <span className="field-label">{f.label}</span>
            <input
              type="text"
              data-tool-input={f.id}
              value={f.value}
              placeholder={f.placeholder}
              onChange={(e) => {
                f.set(e.target.value);
                if (error && f.id === "name") setError("");
              }}
            />
            {i === 2 ? <p className="field-hint">{t.owDividerHint}</p> : null}
          </label>
        ))}
        <fieldset className="choice-group">
          <legend className="field-label">{t.owStyleLabel}</legend>
          <div className="choice-row" role="radiogroup" aria-label={t.owStyleLabel}>
            {(
              [
                ["warm", t.owStyleWarm],
                ["formal", t.owStyleFormal],
                ["brief", t.owStyleBrief],
              ] as const
            ).map(([value, label]) => (
              <label key={value} className={"chip" + (tone === value ? " chip-on" : "")}>
                <input type="radio" name="ow-tone" value={value} checked={tone === value} onChange={() => setTone(value)} />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        {error ? (
          <p className="tool-error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="capability-actions">
          <button
            type="button"
            className="btn btn-secondary"
            data-shipsite-example
            onClick={() => {
              setName("Margaret Ellis Cole");
              setBorn("1938");
              setDied("December 2025");
              setLivedIn("Cedar Rapids, Iowa");
              setWork("thirty-two years teaching third grade at Grant Elementary");
              setFamily("She is survived by her husband James, her two daughters, and five grandchildren");
              setQualities("her patience, her garden, and the letters she wrote to every student");
              setError("");
            }}
          >
            {t.exampleLoad}
          </button>
          <p className="example-credit" data-shipsite-example-credit>{t.exampleCredit}</p>
          <button
            type="button"
            className="btn btn-primary primary btn-block"
            onClick={write}
          >
            {t.owWriteReady}
          </button>
        </div>
        <p className="field-hint">{t.owPrivacyHint}</p>
      </div>

      {result ? (
        <div className="tool-result" data-tool-output="obituary-draft">
          <h3>{t.owResultLabel}</h3>
          <textarea
            ref={resultRef}
            className="draft-editor"
            rows={12}
            value={result}
            aria-label={t.owResultLabel}
            onChange={(e) => setResult(e.target.value)}
          />
          <p className="field-hint">{t.owEditHint}</p>
          <div className="result-actions">
            <button type="button" className="btn btn-secondary" onClick={copy}>
              {copied ? t.owCopied : t.owCopy}
            </button>
            <button type="button" className="btn btn-secondary" onClick={download}>
              {t.owDownload}
            </button>
            <button
              type="button"
              className="btn btn-secondary cloud-draft-btn"
              onClick={writeCloud}
              disabled={cloudState === "busy"}
            >
              {cloudState === "busy" ? t.owCloudBusy : t.owCloudButton}
            </button>
          </div>
          {cloudState === "done" ? (
            <p className="cloud-note cloud-ok">{t.owCloudDone}</p>
          ) : null}
          {cloudState === "auth" ? (
            <p className="cloud-note" role="alert">
              {t.owCloudAuth}{" "}
              <a className="quiet-link" href="/api/auth/google/start?returnTo=%2Fonline-obituary-writer%2F">
                {t.owCloudAuthAction}
              </a>
            </p>
          ) : null}
          {cloudState === "plan" ? (
            <p className="cloud-note" role="alert">
              {t.owCloudPlan}{" "}
              <a className="quiet-link" href="/pricing/">
                {t.owCloudPlanAction}
              </a>
            </p>
          ) : null}
          {cloudState === "quota" ? (
            <p className="cloud-note" role="alert">
              {formatMessage(t.owCloudQuota, {
                limit: cloudQuota?.limit || "",
                resets: cloudQuota?.resets || "",
              })}
            </p>
          ) : null}
          {cloudState === "key" ? (
            <p className="cloud-note" role="alert">
              {t.owCloudKey}
            </p>
          ) : null}
          {cloudState === "failed" ? (
            <p className="cloud-note" role="alert">
              {t.owCloudFailed}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
