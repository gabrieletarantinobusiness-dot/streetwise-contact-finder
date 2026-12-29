import { describe, expect, it } from 'vitest';
import { parsePgListings, parsePgWebsite, pgToLead } from '@/lib/pg-data';

const item = (extra: string) => `<div class="search-itm search-itm--new">
<a href="https://www.paginegialle.it/pizza-lab-palermo"><h2 class="link-text search-itm__rag">Pizza <span>Lab</span></h2>
<div class="search-itm__adr" data-tr="x"> <div> Viale Galilei, 117 - 90145 Palermo (PA) </div> </div></a>
<span class="list-menu-item__inner search-itm__phone-item">091 203131</span>
<span class="list-menu-item__inner search-itm__phone-item">351 2495924</span>${extra}</div>`;

describe('PagineGialle directory listings', () => {
  it('recognizes reversed attributes and nested website button labels', () => {
    expect(parsePgListings(item('<a href="https://pizzalab.it" data-ga4="clic_listato_www"><span>Sito web</span></a>'))[0]?.website).toBe('https://pizzalab.it');
    expect(parsePgWebsite('<a title="Sito web - Pizza Lab" href="https://pizzalab.it/menu?x=1&amp;y=2">Apri</a>'))
      .toEqual({ hasWebsite: true, website: 'https://pizzalab.it/menu?x=1&y=2' });
  });
  it('excludes a website button even when its destination is hidden', () => {
    const listing = parsePgListings(item('<button><span>Sito web</span></button>'))[0]!;
    expect(pgToLead(listing, 'Bar', 'Roma', { lat: 0, lng: 0 }).websiteCheck).toBe('found');
  });
  it('does not treat social links or generic footer prose as a business website', () => {
    expect(parsePgWebsite('<a href="https://facebook.com/bar">Facebook</a><p>Vuoi un sito web?</p>')).toEqual({ hasWebsite: false });
    // PagineGialle puts a Facebook page under "Sito web" when the business has no own site.
    expect(parsePgWebsite('<a title="Sito web - Bar" data-tr="scheda_azienda__cta_sitoweb" href="https://www.facebook.com/bar">Sito web</a>'))
      .toEqual({ hasWebsite: false });
    expect(parsePgWebsite('<a title="Sito web - Bar" href="https://www.facebook.com/bar">Sito web</a><a title="Sito web - Bar" href="https://bar.it">Sito web</a>'))
      .toEqual({ hasWebsite: true, website: 'https://bar.it' });
  });
  it('parses nested PagineGialle detail URLs and ignores search or sub-pages', () => {
    const nested = (url: string) => `<div class="search-itm search-itm--new"><a href="${url}"><h2 class="link-text search-itm__rag">Pizzeria Villa</h2></a></div>`;
    expect(parsePgListings(nested('https://www.paginegialle.it/palermo-pa/ristoranti/pizzeria-villa-costanza'))[0]?.slug)
      .toBe('palermo-pa/ristoranti/pizzeria-villa-costanza');
    expect(parsePgListings(nested('https://www.paginegialle.it/palermo-pa/bar/pasticceria-alba_3'))[0]?.slug)
      .toBe('palermo-pa/bar/pasticceria-alba_3');
    expect(parsePgListings(nested('https://www.paginegialle.it/ricerca/pizzerie/palermo'))).toEqual([]);
    expect(parsePgListings(nested('https://www.paginegialle.it/panificiopucciogiuseppe/contattaci'))).toEqual([]);
  });
  it('extracts name, full address and phones', () => {
    const [l] = parsePgListings(item(''));
    expect(l).toMatchObject({ name: 'Pizza Lab', address: 'Viale Galilei, 117 - 90145 Palermo (PA)', phones: ['091203131', '3512495924'] });
    expect(l?.website).toBeUndefined();
  });
  it('detects a listed website and the WhatsApp number', () => {
    const [l] = parsePgListings(item('<a data-ga4="clic_listato_www" href="https://www.pizzalab.it" target="_blank"></a><a href="https://wa.me/+393331112222?text=x">'));
    expect(l?.website).toBe('https://www.pizzalab.it');
    expect(l?.whatsapp).toBe('3331112222');
  });
  it('maps to a lead with directory source and no invented reviews', () => {
    const [l] = parsePgListings(item(''));
    const lead = pgToLead(l!, 'Ristoranti & Pizzerie', 'Palermo', { lat: 1, lng: 2 });
    expect(lead).toMatchObject({ id: 'pg:pizza-lab-palermo', source: 'pg', phone: '091203131', extraPhones: ['3512495924'], reviews: 0 });
    expect(lead.website).toBeUndefined();
  });
});
