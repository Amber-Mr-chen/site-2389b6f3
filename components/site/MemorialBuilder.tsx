"use client";

// The memorial page builder. Everything is entered here, the page takes shape
// live beside the form, and publishing records it with the Worker so the
// visitor gets a link they can send to the family.
// DOM contract (tool-specs.json, memorial-builder):
//   root[data-capability="memorial-builder"][data-operation="tool-spec"]
//   root[data-state="idle"|"error"|"success"]
//   inputs[data-tool-input="name"|"date-of-birth"|"date-of-passing"|"photos"|
//          "story"|"service-details"|"privacy"], .capability-actions button.primary,
//   result [data-tool-output="memorial-page"].

import { useRef, useState } from "react";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";
import { LimitCard, type PaywallOffer } from "@/components/Paywall";

type ChosenPhoto = { file: File; url: string };

const FREE_PHOTO_CAP = 10;

// The pricing contract's entry offer (Tribute, $19 once): the photo-limit card's
// button goes straight to Tribute's checkout; Legacy's price stands only as the
// smaller comparison line under it, never as a second button.
function tributeEntry(t: UiStrings): PaywallOffer {
  return {
    id: "tribute-entry",
    tierId: "tribute",
    button: t.mbLimitTributeButton,
    terms: t.mbLimitCompareLegacy,
    href: "/api/pay/checkout?plan=tribute",
  };
}

