"use client";
import { useEffect } from "react";
import { count } from "../../lib/public-count";

export default function FunnelEvents() {
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          io.unobserve(entry.target);
          count("paywall_shown");
        }
      },
      { threshold: 0.25 }
    );

    const scan = (node: Node) => {
      if (node.nodeType !== 1) return;
      const el = node as Element;
      if (el.hasAttribute("data-shipsite-paywall")) io.observe(el);
      el.querySelectorAll?.("[data-shipsite-paywall]").forEach((child) => io.observe(child));
    };
    scan(document.body);
    const mo = new MutationObserver((mutations) => {
      for (const mu of mutations) mu.addedNodes.forEach(scan);
    });
    mo.observe(document.body, { childList: true, subtree: true });

    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      const el = target?.closest?.("[data-shipsite-cta]");
      if (!el) return;
      count("cta_click");
    };
    document.addEventListener("click", onClick, true);

    return () => {
      io.disconnect();
      mo.disconnect();
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  return null;
}
