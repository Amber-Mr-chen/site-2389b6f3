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
  qrGenerateWaiting: string;
  qrInvalid: string;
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

  const generate = async () => {
    const target = url.trim();
    if (!/^https?:\/\/.+/i.test(target)) {
      setError(t.qrInvalid);
      urlRef.current?.focus();
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const opts = { errorCorrectionLevel: "M" as const, margin: 3, width: 660, color: { dark: "#201611", light: "#fdf8ef" } };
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
    <section className="tool-card" id={id} data-tool="funeral-qr" data-capability="funeral-qr" data-operation="tool-spec" data-state={busy ? "working" : error ? "error" : png ? "success" : "idle"} aria-label={t.qrHeading}>
      <h2>{t.qrHeading}</h2>
      <div className="tool-frame">
        <div className="field">
          <label className="field-label" htmlFor={`${id}-url`}>{t.qrInputLabel}</label>
          <input
            ref={urlRef}
          id={`${id}-url`}
          name="memorial_url"
            type="url"
            data-tool-input="memorial-url"
            inputMode="url"
            value={url}
            placeholder={t.qrInputPlaceholder}
            onChange={(event) => {
              const next = event.target.value;
              setUrl(next);
              // A pasted or typed link that is not a full http(s) address is
              // called out as soon as it is entered, so the mistake is visible
              // before the visitor presses the button.
              if (next.trim().length > 0 && !/^https?:\/\/.+/i.test(next.trim())) {
                setError(t.qrInvalid);
              } else {
                setError(null);
              }
            }}
            aria-required="true"
          />
        </div>
        <p className="hint">{t.qrPrintHint}</p>
      </div>

      {error ? <p className="field-error" role="alert">{error}</p> : null}

      <p style={{ marginTop: "1.25rem" }}>
        <button
          type="button"
          className="btn btn-primary"
          data-tool-primary
          aria-busy={busy ? "true" : undefined}
          onClick={generate}
        >
          {busy ? t.qrGenerateWaiting : ready ? t.qrGenerateReady : notReadyLabel}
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
