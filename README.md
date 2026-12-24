# Tuval

Boş başlar, yazdıkça sana özel bir sayfaya dönüşür. YZM301 bonus ödev, 2. kısım.

- **Canlı link:** https://sponys41.github.io/tuval/
- **Demo videosu:** https://youtu.be/akzo4oJBLD4

| Boş tuval | Dolu tuval |
|---|---|
| ![Boş](ekranlar/2-bos-tuval.png) | ![Dolu](ekranlar/5-dolu-tuval.png) |

## Çalıştırma

```bash
npm start      # http://localhost:4190, bağımlılık yok
npm test       # 13 test
npm run golden # 10 niyetlik golden set
```

Tarayıcı testi: `npm install && npx playwright install chromium && npm run e2e`

Yayın: GitHub'da **Settings > Pages > Source: GitHub Actions**. Her push'ta test edilir, geçerse yayınlanır.

## Nasıl çalışır

```
istek ─> 1. kural katmanı (LLM yok, ~1 ms) ── anladıysa ──┐
              │ anlamadıysa                               v
              └─> 2. LLM, temperature 0 ─> JSON ─> şema doğrulama ─> önizleme ─> "Saklayayım mı?" ─> tuval
```

LLM **HTML veya kod üretmez**. 8 kutudan birini seçip alanlarını doldurur: geri sayım, yapılacaklar, not, saat, hava durumu, bağlantı, sayaç, grafik. Çizimi hazır bileşenler yapar. Şemaya uymayan, tanınmayan alan içeren veya `javascript:` adresi taşıyan tanım reddedilir.

Kural katmanı sayesinde canlı link API anahtarı olmadan da denenebilir. Serbest cümleler için ziyaretçi kendi anahtarını **Ayarlar**'dan girer (Gemini, OpenRouter veya OpenAI uyumlu herhangi bir servis). Repoda anahtar yoktur.

| Şart | Karşılığı |
|---|---|
| Z1 Giriş | Kullanıcı adıyla yerel oturum, her adın ayrı tuvali var |
| Z2 Boş tuval | İlk girişte kutu yok |
| Z3 Niyetten kutu | Yazarak, destekleyen tarayıcıda konuşarak |
| Z4 Onay | Önizleme, Evet veya Hayır |
| Z5 Taşı, boyutlandır | Fare, dokunma ve ok tuşları; altta kalan kutular aşağı kayar |
| Z6 Düzenle, sil | "geri sayıma ilerleme çubuğu ekle", "notu sil", geri alma |
| Z7 Kalıcılık | localStorage; konum, boyut ve kutu içi veriler |
| Z8 Yayın | GitHub Pages iş akışı hazır |
| Z9 Hata yönetimi | 401, 404, 429, kopan bağlantı, zaman aşımı ve bozuk yanıtta anlaşılır mesaj |

## Test sonuçları

| Test | Sonuç |
|---|---|
| Golden set, kural katmanı | tür 10/10, birebir 10/10 |
| Golden set, gerçek model | **henüz ölçülmedi** (`LLM_URL`, `LLM_MODEL`, `LLM_ANAHTAR` ile `npm run golden`) |
| Determinizm | 3 çalıştırmada aynı SHA-256 |
| Metamorfik | fazla boşluk, büyük harf, Türkçe karaktersiz yazım: hepsinde aynı tür |
| Izgara | 2000 rastgele hamlede çakışma ve taşma yok (tohum 42) |
| Uçtan uca | Z1-Z7 ve Z9 gerçek tarayıcıda geçti |

Kural katmanı golden sete bakılarak yazıldı, bu yüzden 10/10 beklenen bir sonuçtur ve her cümleyi anladığı anlamına gelmez.

**Sorgu maliyeti:** kural katmanında 0. Model kullanılırsa istek başına bir çağrı yapılır, ücreti seçilen servise bağlıdır ve ölçülmedi.

## Bilinen sınırlar

- Şifre yoktur. Aynı tarayıcıyı kullanan herkes tuvalleri görebilir.
- Tuval başka cihaza taşınmaz.
- Telefonda kutular tek sütun olur, taşıma ve boyutlandırma masaüstündedir.
- Hava durumu [Open-Meteo](https://open-meteo.com) servisinden gelir. Testte sahte yanıtla denendi.

## Yapay zekâ beyanı

- Kod ve testler Claude ile hazırlandı.
- Golden test bir hatayı yakaladı: "Sal 6,5" iki ayrı değer sanılıyordu, ondalık virgül düzeltildi.
- Uçtan uca test, telefonda sayfanın yana taştığını gösterdi, düzeltildi.

Yazı tipi: Onest (SIL Open Font License).
