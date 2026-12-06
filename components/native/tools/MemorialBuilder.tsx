"use client";

import { useEffect, useRef, useState } from "react";
import { uiStringsFor } from "@/lib/ui-strings";
import { attemptId, track } from "@/lib/events";
import { LimitCard } from "@/components/Paywall";
import { CHECKOUT_OPEN } from "@/lib/checkout";

type S = ReturnType<typeof uiStringsFor>;

type Published = {
  id: string | number;
  slug: string;
  memorial_url: string;
  edit_url: string;
  manage_token: string;
};

// The free plan's page allowance, counted per browser (site facts:
// LIMITS.free.memorial_pages in backend/api.mjs — every tier keeps one page;
// the paid passes add drafting and keepsakes, not pages).
const FREE_PAGE_LIMIT = 1;
const PAGES_PUBLISHED_KEY = "shipsite_pages_published";

async function compressImage(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const max = 1600;
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return await new Promise<Blob>((resolve) =>
      canvas.toBlob((b) => resolve(b ?? file), "image/jpeg", 0.82),
    );
  } catch {
    return file;
  }
}

function IconPerson() {
  return (
    <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="8" cy="5" r="2.6" />
      <path d="M2.8 13.4c.9-2.3 2.8-3.6 5.2-3.6s4.3 1.3 5.2 3.6" />
    </svg>
  );
}
function IconBook() {
  return (
    <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M8 3.4C6.8 2.6 5 2.4 3 2.6v9.6c2-.2 3.8 0 5 .8 1.2-.8 3-1 5-.8V2.6c-2-.2-3.8 0-5 .8Z" />
      <path d="M8 3.4v9.6" />
    </svg>
  );
}
function IconPhoto() {
  return (
    <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="2.2" y="3.2" width="11.6" height="9.6" rx="1.4" />
      <circle cx="6" cy="7" r="1.2" />
      <path d="m2.8 11.6 3.2-3 2.2 2 2.4-2.6 2.6 3" />
    </svg>
  );
}
function IconFlame() {
  return (
    <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M8 1.8c.4 2 2.8 3.2 2.8 6a2.8 2.8 0 0 1-5.6 0c0-1.2.5-2 1.2-2.9.2 1 .6 1.5 1.2 1.7-.3-1.9-.3-3.4.4-4.8Z" />
      <path d="M4.6 14h6.8" />
    </svg>
  );
}

