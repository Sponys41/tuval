export const SUTUN = 12, EN_AZ_W = 2, EN_COK_H = 8;
const cakisir = (a, b) => a.id !== b.id && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
export const cakismaVar = (l) => l.some((a, i) => l.slice(i + 1).some((b) => cakisir(a, b)));
export const sikistir = (k) => { const w = Math.min(SUTUN, Math.max(EN_AZ_W, Math.round(k.w))), h = Math.min(EN_COK_H, Math.max(1, Math.round(k.h))); return { ...k, w, h, x: Math.min(SUTUN - w, Math.max(0, Math.round(k.x))), y: Math.max(0, Math.round(k.y)) }; };
export function bosYer(l, w, h) { for (let y = 0; ; y++) for (let x = 0; x + w <= SUTUN; x++) if (!l.some((k) => cakisir({ id: null, x, y, w, h }, k))) return { x, y }; }
// Taşınan kutu bırakıldığı yerde kalır; altında kalanlar aşağı iner. Girdi değişmez.
export function yerlestir(l, id, hedef) {
  const sabit = sikistir({ ...l.find((k) => k.id === id), ...hedef }), konan = [sabit];
  for (const k of l.filter((x) => x.id !== id).sort((a, b) => a.y - b.y || a.x - b.x)) { const n = { ...k }; while (konan.some((o) => cakisir(n, o))) n.y++; konan.push(n); }
  return l.map((k) => konan.find((n) => n.id === k.id));
}
