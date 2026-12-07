"use client";

// The memorial page builder. Everything is entered here, the page takes shape
// live beside the form, and publishing records it with the Worker so the
// visitor gets a link they can send to the family.
// DOM contract (tool-specs.json, memorial-page-builder):
//   root[data-capability="memorial-page-builder"][data-operation="tool-spec"]
//   root[data-state="idle"|"error"|"success"]
//   inputs[data-tool-input="person-name"|"lived-dates"|"photos"|"life-story"|
//          "service-details"|"privacy"], .capability-actions button.primary,
//   result [data-tool-output="memorial-page"].

import { useRef, useState } from "react";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";
import { LimitCard, type PaywallOffer } from "@/components/Paywall";

type ChosenPhoto = { file: File; url: string };

const FREE_PHOTO_CAP = 10;

// The pricing contract's entry offer (Tribute, $19 once): the photo-limit card's
// button goes straight to Tribute's checkout.
const TRIBUTE_ENTRY: PaywallOffer = {
  id: "tribute-entry",
  tierId: "tribute",
  button: "Get Tribute — $19",
  terms: null,
  href: "/api/pay/checkout?plan=tribute",
};

export default function MemorialBuilder({ strings: t }: { strings: UiStrings }) {
  const [name, setName] = useState("");
  const [dates, setDates] = useState("");
  const [story, setStory] = useState("");
  const [service, setService] = useState("");
  const [privacy, setPrivacy] = useState<"open" | "restricted">("open");
  const [photos, setPhotos] = useState<ChosenPhoto[]>([]);
  const [atCap, setAtCap] = useState(false);
  const [error, setError] = useState("");
  const [published, setPublished] = useState<{ url: string | null } | null>(null);
  const [publishState, setPublishState] = useState<"idle" | "working" | "failed">("idle");
  const [copied, setCopied] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);

  const ready = name.trim().length > 0;

  function addPhotos(files: FileList | null) {
    if (!files || !files.length) return;
    const room = FREE_PHOTO_CAP - photos.length;
    if (room <= 0) {
      setAtCap(true);
      return;
    }
    const take = Array.from(files).slice(0, room);
    setPhotos((prev) => [...prev, ...take.map((file) => ({ file, url: URL.createObjectURL(file) }))]);
    if (files.length > room) setAtCap(true);
    else setAtCap(false);
  }

  function removePhoto(index: number) {
    setPhotos((prev) => {
      const next = prev.filter((_, i) => i !== index);
      if (next.length < FREE_PHOTO_CAP) setAtCap(false);
      return next;
    });
  }

  function create() {
    if (!ready) {
      setError(t.mbNameRequired);
      return;
    }
    setError("");
    setPublishState("working");
    setPublished({ url: null });
    setTimeout(() => resultRef.current?.focus(), 0);
    publish();
  }

  async function publish() {
    try {
      const res = await fetch("/api/memorials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          born: "",
          died: "",
          story: story.trim(),
          service: service.trim(),
          donation_link: "",
          privacy: privacy === "open" ? "public" : "password",
        }),
      });
      if (!res.ok) throw new Error(`publish ${res.status}`);
      const data = (await res.json()) as { slug?: string; memorial_url?: string; edit_url?: string; manage_token?: string };
      const url = data.memorial_url ?? data.edit_url ?? null;
      setPublished({ url });
      if (photos.length) void uploadPhotos(String(data.slug ?? ""), String(data.manage_token ?? ""));
      setPublishState("idle");
    } catch {
      setPublishState("failed");
    }
  }

  async function uploadPhotos(slug: string, token: string) {
    if (!slug || !token) return;
    for (const photo of photos) {
      try {
        const form = new FormData();
        form.append("file", photo.file);
        form.append("token", token);
        const res = await fetch(`/api/memorials/${encodeURIComponent(slug)}/photos`, { method: "POST", body: form });
        // The server is the authority on the plan's photo allowance: a hit
        // against the free cap shows the upgrade card beside the photo list.
        if (res.status === 402 || res.status === 403) setAtCap(true);
      } catch {
        // A photo that fails to store stays on the local preview; the visitor
        // can retry from their page's edit link.
      }
    }
  }

  function copyLink() {
    const url = published?.url;
    if (!url) return;
    navigator.clipboard?.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  const state = error ? "error" : published ? "success" : "idle";

  return (
    <div className="tool-card" data-capability="memorial-page-builder" data-operation="tool-spec" data-state={state}>
      <div className="tool-fields">
        <label className="field">
          <span className="field-label">{t.mbNameLabel}</span>
          <input
            type="text"
            data-tool-input="person-name"
            value={name}
            placeholder={t.mbNamePlaceholder}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError("");
            }}
          />
        </label>
        <label className="field">
          <span className="field-label">{t.mbDatesLabel}</span>
          <input type="text" data-tool-input="lived-dates" value={dates} placeholder={t.mbDatesPlaceholder} onChange={(e) => setDates(e.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">{t.mbPhotosLabel}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            data-tool-input="photos"
            aria-describedby="mb-photos-hint"
            onChange={(e) => addPhotos(e.target.files)}
          />
          <span className="field-hint" id="mb-photos-hint">
            {photos.length
              ? formatMessage(t.mbPhotoCountMany, { count: photos.length }).replace("10 photos", "10 photos")
              : t.mbPhotosHint}
          </span>
        </label>
        {photos.length ? (
          <ul className="photo-strip">
            {photos.map((photo, i) => (
              <li key={photo.url}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.url} alt="" />
                <button type="button" className="chip" onClick={() => removePhoto(i)}>
                  {t.mbRemovePhoto}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <label className="field">
          <span className="field-label">{t.mbStoryLabel}</span>
          <textarea rows={3} data-tool-input="life-story" value={story} placeholder={t.mbStoryPlaceholder} onChange={(e) => setStory(e.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">{t.mbServiceLabel}</span>
          <input type="text" data-tool-input="service-details" value={service} placeholder={t.mbServicePlaceholder} onChange={(e) => setService(e.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">{t.mbPrivacyLabel}</span>
          <select data-tool-input="privacy" value={privacy} onChange={(e) => setPrivacy(e.target.value === "restricted" ? "restricted" : "open")}>
            <option value="open">{t.mbPrivacyOpen}</option>
            <option value="restricted">{t.mbPrivacyRestricted}</option>
          </select>
        </label>
        {error ? (
          <p className="tool-error" role="alert">
            {error}
          </p>
        ) : null}
        {atCap ? (
          <LimitCard
            id="photo-limit-card"
            offer={TRIBUTE_ENTRY}
            title={t.mbLimitTitle}
            limit={{ free: 10, paid: 100, unit: "photo" }}
            freeLabel="Free"
            paidLabel="Tribute"
            workaround={t.mbLimitWorkaround}
          />
        ) : null}
        <div className="capability-actions">
          <button
            type="button"
            className={"btn btn-primary primary btn-block" + (ready ? "" : " btn-notready")}
            aria-disabled={ready ? undefined : "true"}
            onClick={create}
          >
            {ready ? (publishState === "working" ? t.mbCreating : t.mbCreateReady) : t.mbCreateWaiting}
          </button>
        </div>
      </div>

      {published ? (
        <div className="tool-result" data-tool-output="memorial-page" ref={resultRef} tabIndex={-1}>
          <h3>{t.mbResultLabel}</h3>
          <div className="memorial-preview">
            <div className="memorial-preview-head">
              <h4>{name.trim()}</h4>
              {dates.trim() ? <p className="memorial-preview-dates">{dates.trim()}</p> : null}
            </div>
            {photos.length ? (
              <section>
                <h5>{t.mbPhotosHeading}</h5>
                <p className="field-hint">
                  {photos.length === 1 ? t.mbPhotoCountOne : formatMessage(t.mbPhotoCountMany, { count: photos.length })}
                </p>
                <div className="memorial-preview-photos">
                  {photos.slice(0, FREE_PHOTO_CAP).map((photo) => (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img key={photo.url} src={photo.url} alt="" />
                  ))}
                </div>
              </section>
            ) : null}
            {story.trim() ? (
              <section>
                <h5>{t.mbStoryHeading}</h5>
                <p>
                  <span className="memorial-remembered">{t.mbSubtitlePrefix}</span> {story.trim()}
                </p>
              </section>
            ) : null}
            {service.trim() ? (
              <section>
                <h5>{t.mbServiceHeading}</h5>
                <p>{service.trim()}</p>
              </section>
            ) : null}
            <section>
              <h5>{t.mbGuestbookHeading}</h5>
              <p className="field-hint">{t.mbGuestbookHint}</p>
            </section>
          </div>
          {publishState === "failed" ? (
            <p className="tool-error" role="alert">
              {t.mbPublishError}
            </p>
          ) : null}
          {publishState === "working" ? <p className="field-hint">{t.mbPublishing}</p> : null}
          {published.url ? (
            <div className="result-actions">
              <a className="field-hint share-link" href={published.url}>{published.url}</a>
              <button type="button" className="btn btn-secondary" onClick={copyLink}>
                {copied ? t.mbCopied : t.mbCopyLink}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
