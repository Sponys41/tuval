// 1. katman: sık istekleri LLM'e gitmeden, aynı girdiye hep aynı çıktıyla çözer. `simdi` dışarıdan verilir ki test edilebilsin.
const HARF = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };
export const sade = (m) => String(m).toLocaleLowerCase('tr').replace(/[çğıöşüâîû]/g, (h) => HARF[h]).replace(/['’]/g, ' ').replace(/\s+/g, ' ').trim();
const AY = ['ocak', 'subat', 'mart', 'nisan', 'mayis', 'haziran', 'temmuz', 'agustos', 'eylul', 'ekim', 'kasim', 'aralik'];
const iki = (n) => String(n).padStart(2, '0');
export const yerelISO = (d) => `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}T${iki(d.getHours())}:${iki(d.getMinutes())}`;

export function tarihBul(s, simdi) {
  let g = null;
  const ek = s.match(/(\d{1,2})[.:](\d{2})(?!\.?\d)/), saatli = s.match(/saat (\d{1,2})(?:[.:](\d{2}))?/);
  const [sa, dk] = saatli ? [+saatli[1], +(saatli[2] ?? 0)] : ek && +ek[1] < 24 && +ek[2] < 60 && !/\d{1,2}\.\d{1,2}\.\d{4}/.test(s) ? [+ek[1], +ek[2]] : [0, 0];
  if (sa > 23 || dk > 59) return null;
  const kur = (y, a, gu) => { const d = new Date(y, a, gu, sa, dk); return d.getMonth() === a && d.getDate() === gu ? d : null; };
  let m;
  if ((m = s.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/))) g = kur(+m[3], m[2] - 1, +m[1]);
  else if ((m = s.match(new RegExp(`(\\d{1,2}) (${AY.join('|')})[a-z]*(?: (\\d{4}))?`)))) {
    const a = AY.indexOf(m[2]); g = kur(m[3] ? +m[3] : simdi.getFullYear(), a, +m[1]);
    if (g && !m[3] && g < simdi) g = kur(simdi.getFullYear() + 1, a, +m[1]);
  } else if ((m = s.match(/(\d{1,3}) (gun|hafta) (?:sonra|kaldi|var)/))) g = new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate() + m[1] * (m[2] === 'hafta' ? 7 : 1), sa, dk);
  else if (/\byarin/.test(s)) g = new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate() + 1, sa, dk);
  else if (/\byilbasi/.test(s)) g = new Date(simdi.getFullYear() + 1, 0, 1);
  return g;
}
const SEHIR = { samsun: 'Samsun', istanbul: 'İstanbul', ankara: 'Ankara', izmir: 'İzmir', trabzon: 'Trabzon', bursa: 'Bursa', antalya: 'Antalya', adana: 'Adana', ordu: 'Ordu', sinop: 'Sinop' };
const DILIM = { istanbul: 'Europe/Istanbul', turkiye: 'Europe/Istanbul', londra: 'Europe/London', berlin: 'Europe/Berlin', paris: 'Europe/Paris', 'new york': 'America/New_York', tokyo: 'Asia/Tokyo', 'los angeles': 'America/Los_Angeles', dubai: 'Asia/Dubai' };
const SAYIM = { 'final': 'Final sınavı', 'vize': 'Vize sınavı', 'sinav': 'Sınav', 'yilbasi': 'Yılbaşı', 'tatil': 'Tatil', 'dogum gun': 'Doğum günü', 'teslim': 'Teslim', 'odev': 'Ödev teslimi' };
const buyut = (m) => m.charAt(0).toLocaleUpperCase('tr') + m.slice(1);
const sonra = (m, ayrac = ':') => { const i = m.indexOf(ayrac); return i < 0 ? '' : m.slice(i + 1).trim(); };
export const TUR_SOZU = { geri_sayim: /geri ?say/, yapilacak: /yapilacak|gorev list/, not: /\bnot(?!i?r)/, saat: /\bsaat/, hava: /\bhava/, baglanti: /\bbaglanti|\blink/, sayac: /\bsayac/, grafik: /\bgrafi/ };

