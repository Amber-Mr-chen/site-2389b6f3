import Link from "next/link";
import { paragraphs, renderCopy } from "@/lib/md-inline";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, PageSection } from "@/lib/content";

// Shared reader for the four policy pages (privacy, terms, cookies, refunds).
// One reading column, sections in the approved order, no chrome beyond the
// question list and one quiet way back into the tool at the end.
export function LegalDoc({ content }: { content: PageContent }) {
  const t = uiStringsFor("en");
  return (
    <div className="doc">
      <header className="doc-hero">
        <div className="container">
          <h1>{content.h1 ?? content.title}</h1>
          {content.heroText ? <p className="doc-lead">{content.heroText}</p> : null}
        </div>
      </header>
      <div className="doc-body">
        {content.sections.map((s: PageSection) => (
          <section key={s.id} id={s.id} className="doc-section">
            <h2>{s.title}</h2>
            {s.body ? (
              <div className="prose">
                {paragraphs(s.body).map((p, i) => (
                  <p key={i}>{renderCopy(p)}</p>
                ))}
              </div>
            ) : null}
            {s.items?.length ? (
              <div className="doc-items">
                {s.items.map((item) => (
                  <div className="quiet-card" key={item.title}>
                    <h3>{item.title}</h3>
                    <div className="prose">
                      {paragraphs(item.body).map((p, i) => (
                        <p key={i}>{renderCopy(p)}</p>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
            {s.steps?.length ? (
              <ol className="doc-steps">
                {s.steps.map((st) => (
                  <li key={st.title}>
                    <strong>{st.title}</strong>
                    <span>{renderCopy(st.body)}</span>
                  </li>
                ))}
              </ol>
            ) : null}
            {s.table ? (
              <div className="table-scroll">
                <table>
                  {s.table.caption ? <caption>{s.table.caption}</caption> : null}
                  <thead>
                    <tr>
                      {s.table.columns.map((c) => (
                        <th scope="col" key={c}>
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {s.table.rows.map((row) => (
                      <tr key={row.cells[0]}>
                        {row.cells.map((cell, i) =>
                          i === 0 ? <th scope="row" key={i}>{cell}</th> : <td key={i}>{cell}</td>,
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </section>
        ))}
        {content.faq?.length ? (
          <section id="questions" className="doc-section">
            <h2>{t.legalFaqHeading}</h2>
            <dl className="faq">
              {content.faq.map((q) => (
                <div key={q.question} className="faq-item">
                  <dt>{q.question}</dt>
                  <dd>{renderCopy(q.answer)}</dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}
        <p className="doc-closing">
          <Link href="/">{t.legalBackCta}</Link>
        </p>
      </div>
    </div>
  );
}
