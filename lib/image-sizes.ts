// Intrinsic sizes of the site's own images (public/images/*).
// Used to give <img> width/height attributes so the browser reserves the
// right space before the file loads (prevents layout shift / CLS).
const SIZES: Record<string, { width: number; height: number }> = {
  "/images/candle-hero.png": { width: 1880, height: 1253 },
  "/images/example-candles.png": { width: 867, height: 1300 },
  "/images/family-gathering.png": { width: 867, height: 1300 },
  "/images/remembrance-table.png": { width: 1880, height: 1253 },
  "/images/votive-wall.png": { width: 1734, height: 1300 },
  "/images/writing-letter.png": { width: 1880, height: 1253 },
};

export function imageSize(src: string): { width: number; height: number } {
  return SIZES[src] ?? { width: 1200, height: 800 };
}
