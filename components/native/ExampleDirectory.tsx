"use client";

import { useState } from "react";

// /examples/ is a directory a visitor scans for the person closest to theirs:
// a parent, a partner, a pet — one live /m/ page per kind, all worked examples
// with fictional details the site wrote itself.
type Entry = {
  slug: string;
  monogram: string;
  name: string;
  dates: string;
  kind: "Parent" | "Partner" | "Pet";
  quote: string;
  note: string;
};

const ENTRIES: Entry[] = [
  {
    slug: "/m/margaret-ellis/",
    monogram: "ME",
    name: "Margaret Anne Ellis",
    dates: "2 April 1941 – 30 November 2024",
    kind: "Parent",
    quote: "“Taught primary school in the same classroom for thirty-one years…”",
    note: "A real page — candles, guestbook and her story, live now",
  },
  {
    slug: "/m/peter-lawton/",
    monogram: "PL",
    name: "Peter James Lawton",
    dates: "12 June 1954 – 8 September 2025",
    kind: "Partner",
    quote: "“Ran the boatyard on the Ouse for thirty years — anything brought in broken left working…”",
    note: "A page for the person a family grew around, live now",
  },
  {
    slug: "/m/barney/",
    monogram: "B",
    name: "Barney",
    dates: "March 2008 – October 2024",
    kind: "Pet",
    quote: "“Met the school bus at the end of the drive every afternoon for eleven years…”",
    note: "A page for the one who never missed a day, live now",
  },
];

const KINDS = ["All examples", "Parent", "Partner", "Pet"] as const;

export function ExampleDirectory() {
  const [kind, setKind] = useState<(typeof KINDS)[number]>("All examples");
  const shown = ENTRIES.filter((e) => kind === "All examples" || e.kind === kind);
  return (
    <div className="example-directory">
      <div className="filter-chips" role="group" aria-label="Filter the examples by who they remember">
        {KINDS.map((k) => (
          <button
            key={k}
            type="button"
            className={`filter-chip${kind === k ? " is-on" : ""}`}
            aria-pressed={kind === k}
            onClick={() => setKind(k)}
          >
            {k}
          </button>
        ))}
      </div>
      <div className="example-grid">
        {shown.map((e) => (
          <a key={e.slug} className="example-preview" href={e.slug}>
            <span className="person-chip">{e.kind}</span>
            <span className="preview-monogram" aria-hidden="true">
              {e.monogram}
            </span>
            <span className="preview-name">{e.name}</span>
            <span className="preview-dates">{e.dates}</span>
            <span className="preview-story">{e.quote}</span>
            <span className="preview-stats">{e.note}</span>
            <span className="preview-open">Open the example page</span>
          </a>
        ))}
      </div>
    </div>
  );
}
