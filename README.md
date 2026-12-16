# 無人機資安檢測 名詞全解

給初學者的教學網站：看懂 TTC 送測申請書 v1.4、TTC 自我宣告表 Rev.1.4、OnSec_FT_140 委託申請單 v3.0 上的每個專業名詞，並以 IF800 四軸無人機示範填法。

網站：https://chenduo777.github.io/uav-security-glossary/

## 檔案

| 檔案 | 用途 |
|---|---|
| `glossary.js` | 名詞資料（全站唯一來源） |
| `src/page.html`、`src/style.css` | 版型與章節正文 |
| `src/uav3d.js` | 首頁 IF800 示意 3D 模型（three.js），打包成 `assets/uav3d.js` |
| `tools/build.mjs` | 產生 `index.html`（名詞卡、首頁視覺引導、條文卡、對照表、索引） |
| `tests/check.mjs` | 靜態檢查：章節錨點、斷連結、名詞資料、條文卡、熱點、案件資料不外流 |
| `docs/` | 設計文件與實作計畫 |

## 修改流程

```bash
npm install        # 第一次
npm run build      # 打包 3D 模型並產生 index.html
npm test
```

3D 模型使用 [three.js](https://threejs.org/)（MIT 授權），授權聲明附在 `assets/uav3d.js` 檔尾。

`index.html` 是產生出來的檔案，請不要直接改。
