import type { PageSection } from "@/lib/content";
import { paragraphs, renderCopy } from "@/lib/md-inline";
import { SectionIcon } from "./SectionIcon";

/**
 * Fallback renderer for a content section with no page-specific layout:
 * prose first, then items as quiet cards, steps as a numbered list, a table
 * if the section carries one. Pages dispatch to their own layouts by id but
 * always map over content.sections in the array's order, so a section the
 * owner adds or reorders in the Studio still renders, in place.
 */
export function GenericSection({
  s,
  className = "section",
}: {
  s: PageSection;
  className?: string;
}) {
  const rows = s.table?.rows ?? [];
  return (
    <section id={s.id} className={className}>
      <div className="container">
        <h2>{s.title}</h2>
        {s.body
          ? paragraphs(s.body).map((p, i) => (
              <p key={i} className={i === 0 ? "section-lede" : undefined}>
                {renderCopy(p)}
              </p>
            ))
          : null}
        {s.items?.length ? (
          <ul className="quiet-list">
            {s.items?.map((it) => (
              <li key={it.title} className="quiet-card">
                <SectionIcon title={it.title} />
                <h3>{it.title}</h3>
                <p>{renderCopy(it.body)}</p>
              </li>
            ))}
          </ul>
        ) : null}
        {s.steps?.length ? (
          <ol className="steps-list">
            {s.steps.map((st, i) => (
              <li key={st.title} className="step-item">
                <span className="step-num" aria-hidden="true">
                  {i + 1}
                </span>
                <div>
                  <div className="step-head">
                    <SectionIcon title={st.title} />
                    <h3>{st.title}</h3>
                  </div>
                  <p>{renderCopy(st.body)}</p>
                </div>
              </li>
            ))}
          </ol>
        ) : null}
        {rows.length ? (
          <div className="table-scroll">
            <table>
              <caption className="visually-hidden">
                {s.table?.caption ?? s.title}
              </caption>
              {s.table?.columns?.length ? (
                <thead>
                  <tr>
                    <th scope="col" aria-label="Feature" />
                    {s.table.columns.map((col) => (
                      <th key={col} scope="col">{col}</th>
                    ))}
                  </tr>
                </thead>
              ) : null}
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i}>
                    {(row.cells ?? []).map((c, j) =>
                      j === 0 ? (
                        <th key={j} scope="row">
                          {c}
                        </th>
                      ) : (
                        <td key={j}>{c}</td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </section>
  );
}
