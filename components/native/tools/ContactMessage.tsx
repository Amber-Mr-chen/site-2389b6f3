"use client";

// The contact form: the site's own Worker keeps the message in D1 and the
// status line reports it. Labels come from lib/ui-strings via props — this
// file never imports lib/site-config.

import { useRef, useState } from "react";

type Strings = {
  contactNameLabel: string;
  contactNamePlaceholder: string;
  contactEmailLabel: string;
  contactEmailPlaceholder: string;
  contactMessageLabel: string;
  contactSend: string;
  contactSending: string;
  contactSent: string;
  contactFailed: string;
  contactMessageRequired: string;
};

export default function ContactMessage({ t, id }: { t: Strings; id: string }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const messageRef = useRef<HTMLTextAreaElement | null>(null);

  const send = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!message.trim()) {
      setError(t.contactMessageRequired);
      messageRef.current?.focus();
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), message: message.trim(), path: window.location.pathname }),
      });
      if (!res.ok) throw new Error("send_failed");
      setSent(true);
    } catch {
      setSent(false);
      setError(t.contactFailed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="tool-card contact-card" id={id} data-tool="contact-message" aria-label={t.contactMessageLabel}>
      <form data-shipsite-contact data-capability="contact-message" data-operation="tool-spec" onSubmit={send}>
        <div className="tool-frame two">
          <div className="field">
            <label className="field-label" htmlFor={`${id}-name`}>{t.contactNameLabel}</label>
            <input id={`${id}-name`} type="text" name="name" data-tool-input="name" value={name} placeholder={t.contactNamePlaceholder} autoComplete="name" onChange={(event) => setName(event.target.value)} />
          </div>
          <div className="field">
            <label className="field-label" htmlFor={`${id}-email`}>{t.contactEmailLabel}</label>
            <input id={`${id}-email`} type="email" name="email" data-tool-input="email" value={email} placeholder={t.contactEmailPlaceholder} autoComplete="email" required onChange={(event) => setEmail(event.target.value)} />
          </div>
        </div>
        <div className="field">
          <label className="field-label" htmlFor={`${id}-message`}>{t.contactMessageLabel}</label>
          <textarea
            ref={messageRef}
            id={`${id}-message`}
            name="message"
            data-tool-input="message"
            value={message}
            rows={4}
            required
            onChange={(event) => setMessage(event.target.value)}
          />
        </div>
        {error ? <p className="field-error" role="alert">{error}</p> : null}
        {sent ? null : (
          <p style={{ marginTop: "1rem" }}>
            <button type="submit" className="btn btn-primary" aria-busy={busy ? "true" : undefined}>
              {busy ? t.contactSending : t.contactSend}
            </button>
          </p>
        )}
        <p data-shipsite-status role="status" aria-live="polite" className={sent ? "status-line ok" : "status-line"}>
          {sent ? t.contactSent : ""}
        </p>
      </form>
    </section>
  );
}
