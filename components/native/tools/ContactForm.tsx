"use client";

import { useRef, useState } from "react";
import { uiStringsFor } from "@/lib/ui-strings";
import { attemptId, track } from "@/lib/events";

type S = ReturnType<typeof uiStringsFor>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ContactForm({ strings: t }: { strings: S }) {
  const [fromName, setFromName] = useState("");
  const [fromEmail, setFromEmail] = useState("");
  const [topic, setTopic] = useState("memorial");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "working" | "sent" | "error">("idle");
  const [error, setError] = useState("");
  // Tool events: one task_start per send attempt (later ones retry), one
  // task_complete per message sent once, through the site's one event helper.
  const startsRef = useRef(0);
  const completedRef = useRef(false);

  // A reply address on an example.com-style sample domain can never receive
  // the owner's answer, so it is refused before "sent" is ever shown — the
  // server refuses it too.
  const SAMPLE_DOMAIN_RE =
    /(^|\.)(example\.(com|org|net|edu)|example|test|invalid|localhost|mailinator\.com|yopmail\.com|guerrillamail\.(com|net|org)|10minutemail\.com|trashmail\.com|sharklasers\.com|temp-mail\.org|dispostable\.com|maildrop\.cc|getnada\.com|sample\.com|domain\.com|yourdomain\.com)$/i;
  const emailDomain = fromEmail.trim().split("@")[1] || "";
  const emailOk = EMAIL_RE.test(fromEmail.trim()) && !SAMPLE_DOMAIN_RE.test(emailDomain);
  const ready = emailOk && message.trim() !== "" && fromName.trim() !== "";

  // The worked example: valid from the first click.
  function loadSample() {
    setFromName("Sam");
    setFromEmail("sam.dover.1962@gmail.com");
    setTopic("memorial");
    setMessage("How do I change the photo on our page?");
  }

  async function send() {
    if (!emailOk) {
      setStatus("error");
      setError(SAMPLE_DOMAIN_RE.test(emailDomain) ? t.ctErrorSampleDomain : t.ctErrorEmail);
      return;
    }
    if (fromName.trim() === "" || message.trim() === "") {
      setStatus("error");
      setError(t.ctErrorFields);
      return;
    }
    const attempt = attemptId();
    track("task_start", { tool: "contact-message", attempt_id: attempt, retry: startsRef.current++ > 0 });
    setStatus("working");
    setError("");
    try {
      const res = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          from_name: fromName.trim(),
          email: fromEmail.trim(),
          topic,
          message: message.trim(),
          page_path: window.location.pathname,
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setStatus("sent");
      // Clear the sender's details: the form goes back to blank, so the
      // next message never goes out under a previous visitor's address.
      setFromName("");
      setFromEmail("");
      setMessage("");
      track("contact_sent", { attempt_id: attempt, topic });
      track("tool_job", { tool: "contact-message", attempt_id: attempt, ok: true });
      if (!completedRef.current) {
        completedRef.current = true;
        track("task_complete", { tool: "contact-message", attempt_id: attempt });
      }
    } catch {
      track("task_error", { tool: "contact-message", attempt_id: attempt });
      setStatus("error");
      setError(t.ctStatusError);
    }
  }

  const state =
    status === "sent" ? "success" : status === "error" ? "error" : status === "working" ? "working" : "idle";

  const statusLine =
    status === "sent"
      ? t.ctStatusSent
      : status === "error"
        ? error
        : status === "working"
          ? t.ctSubmitWorking
          : t.ctStatusIdle;

  return (
    <form
      id="contact-form"
      className="tool-card contact-form"
      data-shipsite-contact
      data-capability="contact-message"
      data-operation="tool-spec"
      data-state={state}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
    >
      <h2 className="tool-title">{t.ctLegend}</h2>

      <div className="example-row">
        <button type="button" className="btn btn-secondary btn-small" data-shipsite-example onClick={loadSample}>
          {t.ctExampleLoad}
        </button>
        <span className="example-credit" data-shipsite-example-credit>{t.ctExampleCredit}</span>
      </div>

      <div className="tool-fields">
        <div className="field">
          <label htmlFor="ct-name">{t.ctNameLabel}</label>
          <input
            id="ct-name"
            name="from-name"
            data-tool-input="from-name"
            value={fromName}
            onChange={(e) => setFromName(e.target.value)}
            autoComplete="name"
          />
        </div>
        <div className="field">
          <label htmlFor="ct-email">{t.ctEmailLabel}</label>
          <input
            id="ct-email"
            name="email"
            type="email"
            data-tool-input="from-email"
            value={fromEmail}
            onChange={(e) => setFromEmail(e.target.value)}
            autoComplete="email"
          />
        </div>
        <div className="field field-wide">
          <label htmlFor="ct-topic">{t.ctTopicLabel}</label>
          <select
            id="ct-topic"
            name="topic"
            data-tool-input="topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          >
            <option value="memorial">{t.ctTopicMemorial}</option>
            <option value="obituary">{t.ctTopicObituary}</option>
            <option value="billing">{t.ctTopicBilling}</option>
            <option value="privacy">{t.ctTopicPrivacy}</option>
          </select>
        </div>
        <div className="field field-wide">
          <label htmlFor="ct-message">{t.ctMessageLabel}</label>
          <textarea
            id="ct-message"
            name="message"
            data-tool-input="message-body"
            rows={5}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </div>
      </div>

      <div className="capability-actions">
        <button
          type="submit"
          data-jtbd-action="send-message"
          className={`btn btn-primary btn-publish${ready ? "" : " is-notready"}`}
          aria-disabled={ready ? undefined : "true"}
        >
          {status === "working" ? t.ctSubmitWorking : ready ? t.ctSubmit : t.ctSubmitNeedFields}
        </button>
      </div>

      <p
        className="tool-result contact-status"
        data-shipsite-status
        data-tool-output
        role="status"
        aria-live="polite"
      >
        {statusLine}
      </p>
    </form>
  );
}
