"use client";

// The memorial page builder: the site's main tool. Name + dates + story in,
// a permanent share link out. Labels come from lib/ui-strings via props —
// this file never imports lib/site-config.

import { useRef, useState } from "react";

import { LimitCard, OfferCard, PaywallMoments, type PaywallOffer } from "@/components/Paywall";

type Strings = {
  mbHeading: string;
  mbNameLabel: string;
  mbNamePlaceholder: string;
  mbBornLabel: string;
  mbBornPlaceholder: string;
  mbDiedLabel: string;
  mbDiedPlaceholder: string;
  mbStoryLabel: string;
  mbStoryPlaceholder: string;
  mbServiceLabel: string;
  mbServicePlaceholder: string;
  mbPrivacyLabel: string;
  mbSampleLink: string;
  mbPrivacyOpen: string;
  mbPrivacyRestricted: string;
  mbPhotosLabel: string;
  mbPhotosButton: string;
  mbPhotosHint: string;
  mbPhotoRights: string;
  mbPhotoContact: string;
  mbRemovePhoto: string;
  mbNameRequired: string;
  mbShowResult: string;
  mbCreateReady: string;
  mbCreateWaiting: string;
  mbCreating: string;
  mbPublishError: string;
  mbResultLabel: string;
  mbSubtitlePrefix: string;
  mbUnlistedNote: string;
  mbShareLinkLabel: string;
  mbCopyLink: string;
  mbCopied: string; mbManual: string; mbManage: string; mbRetry: string; mbOpenVisitor: string;
  mbLimitTitle: string;
  mbLimitFree: string;
  mbLimitPaid: string;
  mbLimitWorkaround: string;
  mbLimitFreeLabel: string;
  mbLimitPaidLabel: string;
  mbLimitTributeButton: string;
  mbLimitCompareLegacy: string;
  mbOfferTitle: string;
  mbOfferB1: string;
  mbOfferB2: string;
  mbOfferTerms: string;
  toolError: string;
  mbPhotoCountMany: string;
  mbPhotoCountOne: string;
  mbPhotosFailed: string;
};

type Published = { edit: string; story: string; slug: string; url: string; name: string; dates: string; unlisted: boolean };

const FREE_PHOTOS = 10;
const PAID_PHOTOS = 100;