// Döner: {islem:'olustur',kutu} | {islem:'duzenle',id,kutu} | {islem:'sil',id} | {islem:'sor',mesaj} | null (LLM'e bırak)
export function yerelAnla(istek, { kutular = [], secili = null, simdi }) {
  const ham = String(istek).trim(), s = sade(ham);
  if (!s) return { islem: 'sor', mesaj: 'Ne istediğini birkaç kelimeyle yaz.' };
  const silme = /(?:^| )(?:sil|kaldir)(?: |$|in|er)/.test(s + ' '), ekleme = /(?:ilerleme|cubug)/.test(s), maddeEk = /list[a-z]* .*ekle|(?:yapilacak|gorev)[a-z]*\s+.*ekle/.test(s) && ham.includes(':');
  const degis = /(?:adi|baslig)[a-z]* .*(?:yap|degistir|olsun)/.test(s) && ham.includes(':');
  if (silme || ekleme || maddeEk || degis) {
    const h = hedefBul(s, kutular, secili, ekleme ? 'geri_sayim' : null);
    if (h.mesaj) return { islem: 'sor', mesaj: h.mesaj };
    if (silme) return { islem: 'sil', id: h.id };
    const kutu = { ...h.kutu };
    if (ekleme) { if (kutu.tur !== 'geri_sayim') return { islem: 'sor', mesaj: 'İlerleme çubuğu yalnızca geri sayıma eklenebilir.' }; kutu.ilerleme = !/kaldir|cikar/.test(s); kutu.baslangic ??= yerelISO(simdi); }
    if (maddeEk) { if (kutu.tur !== 'yapilacak') return { islem: 'sor', mesaj: 'Madde yalnızca yapılacaklar listesine eklenebilir.' }; kutu.maddeler = [...kutu.maddeler, ...bol(sonra(ham))]; }
    if (degis) kutu.baslik = sonra(ham);
    return { islem: 'duzenle', id: h.id, kutu };
  }
  const adres = ham.match(/https?:\/\/[^\s]+/i)?.[0];
  if (adres) { let ev = adres; try { ev = new URL(adres).hostname.replace(/^www\./, ''); } catch { /* doğrulama yakalar */ } return { islem: 'olustur', kutu: { tur: 'baglanti', baslik: ev, adres } }; }
  if (/geri ?say|kac gun (?:kaldi|var)/.test(s)) {
    const t = tarihBul(s, simdi), ad = Object.keys(SAYIM).find((k) => s.includes(k)), baslik = ad ? SAYIM[ad] : 'Geri sayım';
    return t ? { islem: 'olustur', kutu: { tur: 'geri_sayim', baslik, hedef: yerelISO(t), ...(ekleme && { ilerleme: true, baslangic: yerelISO(simdi) }) } } : { islem: 'sor', mesaj: `${baslik} hangi tarihte? Örneğin: "15 Ocak saat 9".`, bekleyen: ham };
  }
  if (/\bhava/.test(s)) { const k = Object.keys(SEHIR).find((x) => new RegExp(`\\b${x}`).test(s)); if (k) return { islem: 'olustur', kutu: { tur: 'hava', sehir: SEHIR[k] } }; const m = ham.match(/^(\p{Lu}\p{L}+)/u); return m && !/^hava/i.test(m[1]) ? { islem: 'olustur', kutu: { tur: 'hava', sehir: m[1] } } : { islem: 'sor', mesaj: 'Hangi şehrin hava durumu?', bekleyen: ham }; }
  if (/yapilacak|gorev list|alisveris list/.test(s)) { const l = bol(sonra(ham)); return l.length ? { islem: 'olustur', kutu: { tur: 'yapilacak', baslik: /alisveris/.test(s) ? 'Alışveriş listesi' : /bugun/.test(s) ? 'Bugün yapılacaklar' : 'Yapılacaklar', maddeler: l } } : { islem: 'sor', mesaj: 'Listeye neler yazayım? Örneğin: "Yapılacaklar: rapor, market, spor".', bekleyen: ham.replace(/:?\s*$/, ':') }; }
  if (/^not(?: al| ekle| et)?\s*:/.test(s)) return sonra(ham) ? { islem: 'olustur', kutu: { tur: 'not', metin: sonra(ham) } } : { islem: 'sor', mesaj: 'Ne not edeyim?', bekleyen: ham };
  if (/\bgrafi/.test(s)) { const v = bol(sonra(ham)).map((x) => x.match(/^(.+?)[\s=]+(\d+(?:[.,]\d+)?)$/)).filter(Boolean).map((m) => ({ ad: m[1].trim(), deger: +m[2].replace(',', '.') })); const b = ham.slice(0, Math.max(0, ham.indexOf(':'))).replace(/\s*grafi\S*\s*/i, ' ').trim(); return v.length ? { islem: 'olustur', kutu: { tur: 'grafik', baslik: b ? buyut(b) : 'Grafik', veri: v } } : { islem: 'sor', mesaj: 'Hangi verileri çizeyim? Örneğin: "Uyku grafiği: Pzt 7, Sal 6, Çar 8".' }; }
  if (/\bsayac|kac (?:bardak|kez|tane|sayfa)/.test(s)) { const h = s.match(/(?:hedef[a-z]*:? ?(\d+)|(\d+) (?:bardak|kez|tane|sayfa|adet))/), birim = s.match(/bardak|kez|tane|sayfa/)?.[0]; return { islem: 'olustur', kutu: { tur: 'sayac', baslik: /\bsu\b/.test(s) ? 'İçilen su' : /sayfa|kitap/.test(s) ? 'Okunan sayfa' : 'Sayaç', ...(birim && { birim }), ...(h && { hedef: +(h[1] ?? h[2]) }) } }; }
  if (/\bsaat/.test(s)) { const k = Object.keys(DILIM).find((x) => s.includes(x)) ?? (/^(?:bir )?(?:saat|dijital saat)(?: koy| ekle| goster)?$/.test(s) ? 'istanbul' : null); return k ? { islem: 'olustur', kutu: { tur: 'saat', baslik: k === 'turkiye' ? 'Türkiye' : k === 'istanbul' ? 'İstanbul' : k.replace(/(^| )\S/g, (h) => h.toUpperCase()), dilim: DILIM[k] } } : null; }
  return null;
}
const bol = (m) => m.split(/,(?!\d)|[;\n]| ve (?=\S+(?: \S+)?$)/).map((x) => x.trim()).filter(Boolean).slice(0, 30);
function hedefBul(s, kutular, secili, varsayilanTur) {
  if (!kutular.length) return { mesaj: 'Tuvalde henüz kutu yok.' };
  const turler = Object.keys(TUR_SOZU).filter((t) => TUR_SOZU[t].test(s)), adli = kutular.filter((k) => k.kutu.baslik && s.includes(sade(k.kutu.baslik)));
  const aday = adli.length ? adli : turler.length || varsayilanTur ? kutular.filter((k) => (turler.length ? turler : [varsayilanTur]).includes(k.kutu.tur)) : [];
  const sec = aday.find((k) => k.id === secili) ?? (aday.length === 1 ? aday[0] : !aday.length && !turler.length ? kutular.find((k) => k.id === secili) : null);
  if (sec) return sec;
  return { mesaj: aday.length > 1 ? 'Birden fazla kutu uyuyor. Önce istediğin kutuya tıkla, sonra yeniden yaz.' : 'Hangi kutu? Önce kutuya tıkla, sonra yeniden yaz.' };
}
