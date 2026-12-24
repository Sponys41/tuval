import { yerelAnla } from './anlama.js';
import { modeleSor, islemDogrula, ModelHatasi, HAZIR } from './llm.js';
import { KATALOG } from './katalog.js';
import { bosYer, yerlestir, SUTUN } from './izgara.js';
import { depoKur } from './depo.js';
import { CIZ, el } from './kutular.js';
const depo = depoKur(), kok = document.getElementById('kok'), SATIR = 96;
let kisi, liste, secili, bekleyen, taslak, dugumler, mesgul = false;

function giris() {
  const g = el('input', { type: 'text', id: 'ad', maxLength: 40, required: true, autocomplete: 'nickname' }), l = depo.kisiler();
  const f = el('form', { onsubmit: (o) => { o.preventDefault(); if (g.value.trim()) { depo.gir(g.value); ac(g.value.trim()); } } }, el('label', { htmlFor: 'ad', className: 'gizli', textContent: 'Adın' }), g, el('button', { className: 'dugme ana', textContent: 'Gir' }));
  g.placeholder = 'Adın';
  kok.replaceChildren(el('main', { className: 'giris' }, el('h1', { textContent: 'Boş başla. Yazdıkça senin olsun.' }), f, l.length ? el('div', { className: 'kisiler' }, ...l.map((ad) => el('button', { className: 'dugme', textContent: ad, onclick: () => { depo.gir(ad); ac(ad); } }))) : null, el('p', { textContent: 'Her adın ayrı bir tuvali var. Şifre yok: tuvaller yalnızca bu tarayıcıda saklanır, bu yüzden gizli bilgi yazma.' })));
  g.focus();
}
function ac(ad) {
  kisi = ad; liste = depo.tuval(ad); secili = bekleyen = taslak = null;
  const g = el('input', { type: 'text', id: 'istek', maxLength: 500, autocomplete: 'off' }); g.placeholder = 'Ne istersin? Örneğin: 15 Ocak saat 9 final için geri sayım';
  const Ses = window.SpeechRecognition ?? window.webkitSpeechRecognition;
  const ses = Ses && el('button', { type: 'button', className: 'dugme', textContent: 'Konuş', onclick: () => { const s = new Ses(); s.lang = 'tr-TR'; s.onresult = (o) => { g.value = o.results[0][0].transcript; iste(g.value); }; s.onerror = () => soyle('Ses alınamadı. Yazarak dene.', true); s.start(); soyle('Dinliyorum.'); } });
  kok.replaceChildren(
    el('header', { className: 'ust' }, el('b', { textContent: ad }), el('div', {}, el('button', { textContent: 'Ayarlar', onclick: ayarAc }), el('button', { textContent: 'Çıkış', onclick: () => { depo.cik(); giris(); } }))),
    el('main', { id: 'tuval', 'aria-label': 'Tuval', onpointerdown: (o) => { if (o.target.id === 'tuval') sec(null); } }),
    el('div', { className: 'alt' }, el('div', { id: 'soz', role: 'status', 'aria-live': 'polite', style: 'display:contents' }), el('form', { className: 'iste', onsubmit: (o) => { o.preventDefault(); iste(g.value); } }, el('label', { htmlFor: 'istek', className: 'gizli', textContent: 'İsteğin' }), g, ses, el('button', { className: 'dugme ana', textContent: 'Yap' }))));
  ciz(); g.focus();
}
const $ = (i) => document.getElementById(i);
function soyle(m, kotu, ...dugme) { $('soz').replaceChildren(...(m ? [el('div', { className: 'soz' + (kotu ? ' kotu' : '') }, el('span', { textContent: m }), dugme.length ? el('div', {}, ...dugme) : null)] : [])); }
const kaydet = () => { if (!depo.kaydet(kisi, liste)) soyle('Kaydedilemedi, tarayıcı deposu dolu olabilir.', true); };

