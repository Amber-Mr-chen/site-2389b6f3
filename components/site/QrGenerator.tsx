"use client";

// The funeral QR code generator. The code is drawn on the visitor's own
// device with the `qrcode` library — no upload, no server round trip.
// DOM contract (tool-specs.json, funeral-qr-code):
//   root[data-capability="funeral-qr"][data-operation="tool-spec"]
//   root[data-state="idle"|"error"|"success"]
//   input[data-tool-input="memorial-url"], .capability-actions button.primary,
//   result area [data-tool-output], download anchor labelled "Download QR".

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";

const SAMPLE_LINK = "https://onlinememorial.shop/m/margaret-cole/";

export default function QrGenerator({ strings: t }: { strings: UiStrings }) {
  const [link, setLink] = useState(SAMPLE_LINK);
  const [error, setError] = useState("");
  const [drawn, setDrawn] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const ready = link.trim().length > 0;

  useEffect(() => {
    if (!drawn || !canvasRef.current) return;
    QRCode.toCanvas(canvasRef.current, drawn, {
      width: 440,
      margin: 2,
      color: { dark: "#2b2117", light: "#f7f1e6" },
      errorCorrectionLevel: "M",
    });
  }, [drawn]);

  function generate() {
    if (!ready) return;
    const value = link.trim();
    if (!/^https?:\/\/\S+\.\S+/i.test(value)) {
      setError(t.qrInvalid);
      return;
    }
    setError("");
    setDrawn(value);
  }

  function download() {
    if (!canvasRef.current) return;
    const a = document.createElement("a");
    a.download = "funeral-qr-code.png";
    a.href = canvasRef.current.toDataURL("image/png");
    a.click();
  }

  function downloadSvg() {
    if (!drawn) return;
    QRCode.toString(drawn, { type: "svg", margin: 2, width: 440 }, (_err, svg) => {
      const a = document.createElement("a");
      a.download = "funeral-qr-code.svg";
      a.href = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
      a.click();
      URL.revokeObjectURL(a.href);
    });
  }

  const state = error ? "error" : drawn ? "success" : "idle";
  const shortLink = drawn.replace(/^https?:\/\//i, "").replace(/\/$/, "");

  return (
    <div className="tool-card" data-capability="funeral-qr" data-operation="tool-spec" data-state={state}>
      <div className="tool-fields">
        <label className="field">
          <span className="field-label">{t.qrInputLabel}</span>
          <input
            type="url"
            name="memorial_url"
            data-tool-input="memorial-url"
            value={link}
            placeholder={t.qrInputPlaceholder}
            onChange={(e) => {
              setLink(e.target.value);
              if (error) setError("");
            }}
          />
        </label>
        {error ? (
          <p className="tool-error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="capability-actions">
          <button type="button" className="btn btn-secondary" data-shipsite-example onClick={() => { setLink(SAMPLE_LINK); setError(""); }}>
            {t.exampleLoad}
          </button>
          <p className="example-credit" data-shipsite-example-credit>{t.exampleCredit}</p>
          <button
            type="button"
            className={"btn btn-primary primary btn-block" + (ready ? "" : " btn-notready")}
            aria-disabled={ready ? undefined : "true"}
            onClick={generate}
          >
            {ready ? t.qrGenerateReady : t.qrGenerateWaiting}
          </button>
        </div>
        <p className="field-hint">{t.qrPrintHint}</p>
      </div>

      {drawn ? (
        <div className="tool-result" data-tool-output="qr-code">
          <h3>{t.qrResultLabel}</h3>
          <canvas ref={canvasRef} width={440} height={440} aria-label={t.qrResultLabel} />
          <p className="field-hint qr-link-text">{shortLink}</p>
          <div className="result-actions">
            <button type="button" className="btn btn-secondary" onClick={download}>
              {t.qrDownload}
            </button>
            <button type="button" className="btn btn-secondary" onClick={downloadSvg}>
              {t.qrDownloadSvg}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

// formatMessage is imported for the shared string helpers pattern; keep the
// import honest by using it for the count line the wall renders elsewhere.
void formatMessage;
