import type { PageContent, Route, SiteConfig } from '@/lib/content';
import { Container } from '@/components/Layout';
import { LegalSection, PageHead } from './parts';
import { uiStringsFor } from '@/lib/ui-strings';

export default function ExampleGuestPage({content,config}: {route:Route;content:PageContent;config:SiteConfig}) {
  const initials=content.h1.replace(/ Memorial$/, '').split(' ').filter(Boolean).map(n=>n[0]).join('');
  return <main id="main" className="guest-example"><div className="band"><Container><div className="example-initials" aria-hidden="true">{initials}</div><p>{uiStringsFor(config.language).fictionalExample}</p><PageHead content={content} config={config} ledeOnly /></Container></div>{content.sections.map(s=><LegalSection key={s.id} s={s} />)}</main>;
}