async function iste(metin) {
  if (mesgul || !metin.trim()) return;
  if (taslak) vazgec();
  const tam = bekleyen ? `${bekleyen} ${metin}` : metin, baglam = { kutular: liste, secili, simdi: new Date() };
  bekleyen = null; mesgul = true;
  try {
    let v = yerelAnla(tam, baglam); const ayar = depo.ayar();
    if (v) v = islemDogrula(v, liste);
    else if (ayar?.anahtar) { soyle('Düşünüyorum.'); v = await modeleSor(tam, { ...baglam, ayar }); }
    else { soyle(`Bunu kendi başıma anlayamadım. Şunları doğrudan yapabilirim: ${Object.values(KATALOG).map((k) => k.ad.toLocaleLowerCase('tr')).join(', ')}. Serbest cümleler için Ayarlar'dan ücretsiz bir model anahtarı ekleyebilirsin.`); return; }
    $('istek').value = '';
    if (v.islem === 'sor') { bekleyen = v.bekleyen ?? null; soyle(v.mesaj); }
    else if (v.islem === 'sil') { const k = liste.find((x) => x.id === v.id); sil(k); }
    else if (v.islem === 'duzenle') { const k = liste.find((x) => x.id === v.id); onizle({ ...k, kutu: v.kutu, veri: k.kutu.tur === v.kutu.tur ? k.veri : {} }, 'Yeni hali bu. Saklayayım mı?', k); }
    else { const { w, h } = KATALOG[v.kutu.tur]; onizle({ id: 'k' + (Math.max(0, ...liste.map((k) => +k.id.slice(1) || 0)) + 1), ...bosYer(liste, w, h), w, h, kutu: v.kutu, veri: {} }, 'Saklayayım mı?'); }
  } catch (h) { soyle(h instanceof ModelHatasi ? h.message : 'Beklenmeyen bir şey oldu, tuvalin duruyor. İsteği yeniden dene.', true); if (!(h instanceof ModelHatasi)) console.error(h); }
  finally { mesgul = false; }
}
function onizle(k, soru, eski = null) {
  taslak = { k, eski }; ciz();
  soyle(soru, false, el('button', { className: 'dugme ana', id: 'evet', textContent: 'Evet, sakla', onclick: () => { liste = eski ? liste.map((x) => (x.id === k.id ? k : x)) : [...liste, k]; taslak = null; secili = null; kaydet(); ciz(); soyle(null); $('istek').focus(); } }), el('button', { className: 'dugme', id: 'hayir', textContent: 'Hayır', onclick: () => { vazgec(); soyle(null); $('istek').focus(); } }));
  dugumler.get(k.id)?.scrollIntoView({ block: 'nearest' }); $('evet').focus();
}
const vazgec = () => { taslak = null; ciz(); };
function sil(k) { const onceki = liste; liste = liste.filter((x) => x.id !== k.id); if (secili === k.id) secili = null; kaydet(); ciz(); soyle(`${k.kutu.baslik ?? k.kutu.sehir ?? KATALOG[k.kutu.tur].ad} silindi.`, false, el('button', { className: 'dugme', textContent: 'Geri al', onclick: () => { liste = onceki; kaydet(); ciz(); soyle(null); } })); $('istek').focus(); }
function sec(id) { secili = id; for (const [i, d] of dugumler) d.classList.toggle('sec', i === id); }

