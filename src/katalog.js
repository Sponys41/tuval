// LLM HTML üretmez. Yalnızca bu katalogdaki kutulardan birini seçer ve alanlarını doldurur.
const metin = (enUzun, zorunlu = true) => ({ tur: 'metin', enUzun, zorunlu });
const mantik = { tur: 'mantik', zorunlu: false };
export const KATALOG = {
  geri_sayim: { ad: 'Geri sayım', w: 4, h: 2, alanlar: { baslik: metin(60), hedef: { tur: 'tarih', zorunlu: true }, ilerleme: mantik, baslangic: { tur: 'tarih', zorunlu: false } } },
  yapilacak: { ad: 'Yapılacaklar', w: 4, h: 3, alanlar: { baslik: metin(60), maddeler: { tur: 'liste', enCok: 30, oge: 120, zorunlu: true } } },
  not: { ad: 'Not', w: 3, h: 2, alanlar: { baslik: metin(60, false), metin: metin(800) } },
  saat: { ad: 'Saat', w: 3, h: 2, alanlar: { baslik: metin(60), dilim: { tur: 'dilim', zorunlu: true }, saniye: mantik } },
  hava: { ad: 'Hava durumu', w: 3, h: 2, alanlar: { sehir: metin(60) } },
  baglanti: { ad: 'Bağlantı', w: 3, h: 1, alanlar: { baslik: metin(60), adres: { tur: 'adres', zorunlu: true } } },
  sayac: { ad: 'Sayaç', w: 3, h: 2, alanlar: { baslik: metin(60), birim: metin(20, false), hedef: { tur: 'sayi', enAz: 1, enCok: 100000, zorunlu: false } } },
  grafik: { ad: 'Grafik', w: 5, h: 3, alanlar: { baslik: metin(60), veri: { tur: 'veri', enCok: 12, zorunlu: true } } },
};
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/;
const KONTROL = {
  metin: (v, a) => typeof v === 'string' && v.trim().length > 0 && v.length <= a.enUzun,
  mantik: (v) => typeof v === 'boolean',
  sayi: (v, a) => Number.isFinite(v) && v >= a.enAz && v <= a.enCok,
  tarih: (v) => typeof v === 'string' && ISO.test(v) && !Number.isNaN(Date.parse(v)),
  dilim: (v) => { try { new Intl.DateTimeFormat('tr', { timeZone: v }); return typeof v === 'string'; } catch { return false; } },
  adres: (v) => { try { return typeof v === 'string' && v.length <= 500 && ['https:', 'http:'].includes(new URL(v).protocol); } catch { return false; } },
  liste: (v, a) => Array.isArray(v) && v.length >= 1 && v.length <= a.enCok && v.every((x) => typeof x === 'string' && x.trim() && x.length <= a.oge),
  veri: (v, a) => Array.isArray(v) && v.length >= 1 && v.length <= a.enCok && v.every((x) => x && typeof x.ad === 'string' && x.ad.length <= 24 && Number.isFinite(x.deger) && x.deger >= 0),
};
// Hata listesi döner; boşsa tanım geçerlidir. Tanınmayan alan da hatadır.
export function kutuHatalari(k) {
  if (!k || typeof k !== 'object' || !Object.hasOwn(KATALOG, String(k.tur))) return ['tur'];
  const alanlar = KATALOG[k.tur].alanlar, h = [];
  for (const [ad, a] of Object.entries(alanlar)) { if (k[ad] === undefined || k[ad] === null) { if (a.zorunlu) h.push(ad); } else if (!KONTROL[a.tur](k[ad], a)) h.push(ad); }
  for (const ad of Object.keys(k)) if (ad !== 'tur' && !Object.hasOwn(alanlar, ad)) h.push(`fazla:${ad}`);
  return h;
}
