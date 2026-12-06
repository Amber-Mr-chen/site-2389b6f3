"use client";

// The checkout round trip's note. The Worker's checkout route and
// /api/pay/return send the buyer back to the page they paid from with a query
// mark — paid=1, status=pending, status=unknown or checkout=unavailable. This
// note is the page's answer: every checkout state is visible where the
// visitor already is, not only in the address bar.
import { useEffect, useState } from "react";

type CheckoutNoteProps = {
  /** The words after a completed purchase (?paid=1). "" hides the note. */
  paid: string;
  /** The words while the provider's confirmation is still outstanding. */
  pending: string;
  /** The words when the return's session matches no order. */
  unknown: string;
  /** The words when the Worker has no payment keys bound. */
  unavailable: string;
};

export function CheckoutNote(props: CheckoutNoteProps) {
  const [mark, setMark] = useState("");
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("paid") === "1" && props.paid) setMark("paid");
    else if (params.get("status") === "pending") setMark("pending");
    else if (params.get("status") === "unknown") setMark("unknown");
    else if (params.get("checkout") === "unavailable") setMark("unavailable");
  }, [props.paid, props.pending, props.unknown, props.unavailable]);
  if (!mark) return null;
  const words =
    mark === "paid" ? props.paid :
    mark === "pending" ? props.pending :
    mark === "unknown" ? props.unknown :
    props.unavailable;
  return <p className={`checkout-note is-${mark}`} role="status">{words}</p>;
}