// The PRD's four-step, no-signup wizard: only the name is needed to begin,
// one short stage on screen at a time, the pre-publish dialog before anything
// goes live (it names the person), and the "Coming up" list once the page is
// saved. Photos are compressed in the browser before they upload.
export function MemorialBuilder({ strings: t }: { strings: S }) {
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [born, setBorn] = useState("");
  const [died, setDied] = useState("");
  const [story, setStory] = useState("");
  const [service, setService] = useState("");
  const [donation, setDonation] = useState("");
  const [privacy, setPrivacy] = useState("public");
  const [password, setPassword] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [portrait, setPortrait] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "working" | "published" | "error">("idle");
  const [progress, setProgress] = useState({ label: "", pct: 0 });
  const [error, setError] = useState("");
  const [result, setResult] = useState<Published | null>(null);
  const [copied, setCopied] = useState<"share" | "edit" | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [limitMet, setLimitMet] = useState(false);
  const pagesPublishedRef = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const freeRef = useRef<HTMLButtonElement>(null);
  const inputRefName = useRef<HTMLInputElement>(null);
  const inputRefPassword = useRef<HTMLInputElement>(null);
  // Tool events: one task_start per attempt (later ones retry), one
  // task_complete per page load, export on each copied link.
  const startsRef = useRef(0);
  const completedRef = useRef(false);

  const ready = name.trim().length > 0;
  const storyDone = story.trim().length > 0 || born.trim() !== "" || died.trim() !== "";
  const photosDone = photos.length > 0;
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");
  const published = status === "published" && result !== null;

  useEffect(() => {
    try {
      pagesPublishedRef.current = Math.max(0, Number.parseInt(window.localStorage.getItem(PAGES_PUBLISHED_KEY) || "0", 10) || 0);
    } catch {
      /* storage unavailable (private mode): this visit's count only */
    }
  }, []);

  useEffect(() => {
    if (!reviewing) return;
    freeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setReviewing(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [reviewing]);

  async function copy(text: string, which: "share" | "edit") {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(which);
      track("export", { tool: "memorial-builder", format: `${which}_url_copy`, attempt_id: attemptId() });
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      /* clipboard unavailable — the url stays selectable on screen */
    }
  }

  function pickPhotos(fs: File[]) {
    setPhotos(fs);
    setPortrait(fs.length > 0 ? URL.createObjectURL(fs[0]) : null);
  }

  // The worked example (D25): one control that fills the builder with a real,
  // complete person so a visitor can watch a page come together and publish it.
  function loadExample() {
    setName("Margaret Anne Ellis");
    setBorn("2 April 1941");
    setDied("30 November 2024");
    setStory(
      "Margaret taught the same primary-school classroom in Harrogate for thirty-one years, kept the village choir together for three decades, and made sure every new pupil knew her name before the first morning ended.",
    );
    setService("A service of thanksgiving at St Cuthbert's, Harrogate — donations to the village library.");
    setDonation("https://www.harrogate-community-fund.org/ellis-memorial");
    setStatus("idle");
    setError("");
    setStep(1);
  }

  // When every field the page needs is already filled (a visitor who came with
  // the story ready, or the worked example), one click finishes the job: the
  // optional stages have nothing left to ask.
  const canFastPublish = ready && storyDone && privacy !== "password" && !reviewing && status !== "working";

  function advance() {
    if (step < 4 && canFastPublish) {
      doPublish();
      return;
    }
    if (step === 1) {
      if (!ready) {
        setStatus("error");
        setError(t.mbErrorName);
        inputRefName.current?.focus();
        return;
      }
      setStatus("idle");
      setError("");
      setStep(2);
      return;
    }
    if (step === 2) {
      setStatus("idle");
      setError("");
      setStep(3);
      return;
    }
    if (step === 3) {
      setStatus("idle");
      setError("");
      setStep(4);
      return;
    }
    if (privacy === "password" && password.trim().length < 4) {
      setStatus("error");
      setError(t.mbErrorPassword);
      inputRefPassword.current?.focus();
      return;
    }
    setStatus("idle");
    setError("");
    setReviewing(true);
  }

  function back() {
    setStatus("idle");
    setError("");
    setStep(Math.max(1, step - 1));
  }

  async function doPublish() {
    if (pagesPublishedRef.current >= FREE_PAGE_LIMIT) {
      // The free tier's limit moment: this browser has published its page.
      // Point at the $19 one-time pass and report the hit; nothing is
      // published and nothing the family already has is lost.
      setReviewing(false);
      setStatus("idle");
      setError("");
      setLimitMet(true);
      track("limit_hit", {
        tool: "memorial-builder",
        limit: "memorial_pages",
        allowance: FREE_PAGE_LIMIT,
        attempt_id: attemptId(),
      });
      return;
    }
    const attempt = attemptId();
    track("task_start", { tool: "memorial-builder", attempt_id: attempt, retry: startsRef.current++ > 0 });
    setReviewing(false);
    setStatus("working");
    setError("");
    setProgress({ label: t.mbStepSaving, pct: 12 });
    // Keep the screen awake while the publish loop uploads photos (owner principle P26).
    let wakeLockSentinel: unknown = null;
    try {
      const wls = await (navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<unknown> } })
        .wakeLock?.request("screen");
      wakeLockSentinel = wls ?? null;
    } catch {
      // Denied or unsupported: the publish still runs, just without the screen held awake.
    }
    try {
      const res = await fetch("/api/memorials", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          born: born.trim(),
          died: died.trim(),
          story: story.trim(),
          service: service.trim(),
          donation_link: donation.trim(),
          privacy,
          password: privacy === "password" ? password : undefined,
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as Published;
      if (photos.length > 0) {
        setProgress({ label: t.mbStepPhotos, pct: 45 });
        for (let i = 0; i < photos.length; i++) {
          const blob = await compressImage(photos[i]);
          const form = new FormData();
          form.append("image", blob, photos[i].name.replace(/\.[^.]+$/, "") + ".jpg");
          form.append("role", i === 0 ? "portrait" : "gallery");
          form.append("token", data.manage_token);
          const pr = await fetch(`/api/memorials/${data.slug}/photos`, {
            method: "POST",
            body: form,
          });
          if (!pr.ok) throw new Error(String(pr.status));
          setProgress({
            label: t.mbStepPhotos,
            pct: 45 + Math.round(((i + 1) / photos.length) * 45),
          });
        }
      }
      setProgress({ label: t.mbStepDone, pct: 100 });
      setResult(data);
      setStatus("published");
      pagesPublishedRef.current += 1;
      try {
        window.localStorage.setItem(PAGES_PUBLISHED_KEY, String(pagesPublishedRef.current));
      } catch {
        /* storage unavailable: the count stays for this visit only */
      }
      track("memorial_published", { attempt_id: attempt, with_photos: photos.length });
      track("tool_job", { tool: "memorial-builder", attempt_id: attempt, ok: true });
      if (!completedRef.current) {
        completedRef.current = true;
        track("task_complete", { tool: "memorial-builder", attempt_id: attempt });
      }
    } catch {
      track("task_error", { tool: "memorial-builder", attempt_id: attempt });
      setStatus("error");
      setError(t.mbErrorNetwork);
    } finally {
      const wl = wakeLockSentinel as { release?: () => Promise<void> } | null;
      try {
        await wl?.release?.();
      } catch {
        // Already released (e.g. the tab was hidden).
      }
    }
  }

  const state =
    published ? "success" : status === "error" ? "error" : status === "working" ? "working" : "idle";

  const stages = [
    { key: "name", label: t.mbStepName, icon: <IconPerson /> },
    { key: "story", label: t.mbStepStory, icon: <IconBook /> },
    { key: "photos", label: t.mbStepPhotos, icon: <IconPhoto /> },
    { key: "publish", label: t.mbStepPublish, icon: <IconFlame /> },
  ];
  const stageTitles = [t.mbStageName, t.mbStageStory, t.mbStagePhotos, t.mbStageFinish];

  const primaryLabel =
    status === "working"
      ? t.mbSubmitWorking
      : step < 4 && canFastPublish
        ? t.mbSubmit
        : step === 4
          ? t.mbSubmit
          : step === 1 && !ready
            ? t.mbSubmitNeedName
            : t.mbNext;

  return (
    <>
    <section
      id="memorial-builder"
      className="tool-card memorial-builder"
      data-capability="memorial-builder"
      data-operation="tool-spec"
      data-state={state}
    >
      <h2 className="tool-title">{t.mbLegend}</h2>

      <div className="example-row">
        <button type="button" className="btn btn-secondary btn-small" data-shipsite-example onClick={loadExample}>
          {t.mbExampleLoad}
        </button>
      </div>

      <ol className="step-rail" aria-label={t.mbRailLabel}>
        {stages.map((st, i) => (
          <li
            key={st.key}
            className={published || i < step - 1 ? "is-done" : i === step - 1 ? "is-active" : ""}
            aria-current={i === step - 1 && !published ? "step" : undefined}
          >
            <span className="rail-dot" aria-hidden="true">{i + 1}</span>
            <span>{st.label}</span>
          </li>
        ))}
      </ol>

      {!published && (
        <>
          <p className="stage-title">{stageTitles[step - 1]}</p>

          <div className="tool-fields">
            <div className={`step-stage${step === 1 ? "" : " is-veiled"}`} aria-hidden={step === 1 ? undefined : true} inert={step === 1 ? undefined : true}>
                <div className="field field-wide">
                  <label htmlFor="mb-name">{t.mbNameLabel}</label>
                  <input
                    ref={inputRefName}
                    id="mb-name"
                    data-tool-input="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="off"
                  />
                </div>
                <div className="field-duo">
                  <div className="field">
                    <label htmlFor="mb-born">{t.mbBornLabel}</label>
                    <input
                      id="mb-born"
                      data-tool-input="born"
                      value={born}
                      onChange={(e) => setBorn(e.target.value)}
                      autoComplete="off"
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="mb-died">{t.mbDiedLabel}</label>
                    <input
                      id="mb-died"
                      data-tool-input="died"
                      value={died}
                      onChange={(e) => setDied(e.target.value)}
                      autoComplete="off"
                    />
                  </div>
                </div>
            </div>

            <div className={`step-stage${step === 2 ? "" : " is-veiled"}`} aria-hidden={step === 2 ? undefined : true} inert={step === 2 ? undefined : true}>
              <div className="field field-wide">
                <label htmlFor="mb-story">{t.mbStoryLabel}</label>
                <textarea
                  id="mb-story"
                  data-tool-input="story"
                  rows={4}
                  value={story}
                  onChange={(e) => setStory(e.target.value)}
                />
                <p className="field-hint">{t.mbStoryHint}</p>
              </div>
            </div>

            {/* Photos are the heart of a memorial page: the upload stays visible at every step. */}
            <div className="step-stage is-photos">
              <div className="field field-wide">
                <span className="field-label" id="mb-photos-label">
                  {t.mbPhotosLabel}
                </span>
                <div
                  className={`upload-zone${dragOver ? " is-dragover" : ""}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    const fs = Array.from(e.dataTransfer.files ?? []).filter((f) =>
                      f.type.startsWith("image/"),
                    );
                    if (fs.length > 0) pickPhotos(fs);
                  }}
                >
                  <label htmlFor="mb-photos" className="btn btn-secondary btn-small upload-choose">
                    {t.mbChoose}
                  </label>
                  <input
                    ref={inputRef}
                    id="mb-photos"
                    data-tool-input="photos"
                    type="file"
                    accept="image/*"
                    multiple
                    className="file-input"
                    aria-labelledby="mb-photos-label"
                    onChange={(e) => pickPhotos(Array.from(e.target.files ?? []))}
                  />
                  <span className="upload-names">
                    {photos.length > 0 ? photos.map((f) => f.name).join(", ") : t.mbNoPhotos}
                  </span>
                </div>
                <p className="field-hint">{t.mbPhotosHint}</p>
              </div>
            </div>

            <div className={`step-stage${step === 4 ? "" : " is-veiled"}`} aria-hidden={step === 4 ? undefined : true} inert={step === 4 ? undefined : true}>
                <div className="field field-wide">
                  <label htmlFor="mb-service">{t.mbServiceLabel}</label>
                  <input
                    id="mb-service"
                    data-tool-input="service"
                    value={service}
                    onChange={(e) => setService(e.target.value)}
                    placeholder={t.mbServicePlaceholder}
                  />
                </div>
                <div className="field">
                  <label htmlFor="mb-donation">{t.mbDonationLabel}</label>
                  <input
                    id="mb-donation"
                    data-tool-input="donation_link"
                    type="url"
                    value={donation}
                    onChange={(e) => setDonation(e.target.value)}
                    placeholder="https://…"
                  />
                  <p className="field-hint">{t.mbDonationHint}</p>
                </div>
                <div className="field">
                  <label htmlFor="mb-privacy">{t.mbPrivacyLabel}</label>
                  <select
                    id="mb-privacy"
                    data-tool-input="privacy"
                    value={privacy}
                    onChange={(e) => setPrivacy(e.target.value)}
                  >
                    <option value="public">{t.mbPrivacyPublic}</option>
                    <option value="password">{t.mbPrivacyPassword}</option>
                    <option value="unlisted">{t.mbPrivacyUnlisted}</option>
                  </select>
                </div>
                {privacy === "password" && (
                  <div className="field field-wide privacy-password">
                    <label htmlFor="mb-password">{t.mbPasswordLabel}</label>
                    <input
                      ref={inputRefPassword}
                      id="mb-password"
                      data-tool-input="password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <p className="field-hint">{t.mbPasswordHint}</p>
                  </div>
                )}
            </div>
          </div>

          <p className="first-use-hint">{t.mbFirstUseHint}</p>
          <div className="capability-actions">
            {step > 1 && (
              <button type="button" className="quiet-action as-button" onClick={back}>
                {t.mbBack}
              </button>
            )}
            <button
              type="submit"
              className="btn btn-primary btn-publish"
              aria-busy={status === "working"}
              onClick={advance}
              data-jtbd-action={reviewing ? undefined : "publish-basic"}
            >
              {primaryLabel}
            </button>
          </div>

          {limitMet && (
            <LimitCard
              id="mb-limit-card"
              offer={{
                id: "tribute-onetime",
                tierId: "tribute",
                button: t.mbLimitCta,
                terms: t.mbLimitTerms,
                href: CHECKOUT_OPEN
                  ? "/api/pay/checkout?plan=tribute&offer=tribute-onetime&moment=limit"
                  : "/pricing/",
              }}
              title={t.mbLimitTitle}
              limit={{ free: FREE_PAGE_LIMIT, paid: 1, unit: "memorial page" }}
              rows={[
                { name: t.mbLimitFreeName, value: t.mbLimitFreeValue },
                { name: t.mbLimitPaidName, value: t.mbLimitPaidValue },
              ]}
              workaround={t.mbLimitWorkaround}
            />
          )}
        </>
      )}

      <div className="tool-result" data-tool-output>
        {status === "working" && (
          <div className="progress-block">
            <p className="progress-label">{progress.label}</p>
            <div
              className="progress-bar"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress.pct}
              aria-label={progress.label}
            >
              <span className="progress-fill" style={{ width: `${progress.pct}%` }} />
            </div>
          </div>
        )}
        {published && result && (
          <article className="memorial-preview">
            <div className="preview-head">
              {portrait ? (
                <img className="preview-arch" src={portrait} alt="" />
              ) : (
                <span className="preview-arch preview-initials" aria-hidden="true">
                  {initials}
                </span>
              )}
              <div>
                <h3 className="preview-name">{name.trim()}</h3>
                {(born.trim() !== "" || died.trim() !== "") && (
                  <p className="preview-dates">
                    {[born.trim(), died.trim()].filter(Boolean).join(" – ")}
                  </p>
                )}
              </div>
            </div>
            <p className="result-intro">{t.mbResultIntro}</p>
            <div className="share-row">
              <span className="share-url">{result.memorial_url}</span>
              <button
                type="button"
                className="btn btn-secondary btn-small"
                onClick={() => copy(result.memorial_url, "share")}
              >
                {copied === "share" ? t.mbCopied : t.mbCopyLink}
              </button>
            </div>
            <a className="btn btn-primary btn-open" href={result.memorial_url}>
              {t.mbOpenPage}
            </a>
            {story.trim() !== "" && (
              <p className="preview-story">
                {story.trim().length > 420 ? `${story.trim().slice(0, 420).replace(/\s+\S*$/, "")}…` : story.trim()}
              </p>
            )}
            <p className="manage-line">{t.mbKeepLink}</p>
            <div className="share-row">
              <span className="share-url">{result.edit_url}</span>
              <button
                type="button"
                className="btn btn-secondary btn-small"
                onClick={() => copy(result.edit_url, "edit")}
              >
                {copied === "edit" ? t.mbCopied : t.mbCopyEdit}
              </button>
            </div>
            <div className="coming-up">
              <h3>{t.mbComingTitle}</h3>
              <ul>
                <li className={photosDone ? "is-done" : ""}>
                  <span className="come-dot" aria-hidden="true">{photosDone ? "✓" : ""}</span>
                  {t.mbComingPhotos}
                  <span className="come-state">{photosDone ? t.mbComingDone : t.mbComingTodo}</span>
                </li>
                <li className={storyDone ? "is-done" : ""}>
                  <span className="come-dot" aria-hidden="true">{storyDone ? "✓" : ""}</span>
                  {t.mbComingStory}
                  <span className="come-state">{storyDone ? t.mbComingDone : t.mbComingTodo}</span>
                </li>
                <li className={copied === "share" ? "is-done" : ""}>
                  <span className="come-dot" aria-hidden="true">{copied === "share" ? "✓" : ""}</span>
                  {t.mbComingShare}
                  <span className="come-state">{copied === "share" ? t.mbComingDone : t.mbComingTodo}</span>
                </li>
              </ul>
            </div>
          </article>
        )}
        {status === "error" && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </div>

      {reviewing && (
        <div
          className="dialog-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReviewing(false);
          }}
        >
          <div
            className="dialog-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mb-dialog-heading"
          >
            <h3 id="mb-dialog-heading">{t.mbDialogTitle}</h3>
            <p>{t.mbDialogLine.replace("{name}", name.trim())}</p>
            <div className="dialog-options">
              <div className="dialog-option">
                <strong>{t.mbDialogFreeHeading}</strong>
                <p>{t.mbDialogFreeNote}</p>
              </div>
              <div className="dialog-option">
                <strong>{t.mbDialogTributeHeading}</strong>
                <p>{t.mbDialogTributeNote}</p>
              </div>
            </div>
            <div className="dialog-actions">
              <button ref={freeRef} type="submit" className="btn btn-primary btn-publish" onClick={doPublish} data-jtbd-action="publish-basic">
                {t.mbDialogFree}
              </button>
              <a className="quiet-action" href="/pricing/">
                {t.mbDialogSee}
              </a>
              <button type="button" className="quiet-action as-button" onClick={() => setReviewing(false)}>
                {t.mbDialogCancel}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
      <p className="example-caption" data-shipsite-example-credit>{t.mbExampleCredit}</p>
    </>
  );
}
