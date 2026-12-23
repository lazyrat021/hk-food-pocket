# 搵食口袋（HK Food Pocket）

按香港地區（港島／九龍／新界／離島）整理的私藏搵食 PWA 網頁 App。

## 日常點樣用？
1. **收集美食**：喺 IG / Threads / OpenRice / YouTube 見到吸引嘅餐廳，直接將連結、文字或截圖 Dump 俾 AI，講聲「幫我加落搵食口袋」。
2. **AI 自動更新**：AI 會整理餐廳資料（地區、菜式、必食推介、價位、原帖連結、備註）並寫入 [`data/restaurants.js`](data/restaurants.js)。
3. **出街搵食**：去到銅鑼灣、尖沙咀或旺角唔知食咩好，開手機撳入該地區，仲可以用 **「🎲 今日食咩好」** 隨機抽一間並一鍵開 Google Maps 導航！

## 本地預覽
本專案採零建置純靜態架構，唔需要安裝 Node.js 或 Python：
- 直接雙擊打開 `index.html`，或
- 在專案資料夾執行：
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\preview.ps1
  ```
  然後打開 `http://127.0.0.1:8765`。

## 免費放上網俾手機隨時開（推薦）
想出街喺銅鑼灣都開到，可以將呢個資料夾免費部署到以下任何一個平台（部署後喺手機 Safari / Chrome 揀「加入主畫面」即可當原生 App 用）：
- **GitHub Pages**（最推薦，之後 AI 更新完 `git push` 手機即刻同步）
- **Cloudflare Pages** 或 **Vercel** 或 **Netlify Drop**（直接拖曳資料夾即刻有網址）
