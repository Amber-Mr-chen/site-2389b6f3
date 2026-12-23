"use client";
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { count, publicPage } from '@/lib/public-count';
import { privacySignal, mayReport, allowMeasurement } from '@/lib/shipsite-events';
import mode, { firstPartyOnly } from '@/lib/shipsite-measure-mode';
import config from '@/lib/site-config.json';

const key = 'everlight.analytics.v1';
function choice() {
  try { return localStorage.getItem(key); } catch { return null; }
}
async function clearStats() {
  // Remove legacy identifiers even when session measurement is disabled.
  try {
    sessionStorage.removeItem('shipsite_sid');
    sessionStorage.removeItem('shipsite_synth_links');
  } catch { /* Session storage may be unavailable independently of cookies. */ }
  try {
    const store = window.cookieStore;
    if (!store) return;
    const site = config.analyticsTags.plausible.domain;
    const domains: (string | null)[] = [null, location.hostname];
    if (location.hostname.endsWith(`.${site}`)) domains.push(site);
    for (const item of await store.getAll()) {
      const { name } = item;
      if (!name || !/^(?:_ga(?:_.+)?|_gid|_gat(?:_.+)?|_clck|_clsk|_gcl_\w+)$/.test(name)) continue;
      // Some browsers expose a more specific path than lib.dom declares.
      const path = 'path' in item && typeof item.path === 'string' && item.path ? item.path : '/';
      await Promise.allSettled(domains.map(domain => store.delete({ name, domain, path })));
    }
  } catch { /* Browser settings may restrict cookie management. */ }
}
function optionalView(path: string) {
  const { ga4, plausible } = config.analyticsTags;
  if (firstPartyOnly || process.env.NEXT_PUBLIC_BUILD_ENV !== 'production' ||
      location.origin !== `https://${plausible.domain}` || !mayReport()) return;
  const controller = new AbortController();
  void fetch(new URL('/api/event', plausible.src), {
    method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', signal: controller.signal,
    headers: {'Content-Type':'text/plain'},
    body: JSON.stringify({name:'pageview', domain:plausible.domain, url:`https://${plausible.domain}${path}`, referrer:null})
  }).catch(() => {});
  // An opaque document cannot read the site's DOM or cookies.
  const frame = document.createElement('iframe');
  frame.hidden = true;
  frame.title = 'Optional page statistics';
  frame.sandbox.add('allow-scripts');
  frame.referrerPolicy = 'no-referrer';
  frame.src = '/statistics.html#' + encodeURIComponent(ga4) + ':' + path.slice(1,-1);
  document.body.append(frame);
  return () => { controller.abort(); frame.remove(); };
}
export default function PrivacyChoices() {
  const pathname = usePathname();
  const [value, setValue] = useState<string | null>(null);
  const [signal, setSignal] = useState(false);
  useEffect(() => {
    const update = () => {
      const v = choice();
      setValue(v);
      setSignal(privacySignal());
      if (v !== 'yes' || privacySignal()) clearStats();
    };
    update();
    window.addEventListener('storage', update);
    window.addEventListener('pageshow', update);
    return () => { window.removeEventListener('storage', update); window.removeEventListener('pageshow', update); };
  }, []);
  useEffect(() => {
    if (mode === 'aggregate') count('page_view');
  }, [pathname]);
  useEffect(() => {
    const path = publicPage();
    if (!path || value !== 'yes' || signal || privacySignal()) return;
    if (mode === 'session') allowMeasurement(true);
    const stop = optionalView(path);
    const end = () => { stop?.(); allowMeasurement(false); };
    window.addEventListener('pagehide', end);
    window.addEventListener('hashchange', end);
    return () => { end(); window.removeEventListener('pagehide', end); window.removeEventListener('hashchange', end); };
  }, [pathname, signal, value]);
  async function save(next: string) {
    try { localStorage.setItem(key, next); } catch { setValue('blocked'); clearStats(); return; }
    setValue(next);
    if (next === 'no') {
      allowMeasurement(false);
      await clearStats();
      if (value === 'yes') location.reload();
    }
  }
  return <details>
    <summary>Privacy choices</summary>
    <p>Optional analytics: {signal ? 'off by browser privacy signal' : value === 'yes' ? 'allowed' : value === 'blocked' ? 'off (storage unavailable)' : 'off'}. Google Analytics and Plausible can count visits on selected public pages. No session replay. All features work without them.</p>
    <p>{mode === 'aggregate' ? 'Basic counts do not link visits.' : 'Session measurement requires permission.'} <a href="/cookies/">Cookie policy</a></p>
    <button className="btn" type="button" disabled={signal} onClick={() => save('yes')}>Allow analytics</button>{' '}
    <button className="btn" type="button" onClick={() => save('no')}>{value === 'yes' ? 'Withdraw consent and reload' : 'Reject analytics'}</button>
  </details>;
}
