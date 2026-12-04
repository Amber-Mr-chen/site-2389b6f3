"use client";

import { useEffect, useRef } from "react";

/**
 * A live canvas flame for the candle wall and the candle tool's stage.
 *
 * One shared requestAnimationFrame loop drives every flame on the page: each
 * flame registers itself, an IntersectionObserver marks the off-screen ones
 * (the loop skips them) and document visibilitychange pauses the whole loop.
 * Under prefers-reduced-motion no loop ever starts — one static frame is
 * drawn and the SVG fallback sits beside it in the DOM either way.
 */

type Entry = { cv: HTMLCanvasElement; phase: number; visible: boolean };

const entries = new Set<Entry>();
let raf = 0;
let io: IntersectionObserver | null = null;

function reducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function draw(e: Entry, t: number, animate: boolean) {
  const ctx = e.cv.getContext("2d");
  if (!ctx) return;
  const w = e.cv.width;
  const h = e.cv.height;
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2;
  const yBase = h * 0.74;
  const flick = animate ? 0.5 + 0.5 * Math.sin(t * 6.1 + e.phase * 3) : 0.55;
  const sway = animate ? Math.sin(t * 2.2 + e.phase) : 0;

  // soft glow around the flame, elliptical so it fades out before the canvas edges
  const glowR = h * (0.85 + 0.08 * flick);
  ctx.save();
  ctx.translate(cx, yBase - h * 0.2);
  ctx.scale(0.52, 1);
  const g = ctx.createRadialGradient(0, 0, 1, 0, 0, glowR);
  g.addColorStop(0, `rgba(226,163,92,${0.28 + 0.12 * flick})`);
  g.addColorStop(1, "rgba(226,163,92,0)");
  ctx.fillStyle = g;
  ctx.fillRect(-cx / 0.52, -(yBase - h * 0.2), w / 0.52, h);
  ctx.restore();

  // flame body, gently swaying and breathing
  const hh = h * (0.58 + (animate ? 0.05 * Math.sin(t * 7.3 + e.phase * 2) : 0));
  const fw = h * 0.19;
  const s = sway * fw * 0.4;
  const yTip = yBase - hh;
  ctx.beginPath();
  ctx.moveTo(cx, yBase);
  ctx.bezierCurveTo(cx - fw, yBase - hh * 0.32, cx - fw * 0.6 + s, yTip + hh * 0.22, cx + s * 1.8, yTip);
  ctx.bezierCurveTo(cx + fw * 0.6 + s, yTip + hh * 0.22, cx + fw, yBase - hh * 0.32, cx, yBase);
  ctx.closePath();
  const og = ctx.createLinearGradient(0, yTip, 0, yBase);
  og.addColorStop(0, "rgba(255,201,120,0.95)");
  og.addColorStop(1, "rgba(226,163,92,0.88)");
  ctx.fillStyle = og;
  ctx.fill();

  // brighter inner core
  const ch = hh * 0.52;
  const cw = fw * 0.5;
  ctx.beginPath();
  ctx.moveTo(cx, yBase);
  ctx.bezierCurveTo(cx - cw, yBase - ch * 0.4, cx - cw * 0.5 + s * 0.6, yBase - ch, cx + s * 1.2, yBase - ch);
  ctx.bezierCurveTo(cx + cw * 0.5 + s * 0.6, yBase - ch, cx + cw, yBase - ch * 0.4, cx, yBase);
  ctx.closePath();
  ctx.fillStyle = "#f6d9a0";
  ctx.fill();

  // candle body beneath the flame
  const bw = h * 0.3;
  const bh = h - yBase - 1;
  if (bh > 2) {
    ctx.beginPath();
    ctx.roundRect(cx - bw / 2, yBase + 1, bw, bh, Math.min(4, bw / 3));
    ctx.fillStyle = "rgba(239,230,212,0.92)";
    ctx.fill();
    ctx.fillStyle = "#5c4a3a";
    ctx.fillRect(cx - w * 0.02, yBase - 2, w * 0.04, 4);
  }
}

function frame(now: number) {
  raf = 0;
  let any = false;
  entries.forEach((e) => {
    if (e.visible) {
      draw(e, now / 1000, true);
      any = true;
    }
  });
  if (any && !document.hidden) raf = requestAnimationFrame(frame);
}

function kick() {
  if (!raf && !document.hidden) raf = requestAnimationFrame(frame);
}

function stop() {
  if (raf) {
    cancelAnimationFrame(raf);
    raf = 0;
  }
}

function onVisibility() {
  if (document.hidden) stop();
  else kick();
}

export function Flame({ height = 34, className }: { height?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const entry: Entry = { cv, phase: Math.random() * Math.PI * 2, visible: true };
    entries.add(entry);
    if (reducedMotion()) {
      draw(entry, 1.7, false);
    } else {
      if (!io) {
        io = new IntersectionObserver(
          (seen) => {
            entries.forEach((e) => {
              seen.forEach((s) => {
                if (s.target === e.cv) e.visible = s.isIntersecting;
              });
            });
            kick();
          },
          { threshold: 0 },
        );
      }
      io.observe(cv);
      document.addEventListener("visibilitychange", onVisibility);
      kick();
    }
    return () => {
      entries.delete(entry);
      io?.unobserve(cv);
      document.removeEventListener("visibilitychange", onVisibility);
      if (entries.size === 0) {
        stop();
        io?.disconnect();
        io = null;
      }
    };
  }, [height]);

  const w = Math.max(12, Math.round(height * 0.72));

  return (
    <span className={`flame${className ? ` ${className}` : ""}`} data-flame="animated" aria-hidden="true">
      <canvas
        ref={ref}
        className="flame-canvas"
        width={w * 2}
        height={height * 2}
        style={{ width: w, height }}
      />
      {/* static fallback: the drawn candle, shown only under reduced motion */}
      <svg viewBox="0 0 24 32" width="22" height="30" aria-hidden="true" data-flame="static" className="flame-static candle-svg">
        <path
          className="flame-outer"
          d="M12 2.5 C15.6 6.8 17.2 9.5 17.2 12.2 A5.2 5.2 0 0 1 6.8 12.2 C6.8 9.5 8.4 6.8 12 2.5 Z"
          fill="var(--accent)"
        />
        <path
          className="flame-core"
          d="M12 7.6 C13.7 10 14.3 11.3 14.3 12.8 A2.3 2.3 0 0 1 9.7 12.8 C9.7 11.3 10.3 10 12 7.6 Z"
          fill="#f6d9a0"
        />
        <rect x="11.4" y="16.4" width="1.2" height="2.8" rx="0.6" fill="#5c4a3a" />
        <rect x="8" y="19.2" width="8" height="10.8" rx="2" fill="#efe6d4" />
        <rect x="8" y="19.2" width="8" height="2.6" rx="1.3" fill="#f8f1e2" />
      </svg>
    </span>
  );
}
