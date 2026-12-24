// Z1-Z7 ve Z9'u gerçek tarayıcıda dener. Hava ve model yanıtları sahtedir, internet gerekmez.
import { chromium } from 'playwright'; import assert from 'node:assert/strict'; import { mkdir } from 'node:fs/promises'; import { sunucu } from './sunucu.mjs';
await new Promise((r) => sunucu.listen(0, '127.0.0.1', r)); await mkdir('ekranlar', { recursive: true });
const t = await chromium.launch({ executablePath: process.env.CHROME || undefined }), b = await t.newContext({ viewport: { width: 1360, height: 860 }, locale: 'tr-TR', timezoneId: 'Europe/Istanbul' }), p = await b.newPage();
const hata = []; p.on('pageerror', (h) => hata.push(h.message)); await p.clock.setFixedTime(new Date('2026-12-24T10:00:00+03:00'));
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
await p.route('https://geocoding-api.open-meteo.com/**', (r) => r.fulfill({ headers: cors, json: { results: [{ latitude: 41.3, longitude: 36.3 }] } }));
await p.route('https://api.open-meteo.com/**', (r) => r.fulfill({ headers: cors, json: { current: { temperature_2m: 9.4, weather_code: 61 }, daily: { temperature_2m_max: [11], temperature_2m_min: [5] } } }));
let model = null; await p.route('https://model.example/**', (r) => r.request().method() === 'OPTIONS' ? r.fulfill({ status: 204, headers: cors }) : model(r));
const iste = async (m) => { await p.fill('#istek', m); await p.keyboard.press('Enter'); }, evet = () => p.click('#evet'), sayi = () => p.locator('#tuval .k').count(), adres = `http://127.0.0.1:${sunucu.address().port}/`;

await p.goto(adres); await p.screenshot({ path: 'ekranlar/1-giris.png' });
await p.fill('#ad', 'Emre'); await p.keyboard.press('Enter'); await p.waitForSelector('#tuval'); assert.equal(await sayi(), 0, 'Z2 boş tuval'); await p.screenshot({ path: 'ekranlar/2-bos-tuval.png' });
await iste('15 Ocak saat 9 final için geri sayım'); assert.equal(await p.locator('.onizleme').count(), 1); assert.match(await p.innerText('.soz'), /Saklayayım mı/); await p.waitForTimeout(400); await p.screenshot({ path: 'ekranlar/3-onizleme.png' });
await p.click('#hayir'); assert.equal(await sayi(), 0, 'Z4 hayır'); await iste('15 Ocak saat 9 final için geri sayım'); await evet(); assert.equal(await sayi(), 1);
for (const m of ['Bugünkü yapılacaklarım: raporu bitir, demo videosunu çek, markete git', 'Samsun hava durumu', 'Not: Kargo 14.00\'te gelecek', 'Uyku grafiği: Pzt 7, Sal 6,5, Çar 8, Per 5, Cum 7', 'Günde 8 bardak su için sayaç', 'saat koy']) { await iste(m); await evet(); }
assert.equal(await sayi(), 7); await p.waitForSelector('text=Yağmurlu');
await iste('geri sayıma ilerleme çubuğu ekle'); await evet(); assert.equal(await p.locator('[role=progressbar]').count(), 1, 'Z6 düzenle');
await p.click('.sayac [aria-label=Artır]'); await p.click('.sayac [aria-label=Artır]'); await p.check('.yapilacak input >> nth=0');
// Z5: fareyle taşı ve boyutlandır
const kutu = p.locator('.not'), k0 = await kutu.boundingBox(); await kutu.hover(); const tut = await kutu.locator('.tasi').boundingBox();
await p.mouse.move(tut.x + 10, tut.y + 10); await p.mouse.down(); await p.mouse.move(tut.x + 10, tut.y + 320, { steps: 8 }); await p.screenshot({ path: 'ekranlar/4-tasima.png' }); await p.mouse.up(); await p.waitForTimeout(250);
const k1 = await kutu.boundingBox(); assert.ok(k1.y > k0.y + 150, 'taşındı'); const boy = await kutu.locator('.boy').boundingBox();
await p.mouse.move(boy.x + 12, boy.y + 12); await p.mouse.down(); await p.mouse.move(boy.x + 240, boy.y + 12, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(250); const k2 = await kutu.boundingBox(); assert.ok(k2.width > k1.width + 100, 'büyüdü');
await kutu.locator('.tasi').focus(); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(250); assert.ok((await kutu.boundingBox()).x > k2.x + 50, 'klavyeyle taşındı');
await p.mouse.click(1350, 700); await p.mouse.move(5, 500);
// Z7 kalıcılık
const yer = () => p.$$eval('.k', (l) => l.map((x) => [x.className.split(' ')[1], x.style.left, x.style.top, x.style.width, x.style.height]).sort().join('|')); const once = await yer(); await p.reload(); await p.waitForSelector('text=Yağmurlu'); assert.equal(await yer(), once); assert.match(await p.innerText('.sayac'), /2 \/ 8/); assert.ok(await p.isChecked('.yapilacak input >> nth=0')); await p.screenshot({ path: 'ekranlar/5-dolu-tuval.png', fullPage: true });
// Z6 sil ve geri al
await iste('hava durumunu sil'); assert.equal(await sayi(), 6); await p.click('text=Geri al'); assert.equal(await sayi(), 7);
// XSS
await iste('Not: <img src=x onerror="window.kirildi=1">'); await evet(); assert.equal(await p.evaluate(() => window.kirildi), undefined); await iste('notu sil'); assert.match(await p.innerText('.soz'), /tıkla/); await p.click('.not >> nth=1'); await iste('bunu sil'); assert.equal(await sayi(), 7);
// Z9 model hataları
await iste('moralimi düzelt'); assert.match(await p.innerText('.soz'), /anlayamadım/);
await p.click('text=Ayarlar'); await p.fill('dialog [type=url]', 'https://model.example/v1'); await p.fill('dialog [type=password]', 'test'); await p.click('dialog .ana');
for (const [y, m] of [[(r) => r.fulfill({ status: 429, headers: cors }), /sınırına/], [(r) => r.abort(), /ulaşılamadı/], [(r) => r.fulfill({ headers: cors, json: { choices: [{ message: { content: '<h1>selam</h1>' } }] } }), /anlaşılır/]]) { model = y; await iste('moralimi düzelt'); await p.waitForSelector('.soz.kotu'); assert.match(await p.innerText('.soz'), m); assert.equal(await sayi(), 7); await p.evaluate(() => document.querySelector('#soz').replaceChildren()); }
model = (r) => r.fulfill({ headers: cors, json: { choices: [{ message: { content: '{"islem":"olustur","kutu":{"tur":"not","baslik":"Bugün için","metin":"Bir adım at, gerisi gelir."}}' } }] } }); await iste('moralimi düzelt'); await p.waitForSelector('#evet'); await p.click('#hayir');
// Z1 kişiler ayrı
await p.click('text=Çıkış'); await p.fill('#ad', 'Başkası'); await p.keyboard.press('Enter'); await p.waitForSelector('#tuval'); assert.equal(await sayi(), 0); await p.click('text=Çıkış'); await p.click('.kisiler >> text=Emre'); await p.waitForSelector('.k'); assert.equal(await sayi(), 7);
await p.setViewportSize({ width: 375, height: 800 }); await p.waitForTimeout(250); assert.ok((await p.evaluate(() => document.documentElement.scrollWidth)) <= 375); await p.screenshot({ path: 'ekranlar/6-telefon.png' });
assert.deepEqual(hata, []); await t.close(); sunucu.close(); console.log('e2e geçti');
