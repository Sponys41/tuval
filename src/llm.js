import { KATALOG, kutuHatalari } from './katalog.js';
import { yerelISO } from './anlama.js';
export const HAZIR = { gemini: { ad: 'Google Gemini', url: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-flash-latest' }, openrouter: { ad: 'OpenRouter', url: 'https://openrouter.ai/api/v1', model: '' } };
const yonerge = () => `Kullanıcının Türkçe isteğini tuval işlemine çevir. HTML veya kod üretme. Yalnızca şu biçimde JSON döndür:
{"islem":"olustur|duzenle|sil|sor","id":"yalnızca duzenle ve sil için","kutu":{"tur":"...", alanlar},"mesaj":"yalnızca sor için, tek soru"}
Kutu türleri ve alanları (? isteğe bağlı): ${Object.entries(KATALOG).map(([t, k]) => `${t}(${Object.entries(k.alanlar).map(([a, d]) => `${a}${d.zorunlu ? '' : '?'}:${d.tur}`).join(', ')})`).join('; ')}
tarih "YYYY-MM-DDTHH:MM", dilim IANA adı, veri [{"ad":"Pzt","deger":7}], liste metin dizisi. Bilgi eksikse uydurma, islem "sor" kullan. duzenle için kutunun tamamını yeni haliyle ver.`;

export class ModelHatasi extends Error {}
export async function modeleSor(istek, { ayar, kutular, secili, simdi, cek = globalThis.fetch.bind(globalThis), sureMs = 15000 }) {
  let y;
  try {
    y = await cek(ayar.url.replace(/\/+$/, '') + '/chat/completions', { method: 'POST', signal: AbortSignal.timeout(sureMs), headers: { 'content-type': 'application/json', authorization: `Bearer ${ayar.anahtar}` },
      body: JSON.stringify({ model: ayar.model, temperature: 0, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: yonerge() }, { role: 'user', content: JSON.stringify({ simdi: yerelISO(simdi), secili, kutular: kutular.map(({ id, kutu }) => ({ id, kutu })), istek }) }] }) });
  } catch (h) { throw new ModelHatasi(h.name === 'TimeoutError' ? 'Model zamanında yanıt vermedi. Biraz sonra yeniden dene.' : 'Modele ulaşılamadı. İnternet bağlantını kontrol et.'); }
  if (!y.ok) throw new ModelHatasi({ 401: 'API anahtarı kabul edilmedi. Ayarlardan kontrol et.', 403: 'API anahtarı kabul edilmedi. Ayarlardan kontrol et.', 404: 'Model bulunamadı. Ayarlardan model adını kontrol et.', 429: 'Ücretsiz kullanım sınırına ulaşıldı. Biraz bekleyip yeniden dene.' }[y.status] ?? 'Model şu an yanıt vermiyor. Biraz sonra yeniden dene.');
  let v; try { const j = await y.json(); v = JSON.parse(j.choices[0].message.content.trim().replace(/^```(?:json)?\s*|\s*```$/g, '')); } catch { throw new ModelHatasi('Model anlaşılır bir yanıt vermedi. İsteği başka türlü yazmayı dene.'); }
  return islemDogrula(v, kutular);
}
// Kural katmanından da modelden de gelen her işlem buradan geçer.
export function islemDogrula(v, kutular) {
  const hata = () => { throw new ModelHatasi('Bu istekten geçerli bir kutu çıkmadı. Biraz daha ayrıntı yaz.'); };
  if (!v || typeof v !== 'object') hata();
  if (v.islem === 'sor') return { islem: 'sor', mesaj: typeof v.mesaj === 'string' && v.mesaj.trim() ? v.mesaj.slice(0, 200) : 'Biraz daha ayrıntı yazar mısın?', bekleyen: v.bekleyen };
  if (v.islem === 'sil' || v.islem === 'duzenle') if (!kutular.some((k) => k.id === v.id)) hata();
  if (v.islem === 'sil') return { islem: 'sil', id: v.id };
  if (v.islem !== 'olustur' && v.islem !== 'duzenle') hata();
  const kutu = v.kutu && typeof v.kutu === 'object' ? Object.fromEntries(Object.entries(v.kutu).filter(([, x]) => x !== null)) : null;
  if (kutuHatalari(kutu).length) hata();
  return v.islem === 'olustur' ? { islem: 'olustur', kutu } : { islem: 'duzenle', id: v.id, kutu };
}
