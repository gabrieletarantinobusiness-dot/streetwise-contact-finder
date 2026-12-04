import { describe, expect, it } from 'vitest';
import { extractPublishedEmails, mergeFound } from '@/lib/free-emails';

describe('free email finder', () => {
  it('keeps only addresses literally on the page, skipping directory and asset junk', () => {
    const html = '<a href="mailto:info@pizzeriabella.it">x</a> logo@2x.png info@paginegialle.it test@example.com ciao&#64;bar.it';
    expect(extractPublishedEmails(html).sort()).toEqual(['ciao@bar.it', 'info@pizzeriabella.it']);
  });
  it('never invents an email when the page has none', () => {
    expect(extractPublishedEmails('<p>Chiamaci al 091 123456</p>')).toEqual([]);
  });
  it('records the source next to each new email', () => {
    const r = mergeFound(['a@b.it'], undefined, [{ email: 'A@b.it', source: 'osm' }, { email: 'c@d.it', source: 'https://www.paginegialle.it/x' }]);
    expect(r.emails).toEqual(['a@b.it', 'c@d.it']);
    expect(r.emailSources['c@d.it']).toBe('https://www.paginegialle.it/x');
  });
});