const gosterilen = () => (!taslak ? liste : taslak.eski ? liste.map((k) => (k.id === taslak.k.id ? taslak.k : k)) : [...liste, taslak.k]);
function konumla(d, k) { const s = `calc((100% + 12px) / ${SUTUN} * `; d.style.left = s + k.x + ')'; d.style.width = s + k.w + ' - 12px)'; d.style.top = k.y * SATIR + 'px'; d.style.height = k.h * SATIR - 12 + 'px'; }
function ciz() {
  const t = $('tuval'), l = gosterilen(); dugumler = new Map();
  t.replaceChildren(...[...l].sort((a, b) => a.y - b.y || a.x - b.x).map((k) => {
    const yeni = taslak?.k.id === k.id, ad = k.kutu.baslik ?? k.kutu.sehir ?? KATALOG[k.kutu.tur].ad;
    const icerik = CIZ[k.kutu.tur](k.kutu, k.veri, (v) => { if (yeni) return; k.veri = v; kaydet(); });
    const d = el('section', { className: `k ${k.kutu.tur}${yeni ? ' onizleme' : ''}${secili === k.id ? ' sec' : ''}`, 'aria-label': `${KATALOG[k.kutu.tur].ad}: ${ad}`, onpointerdown: () => sec(k.id) }, el('div', { className: 'ic' }, icerik));
    if (!yeni) {
      const tasi = el('button', { className: 'tasi', textContent: '✥', title: 'Sürükle veya ok tuşlarıyla taşı', 'aria-label': `${ad} kutusunu taşı, ok tuşlarını kullan` }), boy = el('button', { className: 'boy', title: 'Sürükle veya ok tuşlarıyla boyutlandır', 'aria-label': `${ad} kutusunu boyutlandır, ok tuşlarını kullan` });
      surukle(tasi, k, d, (n, dx, dy) => ({ x: n.x + dx, y: n.y + dy })); surukle(boy, k, d, (n, dx, dy) => ({ w: n.w + dx, h: n.h + dy }));
      d.append(el('div', { className: 'tut' }, tasi, el('button', { className: 'silme', textContent: '✕', 'aria-label': `${ad} kutusunu sil`, onclick: () => sil(k) })), boy);
    }
    konumla(d, k); d.tik = icerik.tik; d.tik?.(new Date()); dugumler.set(k.id, d); return d;
  }));
  t.style.height = Math.max(0, ...l.map((k) => (k.y + k.h) * SATIR)) + 'px';
}
function surukle(tutac, k, d, hesap) {
  const uygula = (hedef) => { liste = yerlestir(liste, k.id, hedef); for (const n of liste) konumla(dugumler.get(n.id), n); };
  const bitir = (sinif) => { kaydet(); ciz(); const y = dugumler.get(k.id)?.querySelector(sinif); y?.focus(); };
  tutac.onpointerdown = (o) => {
    if (o.button) return; o.preventDefault(); sec(k.id); tutac.setPointerCapture(o.pointerId);
    const bas = liste, ilk = bas.find((x) => x.id === k.id), en = ($('tuval').clientWidth + 12) / SUTUN; let son = null;
    d.classList.add('el'); $('tuval').classList.add('tasiniyor');
    tutac.onpointermove = (h) => { const dx = Math.round((h.clientX - o.clientX) / en), dy = Math.round((h.clientY - o.clientY) / SATIR); if (son === dx + ',' + dy) return; son = dx + ',' + dy; liste = bas; uygula(hesap(ilk, dx, dy)); };
    tutac.onpointerup = tutac.onpointercancel = () => { tutac.onpointermove = tutac.onpointerup = tutac.onpointercancel = null; $('tuval').classList.remove('tasiniyor'); bitir('.' + tutac.className); };
  };
  tutac.onkeydown = (o) => { const y = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[o.key]; if (!y) return; o.preventDefault(); uygula(hesap(liste.find((x) => x.id === k.id), ...y)); bitir('.' + tutac.className); };
}
function ayarAc() {
  const a = depo.ayar() ?? {}, url = el('input', { type: 'url', value: a.url ?? HAZIR.gemini.url, required: true }), model = el('input', { type: 'text', value: a.model ?? HAZIR.gemini.model, required: true }), anahtar = el('input', { type: 'password', value: a.anahtar ?? '', autocomplete: 'off', required: true });
  const servis = el('select', { onchange: () => { url.value = HAZIR[servis.value].url; model.value = HAZIR[servis.value].model; } }, ...Object.entries(HAZIR).map(([k, h]) => el('option', { value: k, textContent: h.ad, selected: a.url === h.url })));
  const d = el('dialog', { onclose: () => d.remove() }, el('form', { onsubmit: (o) => { o.preventDefault(); if (!url.value.startsWith('https://')) return; depo.ayarYaz({ url: url.value.trim(), model: model.value.trim(), anahtar: anahtar.value.trim() }); d.close(); soyle('Model hazır.'); } }, el('h2', { textContent: 'Model ayarları' }), el('p', { textContent: 'Serbest cümleler için. İsteğin ve tuvaldeki kutular seçtiğin servise gönderilir. Anahtar bu tarayıcıda saklanır; ortak bilgisayarda kullanma.' }),
    el('label', {}, 'Servis', servis), el('label', {}, 'Adres', url), el('label', {}, 'Model', model), el('label', {}, 'API anahtarı', anahtar), el('div', { className: 'yan' }, el('button', { className: 'dugme ana', textContent: 'Kaydet' }), el('button', { type: 'button', className: 'dugme', textContent: 'Anahtarı sil', onclick: () => { depo.ayarYaz(null); d.close(); } }), el('button', { type: 'button', className: 'dugme', textContent: 'Kapat', onclick: () => d.close() }))));
  document.body.append(d); d.showModal();
}
setInterval(() => { const t = new Date(); if (dugumler) for (const d of dugumler.values()) d.tik?.(t); }, 1000);
const o = depo.oturum(); if (o) ac(o); else giris();
