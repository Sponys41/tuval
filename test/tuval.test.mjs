import test from 'node:test'; import assert from 'node:assert/strict'; import { readFile } from 'node:fs/promises'; import { createHash } from 'node:crypto';
import { yerelAnla, yerelISO } from '../src/anlama.js'; import { kutuHatalari } from '../src/katalog.js'; import { modeleSor, islemDogrula, ModelHatasi } from '../src/llm.js'; import { bosYer, yerlestir, cakismaVar, SUTUN } from '../src/izgara.js'; import { depoKur } from '../src/depo.js'; import { kalan, oran } from '../src/kutular.js';
const golden = JSON.parse(await readFile(new URL('../golden/golden.json', import.meta.url))), simdi = new Date(golden.simdi), an = (m, ek = {}) => yerelAnla(m, { simdi, ...ek });
const kutular = [{ id: 'k1', kutu: { tur: 'geri_sayim', baslik: 'Final sınavı', hedef: '2027-01-15T09:00' } }, { id: 'k2', kutu: { tur: 'yapilacak', baslik: 'Bugün', maddeler: ['a'] } }, { id: 'k3', kutu: { tur: 'not', metin: 'x' } }, { id: 'k4', kutu: { tur: 'not', metin: 'y' } }];

test('golden: 10 niyetin hepsi beklenen kutuya dönüşür ve şemaya uyar', () => { for (const v of golden.vakalar) { const r = an(v.niyet); assert.deepEqual(r?.kutu, v.beklenen, v.niyet); assert.deepEqual(kutuHatalari(r.kutu), []); } });
test('determinizm: üç çalıştırmanın SHA-256 özeti aynı', () => { const o = () => createHash('sha256').update(JSON.stringify(golden.vakalar.map((v) => an(v.niyet)))).digest('hex'); const a = o(); assert.equal(o(), a); assert.equal(o(), a); });
test('metamorfik: boşluk, büyük harf ve Türkçe karaktersiz yazım aynı türü verir', () => {
  const duz = (m) => m.replace(/[çğıöşüÇĞİÖŞÜ]/g, (h) => 'cgiosuCGIOSU'['çğıöşüÇĞİÖŞÜ'.indexOf(h)]);
  for (const { niyet, beklenen } of golden.vakalar) for (const [ad, f] of Object.entries({ bosluk: (m) => `  ${m.replaceAll(' ', '   ')} `, buyuk: (m) => (m.includes('http') ? m : m.toLocaleUpperCase('tr')), duz })) assert.equal(an(f(niyet))?.kutu?.tur, beklenen.tur, `${ad}: ${f(niyet)}`);
});
test('eksik bilgi uydurulmaz, sorulur ve cevapla birleşir', () => { const r = an('Final için geri sayım koy'); assert.equal(r.islem, 'sor'); assert.equal(an(`${r.bekleyen} 15 Ocak saat 9`).kutu.hedef, '2027-01-15T09:00'); assert.equal(an('hava durumu').islem, 'sor'); });
test('olmayan tarih kabul edilmez', () => { assert.equal(an('31 Şubat için geri sayım').islem, 'sor'); assert.equal(an('5 Ocak saat 27 geri sayım').islem, 'sor'); });
test('geçmiş gün gelecek yıla kayar', () => assert.equal(an('3 Mart geri sayım').kutu.hedef, '2027-03-03T00:00'));
test('düzenleme ve silme doğru kutuyu bulur, belirsizse sorar', () => {
  const d = an('geri sayıma ilerleme çubuğu ekle', { kutular }); assert.deepEqual([d.islem, d.id, d.kutu.ilerleme, d.kutu.baslangic], ['duzenle', 'k1', true, yerelISO(simdi)]);
  assert.deepEqual(an('yapılacaklara ekle: süt, ekmek', { kutular }).kutu.maddeler, ['a', 'süt', 'ekmek']);
  assert.deepEqual(an('final sınavını sil', { kutular }), { islem: 'sil', id: 'k1' });
  assert.equal(an('notu sil', { kutular }).islem, 'sor'); assert.equal(an('notu sil', { kutular, secili: 'k4' }).id, 'k4'); assert.equal(an('bunu sil', { kutular, secili: 'k2' }).id, 'k2'); assert.equal(an('hava durumunu sil', { kutular, secili: 'k2' }).islem, 'sor');
});
test('anlaşılmayan istek LLM katmanına bırakılır', () => assert.equal(an('moralimi düzeltecek bir şey yap'), null));
test('şema: tehlikeli ve bozuk tanımlar reddedilir', () => { for (const k of [null, {}, { tur: 'html', kod: '<script>' }, { tur: '__proto__' }, { tur: 'baglanti', baslik: 'x', adres: 'javascript:alert(1)' }, { tur: 'not', metin: 'x', onclick: 'y' }, { tur: 'saat', baslik: 'x', dilim: 'Mars/Us' }, { tur: 'geri_sayim', baslik: 'x', hedef: 'yarın' }, { tur: 'grafik', baslik: 'x', veri: [{ ad: 'a', deger: NaN }] }, { tur: 'yapilacak', baslik: 'x', maddeler: [] }]) assert.ok(kutuHatalari(k).length, JSON.stringify(k)); });
test('model: hata, zaman aşımı, bozuk ve şema dışı yanıt anlaşılır mesaja döner', async () => {
  const sor = (cek) => modeleSor('x', { ayar: { url: 'https://x', model: 'm', anahtar: 'a' }, kutular: [], simdi, cek }), ic = (content) => async () => ({ ok: true, json: async () => ({ choices: [{ message: { content } }] }) });
  for (const c of [async () => ({ ok: false, status: 429 }), async () => ({ ok: false, status: 500 }), async () => { throw Object.assign(new Error(), { name: 'TimeoutError' }); }, async () => { throw new TypeError(); }, ic('merhaba'), ic('null'), ic('{"islem":"olustur","kutu":{"tur":"html"}}'), ic('{"islem":"sil","id":"yok"}'), async () => ({ ok: true, json: async () => ({}) })]) await assert.rejects(sor(c), ModelHatasi);
  assert.deepEqual(await sor(ic('```json\n{"islem":"olustur","kutu":{"tur":"not","metin":"Selam","baslik":null}}\n```')), { islem: 'olustur', kutu: { tur: 'not', metin: 'Selam' } });
  let g; await sor(async (_u, o) => { g = JSON.parse(o.body); return ic('{"islem":"sor","mesaj":"?"}')(); }); assert.equal(g.temperature, 0);
  assert.throws(() => islemDogrula({ islem: 'patlat' }, []), ModelHatasi);
});
test('ızgara: 2000 rastgele taşıma ve boyutlandırmada kutular çakışmaz, tuvalden çıkmaz', () => {
  let t = 42; const r = (n) => (t = (t * 1103515245 + 12345) % 2147483648) % n; let l = [];
  for (let i = 0; i < 8; i++) { const w = 2 + r(5), h = 1 + r(3); l.push({ id: 'k' + i, w, h, ...bosYer(l, w, h) }); }
  for (let i = 0; i < 2000; i++) { const id = 'k' + r(8), h = r(2) ? { x: r(20) - 4, y: r(20) - 4 } : { w: r(18) - 2, h: r(14) - 2 }, once = JSON.stringify(l), y = yerlestir(l, id, h); assert.equal(JSON.stringify(l), once); l = y; assert.ok(!cakismaVar(l)); for (const k of l) assert.ok(k.x >= 0 && k.y >= 0 && k.x + k.w <= SUTUN && k.h >= 1); }
});
test('depo: kişiler ayrıdır, bozuk kayıt sayfayı çökertmez', () => {
  const m = new Map(), d = depoKur({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }), iyi = { id: 'k1', x: 0, y: 0, w: 3, h: 2, kutu: { tur: 'not', metin: 'a' }, veri: {} };
  d.kaydet('Işıl', [iyi]); assert.deepEqual(d.tuval('ışıl'), [iyi]); assert.deepEqual(d.tuval('Emre'), []);
  m.set('tuval:tuval:emre', '{bozuk'); assert.deepEqual(d.tuval('Emre'), []); d.kaydet('Emre', [iyi, null, { ...iyi, kutu: { tur: 'html' } }, { ...iyi, x: 'a' }]); assert.equal(d.tuval('Emre').length, 1);
});
test('geri sayım hesabı sınır değerlerde doğru', () => { const h = '2027-01-15T09:00', t = +new Date(h); assert.deepEqual(kalan(h, t - 86400000), { bitti: false, gun: 1, saat: 0, dk: 0 }); assert.equal(kalan(h, t - 1).bitti, false); assert.equal(kalan(h, t).bitti, true); assert.equal(oran('2027-01-15T07:00', h, t - 3600000), 0.5); assert.equal(oran(h, h, t), 1); });
