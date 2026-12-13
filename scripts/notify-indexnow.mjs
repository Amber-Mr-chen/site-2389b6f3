// Explicit post-release action only; never run during build or preview.
// Protocol: https://www.indexnow.org/documentation
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export function submissionUrl(origin, key) {
  const site = new URL(origin);
  if (site.protocol !== 'https:' || site.username || site.password || site.pathname !== '/' || site.search || site.hash) {
    throw new Error('IndexNow requires the public HTTPS origin only.');
  }
  if (!/^[a-zA-Z0-9-]{8,128}$/.test(key)) throw new Error('Invalid IndexNow key.');
  const url = new URL('https://api.indexnow.org/indexnow');
  url.searchParams.set('url', site.origin + '/');
  url.searchParams.set('key', key);
  // Our verification file is not named <key>.txt: tell the provider where it is.
  url.searchParams.set('keyLocation', site.origin + '/indexnow-key.txt');
  return url;
}

export async function notify(origin, fetcher = fetch) {
  const key = (await readFile(new URL('../public/indexnow-key.txt', import.meta.url), 'utf8')).trim();
  const url = submissionUrl(origin, key);
  const verification = await fetcher(url.searchParams.get('keyLocation'), { redirect: 'error', signal: AbortSignal.timeout(15000) });
  if (!verification.ok || (await verification.text()).trim() !== key) {
    throw new Error('Public IndexNow key verification failed; no submission sent.');
  }
  const response = await fetcher(url, { redirect: 'error', signal: AbortSignal.timeout(15000) });
  if (response.status === 200 || response.status === 202) {
    return { status: response.status, state: response.status === 202 ? 'accepted_pending_verification' : 'accepted', indexed: false };
  }
  throw new Error(`IndexNow HTTP ${response.status}; no automatic retry.${response.status === 429 ? ' Rate limited: wait for the next approved release.' : ''}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const origin = process.env.NEXT_PUBLIC_SITE_URL;
  if (!origin || process.argv[2] !== '--released-production') {
    console.error('After an approved production release only: set NEXT_PUBLIC_SITE_URL to the public origin and run node scripts/notify-indexnow.mjs --released-production');
    process.exitCode = 1;
  } else {
    try { console.log(JSON.stringify(await notify(origin))); }
    catch (error) { console.error(error.message); process.exitCode = 1; }
  }
}
