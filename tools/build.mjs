// 產生 index.html：node tools/build.mjs
// src/page.html 是版型，glossary.js 是名詞資料，這支程式把兩者合成靜態頁，
// 讓名詞卡在沒有 JavaScript 時也看得到。
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { createHash } from 'node:crypto';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = p => readFileSync(join(root, p), 'utf8');
const ctx = { window: {} };
vm.runInNewContext(read('glossary.js'), ctx);
const { GLOSSARY: G, FORMS, SOURCES } = ctx.window;
const byId = Object.fromEntries(G.map(t => [t.id, t]));
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const link = id => { if (!byId[id]) throw new Error('未知名詞 ' + id); return `#t-${id}`; };

/* ---------- 名詞卡 ---------- */
const srcTag = s => s && SOURCES[s] ? `<span class="src" title="${esc(SOURCES[s].desc)}">${SOURCES[s].icon} ${esc(SOURCES[s].label)}</span>` : '';
const card = t => `<article class="term" id="t-${t.id}">
  <h4>${esc(t.zh)}${t.abbr ? `<span class="ab">${esc(t.abbr)}</span>` : ''}</h4>
  <div class="en">${esc(t.en)}</div>
  <p class="def">${esc(t.def)}</p>
  ${t.analogy ? `<p class="ana">${esc(t.analogy)}</p>` : ''}
  ${t.forms.length ? `<div class="fm">${t.forms.map(f => `<span class="chip ${f.f}" title="${esc(FORMS[f.f].name)}">${esc(FORMS[f.f].short)} p${f.p}・${esc(f.field)}</span>`).join('')}</div>` : ''}
  ${t.if800 ? `<div class="ex"><b>IF800</b>${esc(t.if800)}${srcTag(t.src)}</div>` : ''}
</article>`;
const termsFor = ch => `<h3>本章名詞</h3>\n<div class="terms">\n${G.filter(t => t.ch === ch).map(card).join('\n')}\n</div>`;

/* ---------- 首頁視覺引導 ---------- */
const HOT = [
  // [編號, 名詞 id, 標題, IF800 值, 表單位置, 點位 x, y]；左右各 6 個，依點位高低排序避免引線交叉
  [1, 'gnss', '衛星定位 GNSS', '雙 Here4（u-blox F9P）', '申請書 p3', 520, 332],
  [2, 'ardupilot', '飛控韌體', 'ArduPilot 4.5.6', '自宣表 p1・OnSec p3', 522, 412],
  [3, 'fc', '飛行控制模組（飛控）', 'Cube Orange+', '申請書 p3・自宣表 p1', 572, 420],
  [4, 'remote-id', '遠端識別 Remote ID', 'nRF52840 藍牙晶片', '規格表', 508, 470],
  [5, 'comm-module', '通訊模組（機載）', '需廠商提供', '申請書 p3–4', 612, 470],
  [6, 'payload', '酬載／攝影', '可換裝，相機未寫', '自宣表 p2', 560, 520],
  [7, 'mavlink', '通訊協定 MAVLink', '2.4 GHz 鏈路', '申請書 p4', 760, 252],
  [8, 'encryption', '無線通訊加密', 'AES-128／FIPS 140-3', '自宣表 p2・OnSec p4', 812, 300],
  [9, 'port', '通訊埠 Port', 'UDP 14550', '自宣表 p1・OnSec p5', 868, 352],
  [10, 'authn', '身分鑑別', '需廠商提供', '自宣表 p2・OnSec p5', 1030, 380],
  [11, 'gcs-sw', '地面站軟體', 'IGC 1.6.13', '自宣表 p1・OnSec p3', 955, 418],
  [12, 'gcs', '地面控制站 GCS', 'Aerora GS-ONE', '申請書 p6・OnSec p2', 975, 500]
];
// 每個熱點對應圖上亮起的部件
const PART = { fc: 'p-fc', gnss: 'p-gnss', 'comm-module': 'p-comm', 'remote-id': 'p-rid', payload: 'p-pay', ardupilot: 'p-fw',
  gcs: 'p-gcs', 'gcs-sw': 'p-screen', mavlink: 'p-link', encryption: 'p-lock', port: 'p-port', authn: 'p-auth' };

