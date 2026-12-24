// Bileşenler. Metin her yerde textContent ile yazılır, dışarıdan gelen hiçbir şey HTML olarak yorumlanmaz.
export const el = (ad, oz = {}, ...c) => { const e = document.createElement(ad); for (const [k, v] of Object.entries(oz)) k in e && k !== 'list' ? (e[k] = v) : e.setAttribute(k, v); e.append(...c.filter((x) => x != null && x !== false)); return e; };
const HAVA = [[0, 'Açık'], [3, 'Parçalı bulutlu'], [48, 'Sisli'], [57, 'Çiseleme'], [67, 'Yağmurlu'], [77, 'Kar yağışlı'], [82, 'Sağanak'], [86, 'Kar sağanağı'], [99, 'Fırtına']];
export const kalan = (hedef, simdi) => { const ms = Math.max(0, new Date(hedef) - simdi), dk = Math.floor(ms / 6e4); return { bitti: ms === 0, gun: Math.floor(dk / 1440), saat: Math.floor((dk % 1440) / 60), dk: dk % 60 }; };
export const oran = (bas, hedef, simdi) => { const a = +new Date(bas), b = +new Date(hedef); return b <= a ? 1 : Math.min(1, Math.max(0, (simdi - a) / (b - a))); };

// Her çizici (kutu, veri, kaydet) alır, düğüm döner; canlı kutular `tik` ile kendini yeniler.
export const CIZ = {
  geri_sayim(k) {
    const b = el('p', { className: 'dev' }), a = el('p'), i = el('i'), g = el('div', {}, el('h2', { textContent: k.baslik }), b, a, k.ilerleme && el('div', { className: 'cubuk', role: 'progressbar', 'aria-label': 'Geçen süre', 'aria-valuemin': 0, 'aria-valuemax': 100 }, i));
    g.tik = (t) => { const n = kalan(k.hedef, t); b.textContent = n.bitti ? 'Bugün!' : n.gun ? `${n.gun} gün` : `${n.saat} sa ${n.dk} dk`; if (n.bitti && t - new Date(k.hedef) > 864e5) b.textContent = 'Geçti'; a.textContent = new Date(k.hedef).toLocaleString('tr-TR', { dateStyle: 'long', timeStyle: 'short' }); if (k.ilerleme) { const y = Math.round(oran(k.baslangic, k.hedef, t) * 100); i.style.width = y + '%'; i.parentElement.setAttribute('aria-valuenow', y); } };
    return g;
  },
  yapilacak(k, v, kaydet) {
    const biten = new Set(v.biten ?? []);
    return el('div', {}, el('h2', { textContent: k.baslik }), el('ul', {}, ...k.maddeler.map((m, n) => { const c = el('input', { type: 'checkbox', checked: biten.has(n) }); c.onchange = () => { c.checked ? biten.add(n) : biten.delete(n); kaydet({ biten: [...biten] }); }; return el('li', {}, el('label', {}, c, el('span', { textContent: m }))); })));
  },
  not: (k) => el('div', {}, k.baslik && el('h2', { textContent: k.baslik }), el('p', { className: 'uzun', textContent: k.metin })),
  saat(k) { const b = el('p', { className: 'dev' }), a = el('p'), g = el('div', {}, el('h2', { textContent: k.baslik }), b, a); g.tik = (t) => { b.textContent = t.toLocaleTimeString('tr-TR', { timeZone: k.dilim, hour: '2-digit', minute: '2-digit', ...(k.saniye && { second: '2-digit' }) }); a.textContent = t.toLocaleDateString('tr-TR', { timeZone: k.dilim, weekday: 'long', day: 'numeric', month: 'long' }); }; return g; },
  hava(k) {
    const b = el('p', { className: 'dev', textContent: '...' }), a = el('p', { textContent: 'Yükleniyor' });
    (async () => {
      try {
        const al = async (u) => { const y = await fetch(u, { signal: AbortSignal.timeout(9000) }); if (!y.ok) throw 0; return y.json(); };
        const yer = (await al(`https://geocoding-api.open-meteo.com/v1/search?count=1&language=tr&name=${encodeURIComponent(k.sehir)}`)).results?.[0];
        if (!yer) { b.textContent = '?'; a.textContent = 'Şehir bulunamadı'; return; }
        const h = (await al(`https://api.open-meteo.com/v1/forecast?latitude=${yer.latitude}&longitude=${yer.longitude}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`));
        b.textContent = `${Math.round(h.current.temperature_2m)}°`; a.textContent = `${HAVA.find(([n]) => h.current.weather_code <= n)?.[1] ?? ''}, en yüksek ${Math.round(h.daily.temperature_2m_max[0])}°, en düşük ${Math.round(h.daily.temperature_2m_min[0])}°`;
      } catch { b.textContent = '-'; a.textContent = 'Hava bilgisi alınamadı. Sayfayı yenileyince yeniden denenir.'; }
    })();
    return el('div', {}, el('h2', { textContent: k.sehir }), b, a);
  },
  baglanti: (k) => el('div', {}, el('a', { href: k.adres, target: '_blank', rel: 'noopener noreferrer', textContent: k.baslik })),
  sayac(k, v, kaydet) { let n = v.sayi ?? 0; const b = el('p', { className: 'dev' }), yaz = () => { b.textContent = k.hedef ? `${n} / ${k.hedef}` : n; }; const d = (t, f, ad) => el('button', { textContent: t, 'aria-label': ad, onclick: () => { n = Math.max(0, n + f); yaz(); kaydet({ sayi: n }); } }); yaz(); return el('div', {}, el('h2', { textContent: k.baslik }), b, el('div', { className: 'yan' }, d('−', -1, 'Azalt'), d('+', 1, 'Artır'), k.birim && el('span', { textContent: k.birim }))); },
  grafik(k) { const enCok = Math.max(1, ...k.veri.map((x) => x.deger)); return el('div', { className: 'gr' }, el('h2', { textContent: k.baslik }), el('div', { className: 'cubuklar' }, ...k.veri.map((x) => { const c = el('i'); c.style.height = `${(x.deger / enCok) * 100}%`; return el('div', {}, el('b', { textContent: x.deger.toLocaleString('tr-TR') }), el('span', { className: 'yer' }, c), el('small', { textContent: x.ad })); }))); },
};
