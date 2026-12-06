import { renderCopy } from "@/lib/md-inline";
import { MemorialBuilder } from "./tools/MemorialBuilder";
import { CheckoutNote } from "./CheckoutNote";
import { CandleToolWithWall } from "./tools/CandleToolWithWall";
import { ObituaryWriter } from "./tools/ObituaryWriter";
import { CondolenceForm } from "./tools/CondolenceForm";
import { ContactForm } from "./tools/ContactForm";
import { uiStringsFor } from "@/lib/ui-strings";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { GenericSection } from "./GenericSection";
import type { NativeRouteProps } from "./registry";

// Code-drawn schematic of a finished memorial page, in the site's own palette.
function AnatomySvg() {
  const gold = "#f0b45e";
  const surface = "#212a40";
  const ink = "#e8edf6";
  const muted = "#9aa7bd";
  return (
    <svg viewBox="0 0 720 260" role="img" aria-label="Layout of a finished memorial page: photo, name and dates, story, candle wall and guestbook">
      <rect x="0" y="0" width="720" height="260" rx="12" fill={surface} />
      {/* photo circle */}
      <circle cx="90" cy="70" r="34" fill="none" stroke={gold} strokeWidth="2" />
      <circle cx="90" cy="60" r="10" fill={muted} />
      <path d="M62 92 a34 34 0 0 1 56 0" fill={muted} opacity="0.7" />
      {/* name and dates */}
      <text x="140" y="60" fill={ink} fontSize="20" fontFamily="Spectral, serif">Margaret Ellis</text>
      <text x="140" y="84" fill={muted} fontSize="13">1941 – 2024</text>
      {/* story lines */}
      {[0, 1, 2].map((i) => (
        <rect key={i} x="30" y={126 + i * 16} width={i === 2 ? 320 : 400} height="7" rx="3.5" fill={muted} opacity="0.45" />
      ))}
      {/* candle wall */}
      <g>
        {[0, 1, 2, 3].map((i) => (
          <g key={i} transform={`translate(${470 + i * 60}, 26)`}>
            <rect x="0" y="18" width="16" height="30" rx="3" fill={ink} opacity="0.85" />
            <ellipse cx="8" cy="12" rx="4" ry="9" fill={gold} />
            <ellipse cx="8" cy="14" rx="2" ry="5" fill="#fff3d6" />
          </g>
        ))}
        <text x="470" y="102" fill={muted} fontSize="12">218 candles lit</text>
      </g>
      {/* guestbook */}
      <rect x="30" y="176" width="660" height="60" rx="8" fill="none" stroke={muted} strokeOpacity="0.5" />
      <text x="46" y="198" fill={gold} fontSize="13" fontFamily="Spectral, serif">Guestbook</text>
      <rect x="46" y="210" width="420" height="6" rx="3" fill={muted} opacity="0.4" />
      <rect x="46" y="222" width="300" height="6" rx="3" fill={muted} opacity="0.3" />
    </svg>
  );
}

export function HomePage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const sections = content.sections ?? [];
  return (
    <>
      <a className="skip-link" href="#main">{t.skipToContent}</a>
      <SiteHeader config={config} />
      <main id="main">
        <div className="hero">
          <div className="container">
            <h1>{content.h1}</h1>
            <p className="lede">{renderCopy(content.heroText)}</p>
            <CheckoutNote paid={t.prNotePaid} pending={t.prNotePending} unknown={t.prNoteUnknown} unavailable={t.prCheckoutUnavailable} />
            <MemorialBuilder strings={t} />
          </div>
        </div>
        {sections.filter((s) => s.id !== "start").map((s) =>
          s.id === "builder" ? (
            <section id={s.id} className="section" key={s.id}>
              <div className="container">
                <h2>{s.title}</h2>
                <p>{renderCopy(s.body)}</p>
                {(s.items ?? []).length > 0 ? (
                  <div className="items-grid">
                    {s.items!.map((item) => (
                      <div key={item.title} className="builder-item">
                        <h3>{item.title}</h3>
                        <p>{renderCopy(item.body)}</p>
                      </div>
                    ))}
                  </div>
                ) : null}
                <figure className="anatomy-figure">
                  <AnatomySvg />
                  <figcaption>One link holds it all: the photo, the story, the candle wall and the guestbook.</figcaption>
                </figure>
              </div>
            </section>
          ) : s.id === "candle-ritual" ? (
            <section id={s.id} className="section alt" key={s.id}>
              <div className="container">
                <h2>{s.title}</h2>
                <p>{renderCopy(s.body)}</p>
                <div className="tool-card">
                  <CandleToolWithWall strings={t} />
                </div>
              </div>
            </section>
          ) : s.id === "why-us" ? (
            <section id={s.id} className="section" key={s.id}>
              <div className="container">
                <h2>{s.title}</h2>
                <p>{renderCopy(s.body)}</p>
                {(s.items ?? []).length > 0 ? (
                  <div className="items-grid">
                    {s.items!.map((item) => (
                      <div key={item.title}>
                        <h3>{item.title}</h3>
                        <p>{renderCopy(item.body)}</p>
                      </div>
                    ))}
                  </div>
                ) : null}
                <div className="tool-card">
                  <h3>{t.obituaryWriterTitle}</h3>
                  <ObituaryWriter strings={t} />
                </div>
              </div>
            </section>
          ) : (
            <GenericSection key={s.id} s={s} className={sections.indexOf(s) % 2 === 1 ? "section alt" : "section"} />
          ),
        )}
        <section id="start" className="section">
          <div className="container">
            <h2>{sections.find((s) => s.id === "start")?.title}</h2>
            <p>{renderCopy(sections.find((s) => s.id === "start")?.body ?? "")}</p>
            <div className="tool-card">
              <h3>{t.guestbookTitle}</h3>
              <CondolenceForm strings={t} />
            </div>
            <div className="tool-card">
              <h3>{t.contactFormTitle}</h3>
              <ContactForm strings={t} />
            </div>
            <p style={{ marginTop: 28 }}>
              <a className="btn btn-primary" href="#memorial-builder">
                {content.ctas?.[0]?.label }
              </a>
            </p>
          </div>
        </section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
