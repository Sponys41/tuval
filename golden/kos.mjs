// npm run golden  |  Modelle: LLM_URL=... LLM_MODEL=... LLM_ANAHTAR=... npm run golden
import { readFile } from 'node:fs/promises'; import { yerelAnla } from '../src/anlama.js'; import { modeleSor } from '../src/llm.js';
const g = JSON.parse(await readFile(new URL('golden.json', import.meta.url))), simdi = new Date(g.simdi), e = process.env, model = e.LLM_ANAHTAR && { url: e.LLM_URL, model: e.LLM_MODEL, anahtar: e.LLM_ANAHTAR };
let tur = 0, tam = 0;
for (const v of g.vakalar) { let k = null; try { k = (model ? await modeleSor(v.niyet, { ayar: model, kutular: [], simdi }) : yerelAnla(v.niyet, { simdi }))?.kutu; } catch (h) { console.log('  hata:', h.message); } const a = k?.tur === v.beklenen.tur, b = JSON.stringify(k) === JSON.stringify(v.beklenen); tur += a; tam += b; console.log(`${b ? 'tam ' : a ? 'tür ' : 'YOK '} ${v.niyet}`); }
console.log(`${model ? e.LLM_MODEL : 'kural katmanı'}: tür ${tur}/${g.vakalar.length}, birebir ${tam}/${g.vakalar.length}`);
