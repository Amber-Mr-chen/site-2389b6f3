// Renderers for the approved copy's recurring shapes: an image with its
// caption and credit, a record table, a card grid, a numbered step list. Each
// page composes its own sections from these; no page skeleton lives here.
import type { ReactNode } from "react";
import type { PageImage, PageSection, PageTable } from "@/lib/content";
import { Cards, Points, Section } from "@/components/Layout";
import { Rich, withLinks } from "./parts";
import { imageSize } from "@/lib/image-sizes";

/** A picture as evidence: the frame, its caption and, when the copy carries one, its credit line. */
export function Figure({ image, className }: { image: PageImage; className?: string }) {
  return (
    <figure className={className}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image.src} alt={image.alt} width={imageSize(image.src).width} height={imageSize(image.src).height} loading="lazy" />
      {image.caption ? <figcaption>{withLinks(image.caption)}</figcaption> : null}
    </figure>
  );
}

/** A record table the copy carries: columns across, the row's first cell its label, the check date beside it. */
export function RecordTable({ table }: { table: PageTable }) {
  return (
    <div className="table-wrap">
      <table>
        {table.caption ? <caption>{table.caption}</caption> : null}
        <thead>
          <tr>
            <th scope="col">{table.columns[0]}</th>
            {table.columns.slice(1).map((col) => (
              <th key={col} scope="col">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, i) => (
            <tr key={i}>
              <th scope="row">{row.cells[0]}</th>
              {table.columns.slice(1).map((_, j) => (
                <td key={j} data-column={table.columns[j + 1]}>{row.cells[j + 1] ?? "—"}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {table.lastCheckedAt ? (
        <p className="table-note">
          Checked <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time>.
        </p>
      ) : null}
    </div>
  );
}

/** The section's items as the system's card grid. */
export function ItemCards({ items }: { items: NonNullable<PageSection["items"]> }) {
  return (
    <Cards>
      {items.map((item) => (
        <div key={item.title} className="card">
          <h3>{item.title}</h3>
          <Rich text={item.body} />
        </div>
      ))}
    </Cards>
  );
}

/** The section's numbered steps, each with its own picture when the copy carries one. */
export function StepsList({ steps }: { steps: NonNullable<PageSection["steps"]> }) {
  return (
    <ol className="steps">
      {steps.map((step) => (
        <li key={step.title} className="step">
          <div>
            <h3>{step.title}</h3>
            <Rich text={step.body} />
          </div>
          {step.image ? <Figure image={step.image} /> : null}
        </li>
      ))}
    </ol>
  );
}

/**
 * One approved section of a content page, rendered in the copy's own order by
 * its shape: prose, items as cards, steps as a numbered list, a table, a
 * picture. The page supplies the shell; this supplies the body.
 */
export function ContentSection({ s, children }: { s: PageSection; children?: ReactNode }) {
  const body = (
    <>
      <Rich text={s.body} />
      {s.image ? <Figure image={s.image} /> : null}
      {s.items?.length ? <Points items={s.items.map((item) => ({ key: item.title, title: item.title, text: <Rich text={item.body} /> }))} /> : null}
      {s.steps?.length ? <StepsList steps={s.steps} /> : null}
      {s.table ? <RecordTable table={s.table} /> : null}
      {children}
    </>
  );
  return (
    <Section id={s.id} title={s.title} band>
      {body}
    </Section>
  );
}
