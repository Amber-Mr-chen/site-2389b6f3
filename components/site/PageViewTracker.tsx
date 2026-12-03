"use client";

import { useEffect } from "react";
import { trackPageView } from "@/lib/events";

export function PageViewTracker({ route }: { route: string }) {
  useEffect(() => {
    trackPageView(route);
  }, [route]);
  return null;
}
