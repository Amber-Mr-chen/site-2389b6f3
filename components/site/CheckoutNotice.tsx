"use client";
// A human-readable notice when a checkout could not be opened (the payment
// provider is not connected yet). Never raw JSON, never an error dump.
import { useEffect, useState } from "react";

export default function CheckoutNotice() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (p.get("checkout") === "unavailable") setShow(true);
  }, []);
  if (!show) return null;
  return (
    <div className="notice notice-warn" role="status">
      <p>
        We couldn&apos;t open checkout — the payment provider isn&apos;t connected for this
        site yet. Nothing was charged. Please try again later.
      </p>
    </div>
  );
}
