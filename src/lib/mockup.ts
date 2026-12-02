// Browser-only: draws a high-res phone mockup of the lead's site draft for WhatsApp (free, no server).
import { THEME_COPY, themeFor, type PreviewData, type PreviewTheme } from './site-preview';
import food from '@/assets/preview-food.jpg';
import beauty from '@/assets/preview-beauty.jpg';
import health from '@/assets/preview-health.jpg';
import craft from '@/assets/preview-craft.jpg';

const IMG: Record<PreviewTheme, string> = { food, beauty, health, craft };
const COLORS: Record<PreviewTheme, [string, string]> = {
  food: ['#d9502b', '#f2c14e'], beauty: ['#c94a7a', '#f3c7b3'], health: ['#1f8a94', '#9fe0c4'], craft: ['#2f5fc4', '#f0b53c'],
};
export const MOCKUP_W = 1080, MOCKUP_H = 1350;

const load = (src: string) => new Promise<HTMLImageElement>((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function cover(c: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const s = Math.max(w / img.width, h / img.height), iw = img.width * s, ih = img.height * s;
  c.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
}
function wrap(c: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number, lines = 2) {
  const words = text.split(/\s+/); let line = '', n = 0;
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (c.measureText(t).width > max && line) { c.fillText(n === lines - 1 ? `${line}…` : line, x, y + n * lh); if (++n >= lines) return; line = w; } else line = t;
  }
  if (line) c.fillText(line, x, y + n * lh);
}

export async function drawMockup(d: PreviewData): Promise<Blob> {
  const theme = themeFor(d.c), [main, acc] = COLORS[theme];
  const cv = document.createElement('canvas'); cv.width = MOCKUP_W; cv.height = MOCKUP_H;
  const c = cv.getContext('2d')!;
  // background
  const g = c.createLinearGradient(0, 0, MOCKUP_W, MOCKUP_H); g.addColorStop(0, '#0f1115'); g.addColorStop(1, main);
  c.fillStyle = g; c.fillRect(0, 0, MOCKUP_W, MOCKUP_H);
  c.globalAlpha = 0.35; c.fillStyle = acc; c.beginPath(); c.arc(900, 180, 260, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
  // header text
  c.fillStyle = acc; c.font = '700 34px system-ui, sans-serif'; c.textAlign = 'center';
  c.fillText('✨ IL VOSTRO NUOVO SITO È PRONTO', MOCKUP_W / 2, 96);
  c.fillStyle = '#fff'; c.font = '800 64px system-ui, sans-serif'; wrap(c, d.n, MOCKUP_W / 2, 172, 960, 70, 1);
  // phone
  const pw = 560, ph = 1000, px = (MOCKUP_W - pw) / 2, py = 230;
  c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 70; c.shadowOffsetY = 30;
  rr(c, px, py, pw, ph, 80); c.fillStyle = '#111'; c.fill(); c.restore();
  rr(c, px + 4, py + 4, pw - 8, ph - 8, 76); c.strokeStyle = '#3a3d44'; c.lineWidth = 4; c.stroke();
  const sx = px + 22, sy = py + 22, sw = pw - 44, sh = ph - 44;
  c.save(); rr(c, sx, sy, sw, sh, 60); c.clip();
  c.fillStyle = '#fbfaf7'; c.fillRect(sx, sy, sw, sh);
  // hero
  const img = await load(IMG[theme]);
  const hh = 470; cover(c, img, sx, sy, sw, hh);
  const hg = c.createLinearGradient(0, sy, 0, sy + hh); hg.addColorStop(0, 'rgba(0,0,0,.25)'); hg.addColorStop(1, 'rgba(0,0,0,.78)');
  c.fillStyle = hg; c.fillRect(sx, sy, sw, hh);
  c.textAlign = 'left'; c.fillStyle = '#fff'; c.font = '700 22px system-ui, sans-serif'; c.fillText(d.n.slice(0, 28), sx + 34, sy + 80);
  c.font = '600 20px system-ui, sans-serif'; c.fillStyle = acc; c.fillText((d.c + ' · ' + d.t.split(',')[0]).toUpperCase().slice(0, 34), sx + 34, sy + hh - 190);
  c.fillStyle = '#fff'; c.font = '800 44px system-ui, sans-serif'; wrap(c, d.ai?.tagline ?? THEME_COPY[theme].tagline, sx + 34, sy + hh - 135, sw - 68, 50, 2);
  c.font = '700 20px system-ui, sans-serif'; rr(c, sx + 34, sy + hh - 60, c.measureText(THEME_COPY[theme].cta).width + 40, 46, 23); c.fillStyle = main; c.fill();
  c.fillStyle = '#fff'; c.fillText(THEME_COPY[theme].cta, sx + 54, sy + hh - 30);
  // content cards
  const items = d.ai ? d.ai.menu.flatMap((s) => s.items).slice(0, 3).map((i) => [i.name, i.price]) : THEME_COPY[theme].services.map((s) => [s, '']);
  c.fillStyle = '#16181d'; c.font = '800 28px system-ui, sans-serif'; c.fillText(d.ai?.menuTitle ?? 'I nostri servizi', sx + 34, sy + hh + 60);
  items.forEach(([name, price], i) => {
    const y = sy + hh + 90 + i * 100;
    rr(c, sx + 28, y, sw - 56, 82, 20); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#e8e4dc'; c.lineWidth = 2; c.stroke();
    c.fillStyle = main; c.beginPath(); c.arc(sx + 70, y + 41, 14, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#16181d'; c.font = '600 22px system-ui, sans-serif'; let nm = name ?? ''; const room = sw - 160 - (price ? c.measureText(price).width + 20 : 0); while (nm.length > 3 && c.measureText(nm).width > room) nm = nm.slice(0, -2).trimEnd() + '…'; if (nm.endsWith('……')) nm = nm.slice(0, -1); c.fillText(nm, sx + 100, y + 49);
    if (price) { c.textAlign = 'right'; c.fillStyle = main; c.font = '800 22px system-ui, sans-serif'; c.fillText(price, sx + sw - 50, y + 49); c.textAlign = 'left'; }
  });
  c.restore();
  // notch
  rr(c, MOCKUP_W / 2 - 80, py + 36, 160, 40, 20); c.fillStyle = '#000'; c.fill();
  // badges
  const badge = (text: string, x: number, y: number, bg: string, fg: string) => {
    c.font = '700 28px system-ui, sans-serif'; const w = c.measureText(text).width + 56;
    c.save(); c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 24; rr(c, x - (x > MOCKUP_W / 2 ? w : 0), y, w, 64, 32); c.fillStyle = bg; c.fill(); c.restore();
    c.fillStyle = fg; c.textAlign = 'left'; c.fillText(text, x - (x > MOCKUP_W / 2 ? w : 0) + 28, y + 42);
  };
  badge('📱 Ottimizzato per smartphone', 40, 1130, '#ffffff', '#16181d');
  badge('🎁 Anteprima gratuita', MOCKUP_W - 40, 330, acc, '#16181d');
  c.textAlign = 'center'; c.fillStyle = 'rgba(255,255,255,.85)'; c.font = '600 28px system-ui, sans-serif';
  c.fillText('Bozza creata apposta per voi · senza impegno', MOCKUP_W / 2, MOCKUP_H - 50);
  return new Promise((ok, ko) => cv.toBlob((b) => (b ? ok(b) : ko(new Error('Immagine non creata'))), 'image/png'));
}