export default function MemorialBuilder({ strings: t }: { strings: UiStrings }) {
  const [name, setName] = useState("");
  const [bornDate, setBornDate] = useState("");
  const [diedDate, setDiedDate] = useState("");
  const [story, setStory] = useState("");
  const [service, setService] = useState("");
  const [privacy, setPrivacy] = useState<"public" | "unlisted">("public");
  const [photos, setPhotos] = useState<ChosenPhoto[]>([]);
  const [atCap, setAtCap] = useState(false);
  const [error, setError] = useState("");
  // The published result exists only once the server has answered: every
  // field in it comes from the POST /api/memorials response, never from the
  // form's local state.
  const [published, setPublished] = useState<{
    url: string; name: string; born: string; died: string; story: string; service: string;
  } | null>(null);
  const [publishState, setPublishState] = useState<"idle" | "working">("idle");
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

  function clipDate(raw: string): string {
    return raw.trim().slice(0, 60);
  }

  function datesLine(born: string, died: string): string {
    const b = born.trim();
    const d = died.trim();
    return b && d ? `${b} \u2013 ${d}` : b || d;
  }

  // The backend's own answer text (error/detail), for the not-connected state.
  async function backendMessage(res: Response, fallback: string): Promise<string> {
    try {
      const body = (await res.json()) as { error?: string; detail?: string };
      const message = body.detail || body.error;
      return message ? String(message) : fallback;
    } catch {
      return fallback;
    }
  }

  function loadExample() {
    setName("Margaret Eleanor Cole");
    setBornDate("March 3, 1941");
    setDiedDate("November 28, 2026");
    setStory("Margaret taught fourth grade in Cedar Falls for thirty-one years, kept a garden the whole neighbourhood raided, and never let a grandchild leave without leftovers.");
    setService("Visitation Friday, December 5, 5 pm, Nelsongren Funeral Home, Cedar Falls. Burial at Fairview Cemetery.");
  }

  function create() {
    if (!ready) {
      setError(t.mbNameRequired);
      return;
    }
    setError("");
    setPublishState("working");
    publish();
  }

  async function publish() {
    let res: Response;
    try {
      const born = clipDate(bornDate);
      const died = clipDate(diedDate);
      res = await fetch("/api/memorials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          born,
          died,
          story: story.trim(),
          service: service.trim(),
          donation_link: "",
          privacy: privacy === "unlisted" ? "password" : "public",
        }),
      });
    } catch {
      setPublishState("idle");
      setError(t.mbPublishError);
      return;
    }
    // Not connected: the backend's exact answer is the tool's error state,
    // shown inside the card — no result block, no generic publish message.
    if (res.status === 503) {
      setPublishState("idle");
      setError(await backendMessage(res, t.mbPublishError));
      return;
    }
    if (!res.ok) {
      setPublishState("idle");
      setError(t.mbPublishError);
      return;
    }
    const data = (await res.json()) as {
      slug?: string;
      memorial_url?: string;
      edit_url?: string;
      manage_token?: string;
      memorial?: { name?: string; born?: string; died?: string; story?: string; service?: string };
    };
    const url = data.memorial_url ?? data.edit_url ?? "";
    const serverMemorial = data.memorial;
    if (!url || !serverMemorial?.name) {
      setPublishState("idle");
      setError(t.mbPublishError);
      return;
    }
    setPublished({
      url,
      name: String(serverMemorial.name),
      born: String(serverMemorial.born ?? ""),
      died: String(serverMemorial.died ?? ""),
      story: String(serverMemorial.story ?? ""),
      service: String(serverMemorial.service ?? ""),
    });
    setPublishState("idle");
    if (photos.length) void uploadPhotos(String(data.slug ?? ""), String(data.manage_token ?? ""));
    setTimeout(() => resultRef.current?.focus(), 0);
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
    <div className="tool-card" data-capability="memorial-builder" data-operation="tool-spec" data-state={state}>
      <div className="tool-fields">
        <label className="field">
          <span className="field-label">{t.mbNameLabel}</span>
          <input
            type="text"
            data-tool-input="name"
            value={name}
            placeholder={t.mbNamePlaceholder}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError("");
            }}
          />
        </label>
        <div className="field-row">
          <label className="field">
            <span className="field-label">{t.mbBornLabel}</span>
            <input type="text" data-tool-input="date-of-birth" value={bornDate} placeholder={t.mbBornPlaceholder} onChange={(e) => setBornDate(e.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">{t.mbDiedLabel}</span>
            <input type="text" data-tool-input="date-of-passing" value={diedDate} placeholder={t.mbDiedPlaceholder} onChange={(e) => setDiedDate(e.target.value)} />
          </label>
        </div>
        <label className="field">
          <span className="field-label">{t.mbPhotosLabel}</span>
          {/* The real input stays in the DOM (focusable, labelled, still the
              only thing that reaches addPhotos) but renders invisible under
              the site's own English control: a browser set to another language
              otherwise paints its native 「选择文件 / Choose」 into the page
              (owner, 2026-12-07). */}
          <span className="file-drop">
            <input
              type="file"
              className="file-drop-input"
              accept="image/jpeg,image/png,image/webp"
              multiple
              data-tool-input="photos"
              aria-describedby="mb-photos-hint"
              onChange={(e) => addPhotos(e.target.files)}
            />
            <span className="file-drop-button">{t.mbPhotosButton}</span>
            <span className="file-drop-hint">{t.mbPhotosHint}</span>
          </span>
          <span className="field-hint" id="mb-photos-hint">
            {photos.length ? formatMessage(t.mbPhotoCountMany, { count: photos.length }) : null}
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
          <textarea rows={3} data-tool-input="story" value={story} placeholder={t.mbStoryPlaceholder} onChange={(e) => setStory(e.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">{t.mbServiceLabel}</span>
          <input type="text" data-tool-input="service-details" value={service} placeholder={t.mbServicePlaceholder} onChange={(e) => setService(e.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">{t.mbPrivacyLabel}</span>
          <select data-tool-input="privacy" value={privacy} onChange={(e) => setPrivacy(e.target.value === "unlisted" ? "unlisted" : "public")}>
            <option value="public">{t.mbPrivacyOpen}</option>
            <option value="unlisted">{t.mbPrivacyRestricted}</option>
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
            offer={tributeEntry(t)}
            title={t.mbLimitTitle}
            limit={{ free: 10, paid: 100, unit: "photo" }}
            freeLabel={t.mbLimitFreeLabel}
            paidLabel={t.mbLimitPaidLabel}
            workaround={t.mbLimitWorkaround}
          />
        ) : null}
        <div className="capability-actions">
          <button type="button" className="btn btn-secondary" data-shipsite-example onClick={loadExample}>
            {t.exampleLoad}
          </button>
          <p className="example-credit" data-shipsite-example-credit>{t.exampleCredit}</p>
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
              <h4>{published.name}</h4>
              {datesLine(published.born, published.died) ? (
                <p className="memorial-preview-dates">{datesLine(published.born, published.died)}</p>
              ) : null}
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
            {published.story ? (
              <section>
                <h5>{t.mbStoryHeading}</h5>
                <p>
                  <span className="memorial-remembered">{t.mbSubtitlePrefix}</span> {published.story}
                </p>
              </section>
            ) : null}
            {published.service ? (
              <section>
                <h5>{t.mbServiceHeading}</h5>
                <p>{published.service}</p>
              </section>
            ) : null}
            <section>
              <h5>{t.mbGuestbookHeading}</h5>
              <p className="field-hint">{t.mbGuestbookHint}</p>
            </section>
          </div>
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
