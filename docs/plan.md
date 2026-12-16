# 無人機資安檢測名詞教學網站 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 一個單頁靜態網站，讓初學者看懂 TTC／OnSec 三份無人機資安送測表單上的每個名詞，並用 IF800 示範填法。

**Architecture:** 單一 `index.html`（內嵌 CSS／SVG），名詞資料放在 `glossary.js`（一個陣列），由小段 JS 產生名詞索引與搜尋；首頁是可互動的無人機 SVG 視覺引導。GitHub Pages 直接從 main 分支根目錄發布。

**Tech Stack:** 純 HTML／CSS／原生 JS，無建置；驗證用 Node 腳本（`tests/check.mjs`）＋ Playwright 截圖。

**Spec:** `docs/design.md`

## Global Constraints
- repo：chenduo777 帳號下新建「公開」repo，名稱 `uav-security-glossary`，GitHub Pages 從 main 根目錄發布。
- 版型沿用 CPO 範本：米白紙底 `--paper:#faf8f4`、襯線大標、固定編號章節列＋閱讀進度條。
- 全站繁體中文；英文術語附在中文後。
- 不出現任何案件資料：送測公司名稱、聯絡人、電話、Email、送測日期。
- 推測與事實分開：IF800 範例值標出來源（文件／網路／自知／需廠商提供）。
- 不載入外部 JS／CSS（字型可用 Google Fonts）。

## Review Focus
- 手機寬度 375px：章節列可橫向捲動、SVG 視覺引導不爆版，標籤卡改成在圖下方列出。
- 名詞搜尋輸入英文縮寫（如 `sbom`、`GNSS`）或中文（如「雜湊」）都要找得到，不分大小寫。
- 視覺引導的編號點，點了要捲到存在的名詞錨點（不能有斷連結）。
- 案件資料（公司名、聯絡人、電話）不得出現在任何檔案。
- JS 關掉時，正文與名詞內容仍可讀（索引可以空著，但章節內容是靜態 HTML）。

---

### Task 1: 建立 repo 與骨架頁

**Files:** Create `index.html`, `glossary.js`, `tests/check.mjs`, `docs/design.md`, `README.md`

**Interfaces:**
- Produces: `index.html` 的章節錨點 `#overview #levels #uav #gcs #firmware #network #auth #clauses #safety #forms #index`；`glossary.js` 匯出 `window.GLOSSARY = [{id, zh, en, abbr, ch, def, analogy, forms:[{form, page, field}], if800, src}]`。

- [ ] Step 1：寫 `tests/check.mjs`，斷言：11 個章節錨點都存在；每個 `href="#..."` 都指到存在的 id；任何檔案都不含案件資料（只存雜湊比對）。
- [ ] Step 2：跑 `node tests/check.mjs`，預期 FAIL（index.html 不存在）。
- [ ] Step 3：做骨架頁：刊頭、章節列、進度條、11 個空章節、頁尾。
- [ ] Step 4：跑測試，預期 PASS。
- [ ] Step 5：建立公開 repo，commit、push。

### Task 2: 名詞資料 `glossary.js`

- [ ] Step 1：check.mjs 加斷言：GLOSSARY 至少 60 筆、`id` 不重複、每筆有 `zh def ch forms`、`ch` 是上面 11 個章節之一。
- [ ] Step 2：跑，FAIL。
- [ ] Step 3：寫入名詞（章 03–09 的全部名詞，加上 TTC、OnSec、MAS、NDAA、Blue UAS、Remote ID 等）。IF800 值取自標準答案三份 md，不含案件資料。
- [ ] Step 4：跑，PASS。Commit。

### Task 3: 章節正文 01–10

- [ ] Step 1：check.mjs 加斷言：每個章節有 `h2`；第 08 章含 6.2.1、6.2.2、6.2.3、6.3.1、6.3.2、6.4.1、6.5.1、8.1.1–8.1.5、8.2.1–8.2.6 共 18 個條文卡；第 10 章有三表欄位對照表（至少 15 列）。
- [ ] Step 2：跑，FAIL。
- [ ] Step 3：寫正文。每章開頭一段「一句話重點」，內含名詞卡（由 glossary 產生或靜態寫入），加 1–2 張可展開的 SVG 圖解（等級階梯、訊號路徑、通訊埠圖、更新流程）。
- [ ] Step 4：跑，PASS。Commit。

### Task 4: 首頁無人機視覺引導

- [ ] Step 1：check.mjs 加斷言：`#hero svg` 內至少 10 個 `[data-term]` 熱點，每個 `data-term` 都是 GLOSSARY 的 id。
- [ ] Step 2：跑，FAIL。
- [ ] Step 3：深色背景 SVG：四軸無人機（螺旋槳、機臂、飛控、GNSS、通訊模組、Remote ID、電池、酬載）＋ GS-ONE 地面站，中間一條虛線無線鏈路（MAVLink／AES-128），沿線有流動動畫。熱點 hover 亮起並顯示說明卡，點擊捲到名詞。
- [ ] Step 4：跑，PASS。

### Task 5: 名詞索引搜尋、手機版、發布

- [ ] Step 1：Playwright 腳本：在 1280 與 375 寬截圖；在搜尋框輸入 `sbom`、`雜湊` 各應出現至少 1 筆。
- [ ] Step 2：實作搜尋（比對 zh／en／abbr，忽略大小寫）與手機排版。
- [ ] Step 3：截圖檢查，跑全部測試 PASS。
- [ ] Step 4：push，啟用 GitHub Pages，確認網址回應 200。
