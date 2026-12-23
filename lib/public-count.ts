import { mayReport } from './shipsite-events';

// Only fixed public paths, never arbitrary URL components or event properties.
export function publicPage() {
  if (location.search || location.hash || document.querySelector('form,input,textarea,[contenteditable]')) return null;
  return ['/privacy/', '/cookies/', '/terms/', '/pricing/', '/about/'].find(path => location.pathname === path);
}

export function count(name: string) {
  const path = publicPage();
  if (!path || !mayReport()) return;
  void fetch('/api/_site/events', {
    method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true,
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, path }),
  }).catch(() => {});
}