function hero() {
  const o = [];
  o.push(`<svg viewBox="0 0 1500 840" xmlns="http://www.w3.org/2000/svg" font-family="'Noto Sans TC','Microsoft JhengHei',sans-serif" role="img" aria-label="無人機與地面控制站的互動解剖圖">`);
  o.push(`<rect width="1500" height="840" fill="#07090d"/><g stroke="#121a26"><path d="M0 420h1500M375 0v840M750 0v840M1125 0v840"/></g>`);
  o.push(`<text x="330" y="70" font-size="12" letter-spacing="4" fill="#4d6478" font-weight="700">UAV SYSTEM ・ 模擬解剖圖</text>`);
  o.push(`<text x="330" y="94" font-size="22" font-weight="800" fill="#e8f4f8">一套無人機系統 = 天上的機體 ＋ 地上的控制站 ＋ 中間的無線鏈路</text>`);
  // ---- 無人機（俯視） ----
  const arms = [[440, 300], [680, 300], [440, 540], [680, 540]];
  o.push(`<g class="drone">`);
  for (const [x, y] of arms) o.push(`<line x1="560" y1="420" x2="${x}" y2="${y}" stroke="#2c3b50" stroke-width="18" stroke-linecap="round"/>`);
  for (const [x, y] of arms) o.push(`<circle cx="${x}" cy="${y}" r="74" fill="#0e1622" stroke="#24364d" stroke-width="2" stroke-dasharray="4 6"/><circle cx="${x}" cy="${y}" r="16" fill="#2c3b50"/><g stroke="#4d6478" stroke-width="5" stroke-linecap="round"><line x1="${x - 60}" y1="${y - 10}" x2="${x + 60}" y2="${y + 10}"><animateTransform attributeName="transform" type="rotate" from="0 ${x} ${y}" to="360 ${x} ${y}" dur="0.9s" repeatCount="indefinite"/></line></g>`);
  o.push(`<rect x="488" y="350" width="144" height="150" rx="18" fill="#152234" stroke="#35506f" stroke-width="2"/>`);
  o.push(`<rect class="part p-bat" x="500" y="436" width="120" height="22" rx="4" fill="#1d2d42"/>`);
  o.push(`<g class="part p-fc"><rect x="548" y="396" width="48" height="48" rx="4" fill="#1b4a5a" stroke="#3fd6ee"/><text x="572" y="425" text-anchor="middle" font-size="13" font-weight="800" fill="#bff3fb">FC</text></g>`);
  o.push(`<g class="part p-fw"><rect x="502" y="398" width="40" height="28" rx="3" fill="#2a2440" stroke="#9b8cff"/><text x="522" y="417" text-anchor="middle" font-size="12" font-weight="800" fill="#d6ceff">{ }</text></g>`);
  o.push(`<g class="part p-gnss"><circle cx="520" cy="332" r="20" fill="#2b3a25" stroke="#9ad06b" stroke-width="2"/><circle cx="600" cy="332" r="20" fill="#2b3a25" stroke="#9ad06b" stroke-width="2"/><text x="560" y="304" text-anchor="middle" font-size="11" fill="#9ad06b">GNSS ×2</text></g>`);
  o.push(`<g class="part p-comm"><rect x="594" y="460" width="36" height="24" rx="3" fill="#3a2b1d" stroke="#f0a04b"/><line x1="625" y1="462" x2="660" y2="420" stroke="#f0a04b" stroke-width="2"/><circle cx="660" cy="420" r="4" fill="#f0a04b"/></g>`);
  o.push(`<g class="part p-rid"><rect x="494" y="462" width="28" height="18" rx="3" fill="#232f45" stroke="#7aa7ff"/></g>`);
  o.push(`<g class="part p-pay"><circle cx="560" cy="520" r="18" fill="#1a1f2b" stroke="#c8d3e0" stroke-width="2"/><circle cx="560" cy="520" r="7" fill="#3fd6ee"/></g>`);
  o.push(`</g>`);
  // ---- 無線鏈路 ----
  o.push(`<g class="part p-link"><path d="M664 410 Q 770 200 880 400" fill="none" stroke="#1f6f86" stroke-width="3"/>`);
  o.push(`<path class="flow" d="M664 410 Q 770 200 880 400" fill="none" stroke="#3fd6ee" stroke-width="3"/>`);
  o.push(`<path class="flow rev" d="M672 418 Q 770 222 872 408" fill="none" stroke="#9ad06b" stroke-width="2" opacity=".8"/></g>`);
  o.push(`<text x="700" y="232" font-size="12" fill="#6b8aa3">指令 ↓　遙測 ↑</text>`);
  o.push(`<g class="part p-lock"><rect x="826" y="288" width="22" height="18" rx="3" fill="#ffd166"/><path d="M830 289 v-6 a7 7 0 0 1 14 0 v6" fill="none" stroke="#ffd166" stroke-width="3"/></g>`);
  // ---- 地面站 ----
  o.push(`<g class="part p-gcs"><rect x="860" y="350" width="230" height="150" rx="22" fill="#1a2433" stroke="#4d6478" stroke-width="2"/>`);
  o.push(`<circle cx="884" cy="470" r="14" fill="#2c3b50" stroke="#6b8aa3"/><circle cx="1066" cy="470" r="14" fill="#2c3b50" stroke="#6b8aa3"/></g>`);
  o.push(`<g class="part p-screen"><rect x="900" y="362" width="150" height="96" rx="4" fill="#0c2a33" stroke="#3fd6ee"/>`);
  o.push(`<path d="M912 440 l25 -30 l22 18 l30 -34 l25 20" fill="none" stroke="#3fd6ee" stroke-width="2"/><text x="912" y="378" font-size="11" fill="#9fdcea" font-weight="700">IGC</text></g>`);
  o.push(`<g class="part p-auth"><rect x="1016" y="368" width="28" height="22" rx="3" fill="#13223a" stroke="#ff8fa3"/><text x="1030" y="384" text-anchor="middle" font-size="11" fill="#ff8fa3">***</text></g>`);
  o.push(`<g class="part p-port"><rect x="848" y="378" width="40" height="16" rx="3" fill="#13223a" stroke="#9ad06b"/><text x="868" y="390" text-anchor="middle" font-size="9.5" fill="#9ad06b">:14550</text></g>`);
  o.push(`<text x="975" y="540" text-anchor="middle" font-size="13" fill="#6b8aa3">GS-ONE 手持地面站（兼作遙控器）</text>`);
  o.push(`<text x="560" y="640" text-anchor="middle" font-size="13" fill="#6b8aa3">IF800 四軸多旋翼（俯視）</text>`);
  o.push(`<text x="330" y="790" font-size="12" fill="#5d7080">示意圖，非實際比例。零件與數值依 IF800 公開規格表；「需廠商提供」表示公開資料查不到。</text>`);
  // ---- 標籤卡與熱點 ----
  HOT.forEach(([n, id, title, val, where, px, py], i) => {
    const left = n <= 6;
    const cx = left ? 24 : 1206, cy = 120 + (i % 6) * 112, w = 270, h = 98;
    const ax = left ? cx + w : cx, ay = cy + h / 2;
    o.push(`<a href="${link(id)}" aria-label="${esc(title)}"><g class="hs" data-term="${id}" data-part="${PART[id]}">`);
    o.push(`<path d="M${ax} ${ay} L${px} ${py}" stroke="rgba(255,255,255,.28)" stroke-width="1.1" fill="none"/>`);
    o.push(`<rect class="card" x="${cx}" y="${cy}" width="${w}" height="${h}" rx="6" fill="#101a28" stroke="#2a3a50"/>`);
    o.push(`<circle cx="${cx + 22}" cy="${cy + 26}" r="12" fill="#3fd6ee"/><text x="${cx + 22}" y="${cy + 31}" text-anchor="middle" font-size="13" font-weight="800" fill="#0d1420">${n}</text>`);
    o.push(`<text x="${cx + 42}" y="${cy + 31}" font-size="15" font-weight="800" fill="#e8f4f8">${esc(title)}</text>`);
    o.push(`<text x="${cx + 42}" y="${cy + 56}" font-size="13" font-weight="700" fill="#3fd6ee">IF800：${esc(val)}</text>`);
    o.push(`<text x="${cx + 42}" y="${cy + 78}" font-size="11.5" fill="#6b8aa3">${esc(where)}</text>`);
    o.push(`<circle class="dot" cx="${px}" cy="${py}" r="13" fill="#3fd6ee" stroke="#0d1420" stroke-width="2.5"/><text x="${px}" y="${py + 5}" text-anchor="middle" font-size="13" font-weight="800" fill="#0d1420" pointer-events="none">${n}</text>`);
    o.push(`</g></a>`);
  });
  o.push(`</svg>`);
  // 淺色底配色
  const PAL = { '#07090d': '#f6f3ec', '#121a26': '#e6e1d6', '#101a28': '#ffffff', '#2a3a50': '#d3ccbc', '#e8f4f8': '#1c1f26',
    '#4d6478': '#6b7483', '#5d7080': '#6b7483', '#3fd6ee': '#0e6e8c', '#0d1420': '#ffffff', 'rgba(255,255,255,.28)': 'rgba(28,31,38,.3)' };
  return o.join('\n').replace(/#07090d|#121a26|#101a28|#2a3a50|#e8f4f8|#4d6478|#5d7080|#3fd6ee|#0d1420|rgba\(255,255,255,\.28\)/g, m => PAL[m]);
}
const HOT3D = [...HOT, [13, 'flight-time', '飛行電池', '最大運行 54 分鐘', 'OnSec p5（6.2.3）']];
const hot3d = HOT3D.map(([n, id, title]) => `        <a class="hot" href="${link(id)}" data-term="${id}" aria-label="${esc(title)}">${n}</a>`).join('\n');
const legend3d = HOT3D.map(([n, id, title, val]) => `        <li><a href="${link(id)}" data-term="${id}"><span class="n">${n}</span>${esc(title)}<small>IF800：${esc(val)}</small></a></li>`).join('\n');
const heroDefs = Object.fromEntries(HOT3D.map(([, id]) => [id, { zh: byId[id].zh, def: byId[id].def }]));
const defsJson = JSON.stringify(heroDefs).replace(/</g, '\\u003c');

/* ---------- 條文卡 ---------- */
const CL = [
  ['6.2.1', '身分鑑別', 'authn', '地面站的登入機制夠不夠強：有沒有預設弱密碼、能不能被暴力猜密碼。', '勾選地面站軟體是否結合作業系統；角色與權限對照表、每個角色的帳密。', '勾「結合作業系統」（GS-ONE 跑 Android 14）；權限表需廠商提供。', 'OnSec p5・申請書 p6'],
  ['6.2.2', '網路服務埠檢測', 'port-scan', '掃描地面站實際開了哪些埠，和宣告的比對，有沒有多開不必要的服務。', '軟體使用的 TCP／UDP／動態埠；結合作業系統時，另列 OS 的 WAN、LAN 埠。', 'UDP 14550（MAVLink）；其餘需廠商提供或實測。', 'OnSec p5・申請書 p6'],
  ['6.2.3', '系統異常流量', 'abnormal-traffic', '讓系統實際運作，監看有沒有連到宣告以外的 IP（例如偷偷回傳）。', '網路架構圖（每個元件的 IP 與用途）、無人機最大運行時間。', '最大運行時間 54 分鐘；架構圖需廠商提供。', 'OnSec p5・申請書 p4、p6'],
  ['6.3.1', '惡意程式', 'malware', '地面站軟體有沒有夾帶病毒、木馬、後門。', '地面控制站的軟體（安裝檔）。', '提供 GS-ONE 上的 IGC APK（檔案需廠商提供）。', 'OnSec p5・申請書 p6'],
  ['6.3.2', '弱點掃描', 'vuln-scan', '用掃描工具找已知弱點：過舊的元件、錯誤設定。', '網路架構圖，含各元件 IP 與用途。', 'GS-ONE 介面：Wi-Fi 6E、藍牙、5G、USB（SRM930 規格書）。', 'OnSec p5・申請書 p6'],
  ['6.4.1', '無線通訊安全', 'encryption', '無人機與地面站之間的無線傳輸有沒有加密。', '無線通訊規格文件（通訊模組 Datasheet）；初階無法加密者，提供外盒或手冊資訊。', 'IF800 規格表：2.4 GHz、AES-128、FIPS 140-3。', 'OnSec p6・申請書 p4、p6'],
  ['6.5.1', '韌體更新安全', 'update-channel', '地面站能不能更新韌體，更新管道有沒有寫在手冊或外盒上。', '更新文件、更新檔；手冊或外盒何處載明。沒載明即不通過。', '支援（SRM930 可 USB 更新）；原廠線上文件載明 IGC 更新步驟。', 'OnSec p6'],
  ['8.1.1', '衛星定位系統強化能力', 'gnss-harden', '定位系統有沒有強化，例如多星系、多頻、多組接收器。', '依實驗室要求，多為實測。', '雙 Here4，支援 GPS、GLONASS、Galileo、北斗。', 'OnSec p1 註明'],
  ['8.1.2', '衛星定位系統干擾處理能力', 'jamming', '衛星訊號被干擾時，無人機能否偵測並安全處理。', '依實驗室要求，多為實測。', '由實驗室實測。', 'OnSec p1 註明'],
  ['8.1.3', '取得行動 APP 基本資安標章', 'mas', '地面站如果是手機 App，要先取得 MAS 標章。', '勾選是否為 Mobile APP；是的話提供 App 與 MAS 標章。', '勾「不是 Mobile APP」（GS-ONE 為專用手持設備）。', 'OnSec p7・申請書 p6'],
  ['8.1.4', '無線通訊失效處理能力', 'failsafe', '和地面站失聯時，無人機會不會自動迫降或返航。', '無人機飛行中失去訊號、執行迫降或返航的影片。', '具備 RTL、Land 模式；失聯行為影片需廠商提供。', 'OnSec p7'],
  ['8.1.5', '韌體已知漏洞檢測', 'cve', '飛控韌體有沒有已公開的漏洞（CVE）。', '韌體更新機制文件、無人機飛控韌體檔。', '勾「支援韌體更新」；ArduPilot 韌體檔需廠商提供。', 'OnSec p7・申請書 p4'],
  ['8.2.1', '數據儲存安全', 'data-storage', '地面站儲存的飛行軌跡等資料有沒有加密保護。', '儲存位置、匯出的軌跡檔、解密算法與參數、加解密程式碼截圖。', '不送測，留空。', 'OnSec p7・申請書 p4、p7'],
  ['8.2.2', '命令連結之認證機制', 'c2-link', '地面站送指令的通道能不能被冒充。', '無人機與地面站配對的操作文件。', '不送測，留空。', 'OnSec p7・申請書 p4、p7'],
  ['8.2.3', '工程除錯介面', 'debug-if', '出貨後是否還留著能進系統的除錯介面。', '是否支援除錯模式、進入方法；外露介面的用途與功能。', '不送測，留空。', 'OnSec p7・申請書 p4'],
  ['8.2.4', '原始碼安全掃描', 'source-scan', '直接分析地面站原始碼找漏洞。', '地面站原始碼，無法提供則現場交付。', '不送測，留空。', 'OnSec p7・申請書 p4、p7'],
  ['8.2.5', '未公開揭露應用程式', 'undisclosed-app', '比對 SBOM 和實際內容，找沒揭露的程式。', '地面站軟體元件組成表（SBOM）。', '不送測，留空。', 'OnSec p7–8・申請書 p7'],
  ['8.2.6', '軟體更新安全', 'update-channel', '地面站軟體的更新機制與管道。', '軟體更新文件、更新檔；手冊或外盒何處載明。', '不送測，留空。', 'OnSec p8・申請書 p7']
];
const clauses = CL.map(([no, name, id, what, give, ex, where]) => {
  const k = no.startsWith('8.1') ? 'c81' : no.startsWith('8.2') ? 'c82' : 'c6';
  const tag = k === 'c6' ? '第 6 章' : k === 'c81' ? '8.1 一般' : '8.2 特殊';
  return `<div class="clause ${k}" data-clause="${no}" id="cl-${no.replace(/\./g, '-')}"><span class="tag">${tag}</span><span class="no">${no}</span><h4>${esc(name)}</h4>
  <dl><dt>在測什麼</dt><dd>${esc(what)}</dd><dt>要交什麼</dt><dd>${esc(give)}</dd><dt>IF800</dt><dd>${esc(ex)}</dd><dt>表單位置</dt><dd>${esc(where)}・<a href="${link(id)}">名詞解釋</a></dd></dl></div>`;
}).join('\n');

/* ---------- 三表對照 ---------- */
const MAP = [
  ['產品名稱／型號', 'airframe', 'p3', 'p1', 'p3', 'IF800／IF800'],
  ['機型（構造）', 'airframe', 'p3', 'p1', 'p3', '四軸多旋翼無人機'],
  ['製造廠商／廠牌', 'applicant-role', 'p3', 'p1', 'p1、p3', 'Inspired Flight Technologies（美國）'],
  ['送測者身分', 'applicant-role', '', 'p1', 'p3', '☑進口商'],
  ['測試件序號', 'serial', '', '', 'p1、p2', '無人機 IF8-24A-00137；地面站 GS1-24B-00412'],
  ['硬體版本', 'hw-version', '', '', 'p1、p2', '無人機 HW Rev C；GS-ONE HW v1.2'],
  ['飛控模組 廠牌／型號', 'fc', 'p3', 'p1', '', 'CubePilot Cube Orange+'],
  ['飛控晶片', 'fc-chip', 'p3', '', '', 'STMicroelectronics STM32H757ZI（瑞士）'],
  ['衛星定位模組／晶片', 'gnss', 'p3', '', '', 'CubePilot Here4 ×2（臺灣）／u-blox NEO-F9P（瑞士）'],
  ['機載通訊模組', 'comm-module', 'p3', '', '', '機載數傳模組 GSR-A1（越南），與 GS-ONE 成對'],
  ['通訊協定、頻段', 'mavlink', 'p4', '', '', 'MAVLink 2；2.400–2.483 GHz'],
  ['通訊晶片', 'comm-chip', 'p4', '', '', 'Qualcomm QCA6391（美國）'],
  ['地面站軟體 名稱／版本', 'gcs-sw', 'p6', 'p1', 'p2、p3', 'Inspired Ground Control（IGC）1.6.13'],
  ['地面站軟體 雜湊值', 'sha256', '', 'p1', 'p3', '3f9a1c07e2b4d85a6c0f17e93b2d4a8851c6e0f97a3b2d14c8e5f60a17b93d2e'],
  ['地面站軟體 更新方式', 'fw-update', '', 'p1', 'p3', '1. 自原廠網站下載 IGC APK；2. 以 USB 或隨身碟複製到 GS-ONE 的 Downloads；3. 點選 APK 安裝並重啟'],
  ['飛控韌體 名稱／版本', 'ardupilot', '', 'p1', 'p1、p3', 'ArduPilot（IFT 客製版）4.5.6'],
  ['飛控韌體 雜湊值', 'sha256', '', 'p1', 'p3', 'b72e04d9a1f38c65e0b9d4172a8c3f5e96d01b7a4c2e8f3065d9a1b7c4e20f88'],
  ['飛控韌體 更新方式', 'fw-update', 'p4', 'p1', 'p3', '1. 備份參數並拔除電池；2. PC 以 USB 連飛控；3. Mission Planner「Load Custom Firmware」載入原廠 .apj；4. 還原參數'],
  ['行動 APP 資安標章', 'mas', 'p6', 'p1', 'p3、p7', '不適用：GS-ONE 為專用手持設備，非手機 App'],
  ['預設開啟的通訊埠', 'port', 'p6', 'p1', 'p3、p5', 'UDP 14550 MAVLink 遙測與操控；UDP 5600 RTP 影像串流；TCP 5760 MAVLink 參數設定（僅 USB 連線時開啟）'],
  ['動態開啟之埠號', 'dynamic-port', '', '', 'p5', '無；所有服務皆使用固定埠'],
  ['OS 開放埠（WAN／LAN）', 'wan-lan', '', '', 'p5', 'WAN：無對外開放埠；LAN：UDP 14550、UDP 5600'],
  ['預期流量／IP', 'traffic', 'p4、p6', 'p1', 'p3、p5', '192.168.10.1 GS-ONE（地面站）；192.168.10.10 機載通訊模組；192.168.10.11 飛控；無對外連線'],
  ['網路架構圖', 'net-diagram', '', '', 'p5', '附件 IF800-05：機載模組 ⇄ GS-ONE 點對點連線，標註上列三個 IP 與用途'],
  ['無人機最大運行時間', 'flight-time', '', '', 'p5', '54 分鐘（無酬載）'],
  ['身分驗證方式', 'authn', 'p6', 'p2', 'p3、p5', '☑通行碼：GS-ONE 開機登入、IGC 進階設定頁'],
  ['帳號與權限', 'account-table', '', 'p2', 'p4', 'operator（一般飛行操作）；admin（參數設定與更新）；密碼另函交付實驗室'],
  ['角色與權限對照表', 'role-table', '', '', 'p5', '附件 IF800-06：operator 可飛行與看遙測，admin 另可改參數、更新軟韌體'],
  ['通行碼強度規則', 'pw-policy', '', 'p2', 'p4', '至少 12 碼，需含大小寫英文、數字與符號；首次登入強制變更預設密碼'],
  ['錯誤鎖定', 'lockout', '', 'p2', 'p4', '連續錯誤 5 次，鎖定 15 分鐘'],
  ['無線通訊加密', 'encryption', 'p4、p6', 'p2', 'p4、p6', '☑其他：AES-128 加密（符合 FIPS 140-3），佐證為 IF800 規格表第 2 頁'],
  ['無人機認證辨識機制', 'uav-auth', '', 'p2', 'p4', '出廠配對：機載模組與 GS-ONE 以預先交換的金鑰互相驗證，非配對設備無法連線'],
  ['軟韌體更新管道', 'update-channel', '', 'p2', 'p4、p6', '☑有；更新步驟載於原廠線上手冊「Updating IGC」章節'],
  ['自主導航功能', 'autonav', '', 'p2', '', '☑具備自主導航功能'],
  ['攝影功能', 'camera', '', 'p2', '', '☑有攝影功能（☑有後傳能力）'],
  ['第三方及原生套件', 'third-party', '', 'p3', 'p4', 'ArduPilot（GPLv3）、MAVLink、Android 14；IGC 以 QGroundControl 為基礎'],
  ['軟體目錄清單 SBOM', 'sbom', 'p7', 'p3', 'p7–8', '附件 IF800-07（SPDX 格式）：IGC 與飛控韌體各一份'],
  ['同系列基礎機型', 'base-model', '', 'p3', '', '無，IF800 為本系列首次送測'],
  ['附件清單', 'gcs', '', '', 'p2', 'GS-ONE ×1、GS-ONE 熱插拔電池 ×1、飛行電池 ×1 組']
];
const cell = v => v ? `<td>${v}</td>` : '<td class="na">—</td>';
const mapRows = MAP.map(([q, id, a, d, o, ex]) => `<tr class="map"><td class="q"><a href="${link(id)}">${esc(q)}</a></td>${cell(a)}${cell(d)}${cell(o)}<td>${esc(ex)}</td></tr>`).join('\n');

/* ---------- 索引與來源 ---------- */
const sorted = [...G].sort((a, b) => (a.abbr || a.en).localeCompare(b.abbr || b.en, 'en', { sensitivity: 'base' }));
const index = sorted.map(t => `<a href="${link(t.id)}" data-s="${esc([t.zh, t.en, t.abbr, t.keywords].join(' ').normalize('NFKC').toLowerCase())}">${esc(t.zh)}<span class="e">${esc(t.abbr || t.en)}</span></a>`).join('\n');
const sources = Object.values(SOURCES).map(s => `<span>${s.icon} <b>${esc(s.label)}</b>：${esc(s.desc)}</span>`).join('');

/* ---------- 前端 JS ---------- */
const js = `(function(){
var D=${defsJson};
if(document.documentElement.classList.contains('no3d'))document.getElementById('flat').open=true;
new MutationObserver(function(){if(document.documentElement.classList.contains('no3d'))document.getElementById('flat').open=true;}).observe(document.documentElement,{attributes:true});
var bar=document.getElementById('pbar');
var links=[].slice.call(document.querySelectorAll('nav.toc a'));
var secs=links.map(function(a){return document.querySelector(a.getAttribute('href'));});
function onScroll(){var h=document.documentElement;bar.style.width=(h.scrollTop/(h.scrollHeight-h.clientHeight)*100)+'%';
var y=window.scrollY+80,cur=-1;secs.forEach(function(s,i){if(s&&s.offsetTop<=y)cur=i;});
links.forEach(function(a,i){a.classList.toggle('on',i===cur);});}
window.addEventListener('scroll',onScroll,{passive:true});onScroll();
var cap=document.getElementById('herocap');var hs=[].slice.call(document.querySelectorAll('#hero .hs'));
function show(g,on){var p=document.querySelectorAll('#hero .'+g.getAttribute('data-part'));
[].forEach.call(p,function(e){e.classList.toggle('on',on);});g.classList.toggle('on',on);
if(on){var d=D[g.getAttribute('data-term')];cap.textContent='';var b=document.createElement('b');b.textContent=d.zh;cap.appendChild(b);cap.appendChild(document.createTextNode('　'+d.def));}}
hs.forEach(function(g){
g.addEventListener('mouseenter',function(){show(g,true);});g.addEventListener('mouseleave',function(){show(g,false);});
g.parentNode.addEventListener('focus',function(){show(g,true);});g.parentNode.addEventListener('blur',function(){show(g,false);});
});
var q=document.getElementById('q'),qn=document.getElementById('qn'),items=[].slice.call(document.querySelectorAll('#idx a'));
q.addEventListener('input',function(){var v=q.value.normalize('NFKC').trim().toLowerCase(),n=0;
items.forEach(function(a){var m=!v||a.getAttribute('data-s').indexOf(v)>=0;a.hidden=!m;if(m)n++;});
qn.textContent=v?('找到 '+n+' 個'):'';});
})();`;

let html = read('src/page.html')
  .replace('{{CSS}}', () => read('src/style.css'))
  .replace('{{HERO}}', () => hero())
  .replace('{{HOT3D}}', () => hot3d)
  .replace('{{LEGEND3D}}', () => legend3d)
  .replace('{{DEFS3D}}', () => defsJson)
  .replace('{{COUNT}}', () => String(G.length))
  .replace('{{CLAUSES}}', () => clauses)
  .replace('{{MAP}}', () => mapRows)
  .replace('{{SOURCES}}', () => sources)
  .replace('{{INDEX}}', () => index)
  .replace('{{JS}}', () => js)
  .replace('{{BUNDLEV}}', () => createHash('sha256').update(read('assets/uav3d.js')).digest('hex').slice(0, 10))
  .replace(/\{\{TERMS:(\w+)\}\}/g, (_, ch) => termsFor(ch));
if (/\{\{[A-Z]/.test(html)) throw new Error('還有沒替換的 placeholder');
writeFileSync(join(root, 'index.html'), html);
console.log('index.html written', html.length, 'bytes,', G.length, 'terms');