export default function MemorialBuilder({ t, offer, id }: { t: Strings; offer: PaywallOffer; id: string }) {
  const [name, setName] = useState("");
  const [born, setBorn] = useState("");
  const [died, setDied] = useState("");
  const [story, setStory] = useState("");
  const [service, setService] = useState("");
  const [privacy, setPrivacy] = useState<"public" | "unlisted">("unlisted");
  const [photos, setPhotos] = useState<File[]>([]);
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [limitHit, setLimitHit] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Published | null>(null);
  const [manual, setManual] = useState(false);
  const [copied, setCopied] = useState(false);

  const nameRef = useRef<HTMLInputElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const primaryRef = useRef<HTMLButtonElement | null>(null);
  const dragRef = useRef<HTMLDivElement | null>(null);

  const ready = name.trim().length > 0;

  const pickPhotos = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const files = Array.from(list).filter((f) => f.type.startsWith("image/"));
    if (files.length > FREE_PHOTOS) setLimitHit(true);
    setPhotos(files.slice(0, FREE_PHOTOS));
    setThumbs(files.slice(0, FREE_PHOTOS).map((f) => URL.createObjectURL(f)));
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
    setThumbs((prev) => prev.filter((_, i) => i !== index));
  };

  const [remaining, setRemaining] = useState<File[]>([]);
  const uploadRemaining = async (slug: string, token: string, files: File[]) => {
    setBusy(true); setError(null);
    try {
      for (let i = 0; i < files.length; i++) {
        setRemaining(files.slice(i));
        const form = new FormData(); form.append("token", token); form.append("file", files[i]);
        const response = await fetch(`/api/memorials/${encodeURIComponent(slug)}/photos`, { method: "POST", body: form, signal: AbortSignal.timeout(20000) });
        if (!response.ok) throw Error();
      }
      setRemaining([]);
    } catch { setError(t.mbPhotosFailed); } finally { setBusy(false); }
  };
  const publish = async () => {
    if (!ready) {
      setError(t.mbNameRequired);
      nameRef.current?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      // A hard client-side deadline: a stalled network must land the tool in
      // its error terminal state, never leave data-state on "working".
      const res = await fetch("/api/memorials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(20000),
        body: JSON.stringify({
          name: name.trim(),
          born: born.trim(),
          died: died.trim(),
          story: story.trim(),
          service: service.trim(),
          privacy,
        }),
      });
      const data = (await res.json().catch(() => null)) as
        | { slug?: string; memorial_url?: string; manage_token?: string; error?: string }
        | null;
      if (!res.ok || !data?.slug) throw new Error(data?.error || "publish_failed");
      const slug = data.slug;
      const dates = [born.trim(), died.trim()].filter(Boolean).join(" – ");
      // The page itself is saved regardless: a photo that will not upload is
      // a warning beside the result, never a reason to throw the page away.
      setResult({
        slug, story: story.trim(), edit: data.manage_token ? `/m/${encodeURIComponent(slug)}/edit/?token=${encodeURIComponent(data.manage_token)}` : "",
        url: data.memorial_url || `/m/${slug}/`,
        name: name.trim(),
        dates,
        unlisted: privacy === "unlisted",
      });
      if (photos.length && data.manage_token) await uploadRemaining(slug, data.manage_token, photos);
    } catch {
      setError(t.mbPublishError);
    } finally {
      setBusy(false);
    }
  };

  const copyLink = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(new URL(result.url, window.location.href).href);
    } catch {
      setManual(true); setCopied(false); return;
    }
    setManual(false); setCopied(true);
  };

  const notReadyLabel = `${t.mbCreateWaiting} · ${t.mbNameRequired}`;
  const countLabel =
    photos.length === 1 ? t.mbPhotoCountOne : t.mbPhotoCountMany.replace("{count}", String(photos.length));

  const fields = <div className="tool-frame">
          <div className="tool-frame two">
            <div className="field">
              <label className="field-label" htmlFor={`${id}-born`}>{t.mbBornLabel}</label>
              <input id={`${id}-born`} type="text" data-tool-input="date-of-birth" value={born} placeholder={t.mbBornPlaceholder} onChange={(event) => setBorn(event.target.value)} />
            </div>
            <div className="field">
              <label className="field-label" htmlFor={`${id}-died`}>{t.mbDiedLabel}</label>
              <input id={`${id}-died`} type="text" data-tool-input="date-of-passing" value={died} placeholder={t.mbDiedPlaceholder} onChange={(event) => setDied(event.target.value)} />
            </div>
          </div>
          <div className="field">
            <label className="field-label" htmlFor={`${id}-story`}>{t.mbStoryLabel}</label>
            <textarea id={`${id}-story`} data-tool-input="story" value={story} placeholder={t.mbStoryPlaceholder} onChange={(event) => setStory(event.target.value)} rows={4} />
          </div>
          <div className="field">
            <label className="field-label" htmlFor={`${id}-service`}>{t.mbServiceLabel}</label>
            <input id={`${id}-service`} type="text" value={service} placeholder={t.mbServicePlaceholder} onChange={(event) => setService(event.target.value)} />
          </div>
          <div className="field">
            <span className="field-label" id={`${id}-photos-label`}>{t.mbPhotosLabel}</span>
            <div
              ref={dragRef}
              className="dropzone"
              onDragOver={(event) => {
                event.preventDefault();
                dragRef.current?.classList.add("dragover");
              }}
              onDragLeave={() => dragRef.current?.classList.remove("dragover")}
              onDrop={(event) => {
                event.preventDefault();
                dragRef.current?.classList.remove("dragover");
                pickPhotos(event.dataTransfer.files);
              }}
            >
              <input
                ref={fileRef}
                id={`${id}-photos`}
                type="file"
                data-tool-input="photos"
                accept="image/*"
                multiple
                onChange={(event) => pickPhotos(event.target.files)}
                aria-labelledby={`${id}-photos-label`}
              />
              <button type="button" className="choose-btn" onClick={() => fileRef.current?.click()}>
                {t.mbPhotosButton}
              </button>
              <p className="hint">{photos.length > 0 ? countLabel : t.mbPhotosHint}</p>
              <p className="hint">{t.mbPhotoRights} <a href="/contact/">{t.mbPhotoContact}</a></p>
            </div>
            {photos.length > 0 ? (
              <div className="photo-strip">
                {thumbs.map((src, index) => (
                  <div key={src} className="photo-chip">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="" />
                    <button type="button" aria-label={t.mbRemovePhoto} onClick={() => removePhoto(index)}>
                      ×
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
            {limitHit ? (
              <LimitCard
                id={`${id}-limit-card`}
                offer={offer}
                title={t.mbLimitTitle}
                limit={{ free: FREE_PHOTOS, paid: PAID_PHOTOS, unit: "photos" }}
                freeLabel={t.mbLimitFreeLabel}
                paidLabel={t.mbLimitPaidLabel}
                workaround={t.mbLimitWorkaround}
              />
            ) : null}
          </div>
  </div>;
  const optionalFields = id === "builder-tool" ? <details className="form-options"><summary>More options</summary>{fields}</details> : fields;
  return (
    <PaywallMoments>
      <section className="tool-card" id={id} data-tool="memorial-builder" data-capability="memorial-builder" data-operation="tool-spec" data-state={busy ? "working" : result ? "success" : error ? "error" : "idle"} aria-label={t.mbHeading}>
        <h2>{t.mbHeading}</h2>
        <div className="tool-frame">
          <div className="field">
            <label className="field-label" htmlFor={`${id}-name`}>{t.mbNameLabel}</label>
            <input
              ref={nameRef}
              id={`${id}-name`}
              type="text"
              data-tool-input="name"
              value={name}
              placeholder={t.mbNamePlaceholder}
              autoComplete="off"
              onChange={(event) => setName(event.target.value)}
              aria-required="true"
            />
            {id === "builder-tool" && <a className="field-hint" href="/m/margaret-ellis/">{t.mbSampleLink}</a>}
          </div>
          <div className="field">
            <label className="field-label" htmlFor={`${id}-privacy`}>{t.mbPrivacyLabel}</label>
            <select
              id={`${id}-privacy`}
              aria-describedby={`${id}-privacy-note`}
              data-tool-input="privacy"
              value={privacy}
              onChange={(event) => setPrivacy(event.target.value === "unlisted" ? "unlisted" : "public")}
            >
              <option value="public">{t.mbPrivacyOpen}</option>
              <option value="unlisted">{t.mbPrivacyRestricted}</option>
            </select>
            <p id={`${id}-privacy-note`} className="field-hint">{privacy === "unlisted" ? "An unlisted memorial is not searchable. Anyone with the link can open it, even if it was forwarded to them." : "People can find and share a public memorial."} <a href="/privacy/">Privacy policy</a></p>
          </div>
          {optionalFields}
        </div>

        {error ? (
          <p className="field-error" role="alert">
            {error}
          </p>
        ) : null}

        <p style={{ marginTop: "1.25rem" }}>
          <button
            ref={primaryRef}
            type="button"
            className="btn btn-primary"
            data-tool-primary
            data-jtbd-action="run"
            aria-disabled={!ready || busy || undefined}
            aria-busy={busy ? "true" : undefined}
            onClick={result ? () => document.getElementById(`${id}-result`)?.scrollIntoView() : publish}
          >
            {busy ? t.mbCreating : result ? t.mbShowResult : ready ? t.mbCreateReady : notReadyLabel}
          </button>
        </p>

        {result ? (
          <div id={`${id}-result`} className="result-card" data-tool-output="result" role="region" aria-label={t.mbResultLabel}>
            <h3 className="result-name">{result.name}</h3>
            {result.story && <p>{result.story}</p>}
            <p className="result-sub">
              {result.dates ? `${t.mbSubtitlePrefix} ${result.dates}. ` : ""}
              {result.unlisted ? t.mbUnlistedNote : t.mbPrivacyOpen + "."}
            </p>
            <p className="result-sub">
              <span className="field-label" style={{ display: "block", marginBottom: "0.3rem" }}>{t.mbShareLinkLabel}</span>
              <span className="share-row">
                <input type="text" readOnly onFocus={event => event.currentTarget.select()} value={new URL(result.url, window.location.href).href} aria-label={t.mbShareLinkLabel} />
                <button type="button" className="btn btn-secondary" onClick={copyLink}>
                  {copied ? t.mbCopied : t.mbCopyLink}
                </button>
                <a className="btn btn-accent" href={result.url}>
                  {t.mbOpenVisitor}
                </a>
              </span>
            </p>
            {manual && <p role="status">{t.mbManual}</p>}
            {result.edit && <a href={result.edit} rel="noreferrer">{t.mbManage}</a>}
            {remaining.length > 0 && !busy && <button className="btn btn-secondary" onClick={() => uploadRemaining(result.slug, new URL(result.edit, location.origin).searchParams.get("token") || "", remaining)}>{t.mbRetry}</button>}
            <OfferCard
              moment="result"
              offer={offer}
              title={t.mbOfferTitle}
              bullets={[t.mbOfferB1, t.mbOfferB2]}
              workaround={t.mbOfferTerms}
            />
          </div>
        ) : null}
      </section>
    </PaywallMoments>
  );
}
