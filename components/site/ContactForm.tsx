"use client";

// The contact form. Posts to the site's own Worker (/api/_site/contact), which
// stores the message in D1; the status line reports whether it was stored.
import { useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";

export default function ContactForm({ strings }: { strings: UiStrings }) {
  const t = strings;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state === "sending") return;
    setState("sending");
    try {
      const res = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ path: "/contact/", name, email, message }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setState("sent");
      setMessage("");
    } catch {
      setState("failed");
    }
  }

  return (
    <form className="tool-card contact-form" data-capability="contact-message" data-operation="tool-spec" data-shipsite-contact onSubmit={submit}>
      <div className="tool-fields">
        <div className="field">
          <label className="field-label" htmlFor="contact-name">
            {t.contactNameLabel}
          </label>
          <input className="input" id="contact-name" name="name" data-tool-input="name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder={t.contactNamePlaceholder} autoComplete="name" />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="contact-email">
            {t.contactEmailLabel}
          </label>
          <input className="input" id="contact-email" name="email" data-tool-input="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t.contactEmailPlaceholder} autoComplete="email" />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="contact-message">
            {t.contactMessageLabel}
          </label>
          <textarea className="input draft-editor" id="contact-message" name="message" data-tool-input="message" required rows={6} value={message} onChange={(e) => setMessage(e.target.value)} />
        </div>
      </div>
      <div className="capability-actions">
        <button
          type="button"
          className="btn btn-secondary"
          data-shipsite-example
          onClick={() => {
            setName("Kate Morrow");
            setEmail("kate.morrow@example.org");
            setMessage("A question about a memorial page I published for my mother.");
          }}
        >
          {t.exampleLoad}
        </button>
        <p className="example-credit" data-shipsite-example-credit>{t.exampleCredit}</p>
        <button className="btn btn-primary primary btn-block" type="submit" aria-busy={state === "sending"} disabled={state === "sending"}>
          {state === "sending" ? t.contactSending : t.contactSend}
        </button>
      </div>
      <p className="contact-status" data-shipsite-status data-tool-output="contact-status" role="status" aria-live="polite">
        {state === "sent" ? t.contactSent : state === "failed" ? t.contactFailed : ""}
      </p>
    </form>
  );
}
