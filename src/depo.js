import { kutuHatalari } from './katalog.js';
import { sikistir } from './izgara.js';
const ON = 'tuval:', oku = (d, a, v) => { try { return JSON.parse(d.getItem(ON + a)) ?? v; } catch { return v; } };
export const kisiAnahtari = (ad) => ad.trim().toLocaleLowerCase('tr');
export function depoKur(d = localStorage) {
  const yaz = (a, v) => { try { d.setItem(ON + a, JSON.stringify(v)); return true; } catch { return false; } };
  return {
    kisiler: () => oku(d, 'kisiler', []), oturum: () => oku(d, 'oturum', null),
    gir(ad) { const k = kisiAnahtari(ad), l = this.kisiler(); if (!l.some((x) => kisiAnahtari(x) === k)) yaz('kisiler', [...l, ad.trim()]); return yaz('oturum', ad.trim()); },
    cik: () => d.removeItem(ON + 'oturum'),
    // Bozuk veya eski kayıttaki geçersiz kutular sayfayı çökertmesin diye tek tek elenir.
    tuval: (ad) => { const l = oku(d, 'tuval:' + kisiAnahtari(ad), []); return Array.isArray(l) ? l.filter((k) => k && typeof k.id === 'string' && [k.x, k.y, k.w, k.h].every(Number.isFinite) && !kutuHatalari(k.kutu).length).map((k) => ({ ...sikistir(k), veri: k.veri ?? {} })) : []; },
    kaydet: (ad, l) => yaz('tuval:' + kisiAnahtari(ad), l),
    ayar: () => oku(d, 'ayar', null), ayarYaz: (a) => (a ? yaz('ayar', a) : d.removeItem(ON + 'ayar')),
  };
}
