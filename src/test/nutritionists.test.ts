import { describe, expect, it } from 'vitest';
import { CATEGORIES } from '@/lib/leads-data';
import { PG_TERMS, pgToLead } from '@/lib/pg-data';
import { apifyCategory } from '@/lib/apify-data';
import { osmSearchQuery, osmToLead } from '@/lib/osm-data';
import { searchSchema } from '@/lib/places-data';
import { sectorFor } from '@/lib/sectors';
import { stockQuery } from '@/lib/stock-query';
import { encodePreview, themeFor } from '@/lib/site-preview';
import { publicPreviewHead } from '@/lib/preview-seo';

describe('Nutrizionisti category', () => {
  it('is selectable alongside every existing category without exceeding the search validator', () => {
    expect(CATEGORIES).toContain('Nutrizionisti');
    expect(searchSchema.parse({ query: 'Palermo', radius: 5, categories: CATEGORIES }).categories).toHaveLength(9);
  });
  it('searches the directory and preserves the category on saved leads', () => {
    expect(PG_TERMS.Nutrizionisti).toBe('nutrizionisti');
    expect(pgToLead({ slug: 'studio', url: 'https://www.paginegialle.it/studio', name: 'Studio', address: 'Via Roma', phones: [] }, 'Nutrizionisti', 'Palermo', { lat: 38, lng: 13 }).category).toBe('Nutrizionisti');
  });
  it('recognizes published OSM nutrition tags but not a misleading business name', () => {
    const business = { type: 'node' as const, id: 1, lat: 38, lon: 13 };
    for (const healthcare of ['dietitian', 'nutritionist']) {
      expect(osmToLead({ ...business, tags: { name: 'Studio', healthcare } }, 'Palermo')?.category).toBe('Nutrizionisti');
    }
    expect(osmToLead({ ...business, tags: { name: 'Studio', healthcare: 'doctor', 'healthcare:speciality': 'general;nutrition' } }, 'Palermo')?.category).toBe('Nutrizionisti');
    expect(osmToLead({ ...business, tags: { name: 'Nutrizionista', healthcare: 'doctor', 'healthcare:speciality': 'cardiology' } }, 'Palermo')).toBeNull();
    expect(osmSearchQuery({ lat: 38, lng: 13 }, 5, ['Nutrizionisti'])).toContain('[healthcare~"^(dietitian|nutritionist)$"](around:5000,38,13)');
  });
  it('recognizes nutrition listings when searching multiple categories with Apify', () => {
    for (const categoryName of ['Nutritionist', 'Dietitian', 'Biologo nutrizionista', 'Dietologo']) {
      expect(apifyCategory({ categoryName }, CATEGORIES)).toBe('Nutrizionisti');
    }
  });
  it('uses a dedicated sector and relevant media rather than trade services', () => {
    const sector = sectorFor('Nutrizionisti');
    expect(sector.id).toBe('nutrizionista');
    expect(sector.id).not.toBe(sectorFor('Medico').id);
    expect(sector.details).toHaveLength(sector.services.length);
    expect(themeFor('Nutrizionisti')).toBe('health');
    expect(stockQuery('Nutrizionisti')).toBe('healthy nutrition food');
  });
  it('labels public sharing metadata as a nutritionist', () => {
    const head = publicPreviewHead(encodePreview({ n: 'Studio', c: 'Nutrizionisti', t: 'Palermo', a: '', r: 0, v: 0, lat: 38, lng: 13 }), '0123456789abcdef0123456789abcdef');
    expect(head.meta.find(tag => 'title' in tag)?.title).toBe('Studio — Nutrizionista a Palermo');
  });
});