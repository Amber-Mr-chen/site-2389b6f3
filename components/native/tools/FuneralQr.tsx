"use client";

// The funeral QR code: paste the memorial page link, get a print-ready code
// to download as PNG or SVG. Everything runs in the browser. Labels come
// from lib/ui-strings via props — this file never imports lib/site-config.

import { useRef, useState } from "react";

import QRCode from "qrcode";

type Strings = {
  qrHeading: string;
  qrInputLabel: string;
  qrInputPlaceholder: string;
  qrGenerateReady: string;
  qrWorking: string;
  qrGenerateWaiting: string;
  qrInvalid: string;
  qrPrivate: string;
  qrDownload: string;
  qrDownloadSvg: string;
  qrPrintHint: string;
  qrResultLabel: string;
};

export default function FuneralQr({ t, id }: { t: Strings; id: string }) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [png, setPng] = useState<string | null>(null);
  const [svg, setSvg] = useState<string | null>(null);
  const [value, setValue] = useState("");

  const urlRef = useRef<HTMLInputElement | null>(null);
  const ready = url.trim().length > 0;

  function validate(raw: string) {
    try {
      const u = new URL(raw);
      if (!['http:', 'https:'].includes(u.protocol)) return t.qrInvalid;
      if (u.username || u.password || u.search || u.hash || /\/(edit|manage)(?:\/|$)/i.test(decodeURIComponent(u.pathname))) return t.qrPrivate;
      return null;
    } catch { return t.qrInvalid; }
  }

  const generate = async () => {
    const target = url.trim();
    const invalid = validate(target);
    if (invalid) {
      setError(invalid);
      urlRef.current?.focus();
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const opts = { errorCorrectionLevel: "M" as const, margin: 4, width: 660, color: { dark: "#201611", light: "#fdf8ef" } };
      const dataUrl = await QRCode.toDataURL(target, opts);
      const svgText = await QRCode.toString(target, { ...opts, type: "svg" });
      setPng(dataUrl);
      setSvg(svgText);
      setValue(target);
    } catch {
      setError(t.qrInvalid);
    } finally {
      setBusy(false);
    }
  };

  const download = (kind: "png" | "svg") => {
    const a = document.createElement("a");
    if (kind === "png" && png) {
      a.href = png;
      a.download = "funeral-qr-code.png";
    } else if (kind === "svg" && svg) {
      a.href = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
      a.download = "funeral-qr-code.svg";
    } else return;
    a.click();
    if (kind === "svg") URL.revokeObjectURL(a.href);
  };

  const notReadyLabel = `${t.qrGenerateWaiting}`;

  return (
    <section className="tool-card" id={id} data-tool="visitor-qr" data-capability="visitor-qr" data-operation="tool-spec" data-state={busy ? "working" : error ? "error" : png ? "success" : "idle"} aria-label={t.qrHeading}>
      <h2>{t.qrHeading}</h2>
      <div className="tool-frame">
        <div className="field">
          <label className="field-label" htmlFor={`${id}-url`}>{t.qrInputLabel}</label>
          <input
            ref={urlRef}
            id={`${id}-url`}
            name="memorial_url"
            type="url"
            data-tool-input="url"
            inputMode="url"
            value={url}
            placeholder={t.qrInputPlaceholder}
            onChange={(event) => {
              const next = event.target.value;
              setUrl(next);
              setPng(null);
              setSvg(null);
              setValue("");
              setError(next.trim() ? validate(next.trim()) : null);
            }}
            readOnly={busy}
            aria-invalid={!!error}
            aria-describedby={error ? `${id}-error` : undefined}
            aria-required="true"
          />
          {error ? <p id={`${id}-error`} className="field-error" role="alert">{error}</p> : null}
        </div>
        <p className="hint">{t.qrPrintHint}</p>
      </div>


      <p style={{ marginTop: "1.25rem" }}>
        <button
          type="button"
          className="btn btn-primary"
          data-tool-primary
          aria-busy={busy ? "true" : undefined}
          disabled={busy}
          aria-disabled={!ready || busy}
          onClick={generate}
        >
          {busy ? t.qrWorking : ready ? t.qrGenerateReady : notReadyLabel}
        </button>
      </p>

      {png ? (
        <div className="result-card" data-tool-output="result" role="region" aria-label={t.qrResultLabel}>
          <p className="field-label" style={{ display: "block", marginBottom: "0.6rem" }}>{t.qrResultLabel}</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={png} alt={t.qrResultLabel} width={440} height={440} className="qr-image" />
          <p className="qr-target">{value}</p>
          <p className="share-row">
            <button type="button" className="btn btn-secondary" onClick={() => download("png")}>
              {t.qrDownload}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => download("svg")}>
              {t.qrDownloadSvg}
            </button>
          </p>
        </div>
      ) : null}
    </section>
  );
}
