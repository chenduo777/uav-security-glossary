// 靜態檢查：node tests/check.mjs [stage]
// stage 1 = 骨架, 2 = 名詞資料, 3 = 正文, 4 = 視覺引導（預設全部）
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { createHash } from 'node:crypto';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const stage = Number(process.argv[2] || 4);
let fails = 0, passes = 0;
const ok = (cond, msg) => { if (cond) passes++; else { fails++; console.log('FAIL ' + msg); } };

const read = p => readFileSync(join(root, p), 'utf8');
let html = '';
try { html = read('index.html'); } catch { ok(false, 'index.html 不存在'); }

export const CHAPTERS = ['overview','levels','uav','gcs','firmware','network','rf','auth','clauses','safety','forms','index'];

// ---- stage 1：骨架 ----
const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
for (const c of CHAPTERS) ok(ids.has(c), `章節錨點 #${c} 不存在`);
const hrefs = [...html.matchAll(/href="#([^"]+)"/g)].map(m => m[1]);
for (const h of new Set(hrefs)) ok(ids.has(h), `斷連結 #${h}`);

// 案件資料不得出現在任何檔案（含 docs、tests）。只存字串長度與 SHA-256 前 16 碼，
// 讓這個檢查本身不會洩漏案件資料。
const BANNED = [[2,"c56abcfeb5fddb95"],[3,"6ba696102422cdb7"],[10,"6020fcfa1ca0ae69"],[12,"8856d0ebcf6e1b75"],[8,"310920fe4a419f2d"],[5,"76a9e8cd72fb9b2e"],[9,"9fd2e1ca96999e32"],[14,"456324811a79c473"]];
const walk = d => readdirSync(d).flatMap(f => {
  if (['.git', 'node_modules', '.superpowers'].includes(f)) return [];
  const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p];
});
const lens = [...new Set(BANNED.map(b => b[0]))];
const want = new Set(BANNED.map(b => b[0] + ':' + b[1]));
for (const f of walk(root)) {
  const t = [...readFileSync(f, 'utf8')];
  let hit = false;
  for (const L of lens) for (let i = 0; i + L <= t.length && !hit; i++) {
    const h = createHash('sha256').update(t.slice(i, i + L).join('')).digest('hex').slice(0, 16);
    if (want.has(L + ':' + h)) hit = true;
  }
  ok(!hit, `${f} 含案件資料`);
}

// ---- stage 2：名詞資料 ----
let G = [];
if (stage >= 2) {
  try {
    const ctx = { window: {} };
    vm.runInNewContext(read('glossary.js'), ctx);
    G = ctx.window.GLOSSARY || [];
  } catch (e) { ok(false, 'glossary.js 無法載入：' + e.message); }
  ok(G.length >= 60, `GLOSSARY 只有 ${G.length} 筆，至少要 60`);
  const seen = new Set();
  for (const t of G) {
    ok(t.id && !seen.has(t.id), `id 重複或缺少：${t.id}`); seen.add(t.id);
    ok(t.zh && t.def && t.ch && Array.isArray(t.forms), `${t.id} 缺 zh/def/ch/forms`);
    ok(CHAPTERS.includes(t.ch), `${t.id} 的 ch「${t.ch}」不是章節`);
  }
  for (const id of ['applicant-role', 'tiers', 'test-target', 'ch6', 'ch81'])
    ok((G.find(t => t.id === id) || {}).src === 'case', `${id} 是示範情境（案件輸入），src 應為 case`);
}

// ---- stage 3：正文 ----
if (stage >= 3) {
  const sec = id => { const m = html.match(new RegExp(`<section id="${id}"[\\s\\S]*?</section>`)); return m ? m[0] : ''; };
  for (const c of CHAPTERS) ok(/<h2/.test(sec(c)), `#${c} 沒有 h2`);
  const clauses = ['6.2.1','6.2.2','6.2.3','6.3.1','6.3.2','6.4.1','6.5.1','8.1.1','8.1.2','8.1.3','8.1.4','8.1.5','8.2.1','8.2.2','8.2.3','8.2.4','8.2.5','8.2.6'];
  const cs = sec('clauses');
  for (const c of clauses) ok(cs.includes(`data-clause="${c}"`), `條文卡 ${c} 不存在`);
  const rows = (sec('forms').match(/<tr class="map"/g) || []).length;
  ok(rows >= 15, `三表對照表只有 ${rows} 列，至少 15`);
}

// ---- stage 4：視覺引導 ----
if (stage >= 4) {
  const hero = (html.match(/<figure[^>]*id="hero"[\s\S]*?<\/figure>/) || [''])[0];
  const terms = [...hero.matchAll(/data-term="([^"]+)"/g)].map(m => m[1]);
  ok(new Set(terms).size >= 10, `視覺引導熱點只有 ${new Set(terms).size} 個，至少 10`);
  const gids = new Set(G.map(t => t.id));
  for (const t of terms) ok(gids.has(t), `熱點 data-term="${t}" 不在 GLOSSARY`);
  // 3D 模型
  const hot3d = [...html.matchAll(/class="hot" href="#t-([^"]+)" data-term="([^"]+)"/g)];
  ok(hot3d.length >= 10, `3D 熱點只有 ${hot3d.length} 個，至少 10`);
  for (const [, h, t] of hot3d) ok(h === t && gids.has(t), `3D 熱點 ${t} 連結不符或不在 GLOSSARY`);
  ok(/<script type="module" src="assets\/uav3d.js\?v=[0-9a-f]{10}"><\/script>/.test(html), '沒有載入 assets/uav3d.js');
  let bundle = ''; try { bundle = read('assets/uav3d.js'); } catch {}
  ok(bundle.length > 100000 && bundle.includes('uav3d-defs'), 'assets/uav3d.js 不存在或不是打包後的模型程式');
}

console.log(`${fails ? 'FAILED' : 'PASSED'}: ${passes} passed, ${fails} failed (stage ${stage})`);
process.exit(fails ? 1 : 0);
