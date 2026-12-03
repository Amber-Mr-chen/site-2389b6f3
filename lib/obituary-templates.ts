// Free obituary drafts, written on the visitor's device from their answers.
// The templates weave only the facts the visitor gave into flowing prose —
// they never invent biographical details. Three styles, one family of shapes.

export type ObitAnswers = {
  name: string;
  years?: string;
  hometown?: string;
  family?: string;
  work?: string;
  memories?: string;
};

export type ObitStyle = "traditional" | "warm" | "celebration";

function trimDot(s: string): string {
  const t = s.trim();
  return t.endsWith(".") ? t.slice(0, -1) : t;
}

function headline(a: ObitAnswers): string {
  const years = a.years?.trim();
  return years ? `${a.name.trim().toUpperCase()}, ${years.toUpperCase()}` : a.name.trim().toUpperCase();
}

export function writeObituary(a: ObitAnswers, style: ObitStyle): string {
  const name = a.name.trim() || "your person";
  const years = a.years?.trim() ?? "";
  const where = a.hometown?.trim() ?? "";
  const work = a.work?.trim() ?? "";
  const family = a.family?.trim() ?? "";
  const memories = a.memories?.trim() ?? "";

  const paras: string[] = [];

  if (style === "traditional") {
    let p1 = `It is with sadness that we record the death of ${name}`;
    if (years) p1 += ` (${years})`;
    if (where) p1 += `, of ${where}`;
    p1 += ".";
    paras.push(p1);
    if (work) paras.push(`${trimDot(work)}.`);
    if (memories) paras.push(`${trimDot(memories)}.`);
    paras.push(
      family
        ? `${name} will be deeply missed by ${trimDot(family)}.`
        : `${name} will be deeply missed by everyone whose life they touched.`,
    );
    paras.push(
      `Messages of condolence for the family may be left on ${name}'s memorial page.`,
    );
  } else if (style === "warm") {
    let p1 = `${name}`;
    if (years) p1 += `, ${years}`;
    p1 += " has died.";
    if (where) p1 += ` Home was ${where}, and it is there the family feels the quiet most.`;
    paras.push(p1);
    let p2 = "";
    if (work) p2 += `${trimDot(work)}. `;
    if (memories) p2 += `${trimDot(memories)}.`;
    if (p2.trim()) paras.push(p2.trim());
    paras.push(
      family
        ? `${name} is survived by ${trimDot(family)}.`
        : `${name} is survived by a wide circle of family, friends and neighbours.`,
    );
    paras.push(
      `A memorial page for ${name} holds the full story and a guestbook where you can leave a message for the family.`,
    );
  } else {
    let p1 = `A life to celebrate: ${name}`;
    if (years) p1 += `, ${years}`;
    if (where) p1 += `, at home in ${where}`;
    p1 += ".";
    paras.push(p1);
    let p2 = "";
    if (work) p2 += `${trimDot(work)}. `;
    if (memories) p2 += `${trimDot(memories)}.`;
    if (p2.trim()) paras.push(p2.trim());
    paras.push(
      family
        ? `${name} leaves ${trimDot(family)}, and everyone who shared the everyday moments.`
        : `${name} leaves everyone who shared the everyday moments.`,
    );
    paras.push(
      `Instead of flowers, the family invites you to share a memory of ${name} on the memorial page.`,
    );
  }

  return [headline(a), "", ...paras].join("\n\n");
}

export function slugifyName(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "obituary"
  );
}
