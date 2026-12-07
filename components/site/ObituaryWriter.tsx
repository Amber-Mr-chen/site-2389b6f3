"use client";

// The obituary writer. The free draft is written on the visitor's own device
// from the details they give — nothing is uploaded, nothing is sent anywhere.
// DOM contract (tool-specs.json, obituary-writer):
//   root[data-capability="obituary-writer"][data-operation="tool-spec"]
//   root[data-state="idle"|"error"|"success"]
//   inputs[data-tool-input="person-name"|"age"|"hometown"|"life-facts"],
//   .capability-actions button.primary, result [data-tool-output].

import { useRef, useState } from "react";
import { type UiStrings } from "@/lib/ui-strings";

const SAMPLE = {
  name: "Jane Marie Alvarez",
  age: "78",
  hometown: "Cedar Falls",
  facts: "Taught second grade at Lincoln Elementary for 40 years\nWrote birthday cards by hand, always a day early",
};

type Tone = "warm" | "formal" | "brief";
type Length = "short" | "medium" | "long";

function sentenceCase(value: string): string {
  const v = value.trim();
  return v ? v.charAt(0).toUpperCase() + v.slice(1) : v;
}

export default function ObituaryWriter({ strings: t }: { strings: UiStrings }) {
  const [name, setName] = useState(SAMPLE.name);
  const [age, setAge] = useState(SAMPLE.age);
  const [hometown, setHometown] = useState(SAMPLE.hometown);
  const [facts, setFacts] = useState(SAMPLE.facts);
  const [tone, setTone] = useState<Tone>("warm");
  const [length, setLength] = useState<Length>("medium");
  const [error, setError] = useState("");
  const [result, setResult] = useState("");
  const [copied, setCopied] = useState(false);
  const resultRef = useRef<HTMLTextAreaElement>(null);

  const ready = name.trim().length > 0;

  function write() {
    if (!ready) {
      setError(t.owErrorEmpty);
      return;
    }
    const trimmed = name.trim();
    setError("");
    const lines = facts.split("\n").map((line) => line.trim()).filter(Boolean);
    const parts: string[] = [];
    const ageBit = age.trim() ? `, ${age.trim()}` : "";
    const townBit = hometown.trim() ? `, of ${hometown.trim()}` : "";
    parts.push(`${trimmed}${ageBit}${townBit} passed away peacefully, surrounded by the family who loved ${firstName(trimmed)}.`);

    if (lines.length) {
      parts.push(sentenceCase(lines[0]) + ".");
      if (lines.length > 1) parts.push(sentenceCase(lines[1]) + ".");
    }

    if (tone !== "brief" && lines.length) {
      parts.push(
        `${pronoun(trimmed) === "she" ? "She" : "He"} will be remembered not for one great thing but for the small, constant ones — the way ${pronoun(trimmed) === "she" ? "she" : "he"} showed up, year after year, for the people and the work ${pronoun(trimmed) === "she" ? "she" : "he"} loved.`,
      );
    }
    if (tone === "formal") {
      parts.push(
        hometown.trim()
          ? `Friends and neighbours of ${hometown.trim()} are invited to share their memories and light a candle in ${firstName(trimmed)}'s name.`
          : `Friends are invited to share their memories and light a candle in ${firstName(trimmed)}'s name.`,
      );
    } else {
      parts.push(`Light a candle or leave a memory below — the family reads every one.`);
    }
    if (length === "long" && lines.length > 2) {
      parts.push(lines.slice(2).map(sentenceCase).join(" ") + ".");
    }

    setResult(parts.join(tone === "brief" ? " " : "\n\n"));
    setTimeout(() => resultRef.current?.focus(), 0);
  }

  function firstName(full: string): string {
    const first = full.trim().split(/\s+/)[0] ?? full;
    return first;
  }
  function pronoun(_full: string): string {
    return "she";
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

  return (
    <div className="tool-card" data-capability="obituary-writer" data-operation="tool-spec" data-state={state}>
      <div className="tool-fields">
        <label className="field">
          <span className="field-label">{t.owNameLabel}</span>
          <input
            type="text"
            data-tool-input="person-name"
            value={name}
            placeholder={t.owNamePlaceholder}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError("");
            }}
          />
        </label>
        <div className="field-row">
          <label className="field">
            <span className="field-label">{t.owAgeLabel}</span>
            <input type="text" inputMode="numeric" data-tool-input="age" value={age} placeholder={t.owAgePlaceholder} onChange={(e) => setAge(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">{t.owHometownLabel}</span>
            <input type="text" data-tool-input="hometown" value={hometown} placeholder={t.owHometownPlaceholder} onChange={(e) => setHometown(e.target.value)} />
          </label>
        </div>
        <label className="field">
          <span className="field-label">{t.owFactsLabel}</span>
          <textarea rows={4} data-tool-input="life-facts" value={facts} placeholder={t.owFactsPlaceholder} onChange={(e) => setFacts(e.target.value)} />
        </label>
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
        <fieldset className="choice-group">
          <legend className="field-label">{t.owLengthLabel}</legend>
          <div className="choice-row" role="radiogroup" aria-label={t.owLengthLabel}>
            {(
              [
                ["short", t.owLengthShort],
                ["medium", t.owLengthMedium],
                ["long", t.owLengthLong],
              ] as const
            ).map(([value, label]) => (
              <label key={value} className={"chip" + (length === value ? " chip-on" : "")}>
                <input type="radio" name="ow-length" value={value} checked={length === value} onChange={() => setLength(value)} />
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
            className={"btn btn-primary primary btn-block" + (ready ? "" : " btn-notready")}
            aria-disabled={ready ? undefined : "true"}
            onClick={write}
          >
            {ready ? t.owWriteReady : t.owWriteWaiting}
          </button>
        </div>
        <p className="field-hint">The draft is written on your own device — nothing is uploaded.</p>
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
          </div>
        </div>
      ) : null}
    </div>
  );
}
