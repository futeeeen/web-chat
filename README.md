# 🌌 AETHERA | 即時星空聊天室

Aethera 是一款採用極致現代「毛玻璃微光美學 (Glassmorphism)」打造的即時星空聊天室。前端採用 React + Vite 架構，無外部大型 UI 框架，純手工刻畫 Vanilla CSS 精美動畫與排版；後端採用 Firebase Cloud Firestore 作為即時資料同步庫，並透過 Firebase Hosting 進行高可用性部署。

🚀 **線上體驗網址**：[https://futen-7eff4.web.app](https://futen-7eff4.web.app)

---

## ✨ 核心特色與亮點

### 1. 🌌 夢幻宇宙視覺美學
* **磨砂玻璃微光面板**：採用高質感 HSL 深空色彩系統（深靛藍、極光粉紫），搭配細緻邊框與背景模糊（Backdrop Filter），營造極具未來感的透光卡片。
* **🧑‍🚀 背景浮動太空人**：右下角常駐一個 HSL 漸層的 2D 向量小太空人，在無重力狀態下緩慢進行 24 秒漂浮漂流（`lazyFloat`）與 slow-rotate 擺動，頭盔天線更有粉紅信號呼吸燈特效。
* **🛸 上半部調皮飛碟 UFO**：與太空人呼應，左上方背景有一艘可愛的半透明飛碟緩慢盤旋，頂部艙室有一隻**綠色小外星人**探頭探腦，底部投射科幻牽引光束（Tractor Beam），船身的多彩霓虹燈會以跑馬燈序列順序閃爍。
* **✨ 實時隨機閃爍星空**：背景動態生成 38 顆大小不一、隨機分佈的繁星，包含 circular glowing 圓點微星與 custom vector SVG 的四角芒星，以不同的延遲與週期進行呼吸般漸變閃爍。

### 2. 📱 手機版自適應優化 (Adaptive RWD)
* **動態高度適應 (`100dvh`)**：全面使用 dynamic viewport height，完美解決 iOS Safari / Android Chrome 在呼出虛擬鍵盤或網址列伸縮時「輸入框被遮擋」的經典 Mobile Web 痛點，讓輸入框永遠貼合在鍵盤上方。
* **磨砂遮罩側邊欄 (Blur Backdrop Overlay)**：手機版展開左側成員名單時，背後會自動生成磨砂深色遮罩，點擊遮罩任何空白處即可絲滑收合。
* **窄螢幕極致微調**：針對 400px 以下窄螢幕，自動將頭像選單調整為「雙直行 layout」以防止文字折行，並縮窄對話 Padding 以擴展訊息的閱讀空間。

### 3. 🛡️ 資源濫用防護：每日發送上限控制
* **即時高防護計數**：發送訊息時，後端會以極高效的 `getCountFromServer` 查詢當天自凌晨 00:00 起已發送的總訊息數。
* **寫入阻擋**：若當天累積訊息數已達到管理員設定的上限，系統會直接拒絕寫入並彈出警示阻擋發送，杜絕惡意刷屏與流量濫用。
* **管理權限豁免**：管理員設定新上限時系統會廣播公告，且系統級訊息（如清空、剔除、系統廣播）均會豁免上限限制。

### 4. 🧹 在線名單自我修復 (P2P Self-Healing Presence)
* **主動心跳過濾**：使用者每 12 秒向 Firestore 發送一次 `lastActive` 心跳更新。當使用者因意外關閉瀏覽器、休眠或斷網而異常登出時，客戶端會主動過濾並隱藏超過 30 秒沒有心跳更新的幽靈旅人。
* **資料庫自我修復**：活躍中的客戶端會主動在背景非同步將這些過期殘留的幽靈資料從 Firebase 徹底刪除，確保在線人數與名單在任何情況下皆 100% 精準。

### 5. 🔒 獨立管理員主控台 (Admin Control Panel)
* **Google Auth 安全認證**：僅授權網域管理員 `futens@gmail.com` 透過 Google 安全驗證登入。
* **一鍵踢除並強制登出**：一鍵將所有在線旅人請離聊天室，旅人端會收到 `⚠️ 您已被管理員移出聊天室！` 彈窗並即時強制切換回登入歡迎頁。
* **一鍵清除聊天歷史**：批次刪除 `messages` 集合，並發送乾淨溫馨的清空公告。
* **官方系統公告**：發布顯目的官方星空廣播公告。
* **響應式彈窗**：主控台最大高度鎖定在 `90dvh` 內，中間所有面板支援獨立垂直滾動，頂部關閉 (X) 與底部登出按鈕永遠置頂/置底固定。

---

## 🛠️ 技術棧與依賴

* **前端框架**：React 18 + Vite (Rolldown / Rolldown Build)
* **樣式工具**：純 Vanilla CSS (無 TailwindCSS 負擔，高度自定義)
* **圖標庫**：`lucide-react`
* **後端服務**：Firebase v10+ (Cloud Firestore、Firebase Auth、Firebase Hosting)
* **包管理器**：npm

---

## 📂 專案目錄結構

```bash
ChatWeb/
├── .firebase/             # Firebase CLI 暫存快取
├── public/                # 靜態資源
├── src/
│   ├── assets/            # 圖標與媒體資源
│   ├── components/
│   │   ├── WelcomeScreen.jsx     # Onboarding 選擇名稱與頭像
│   │   ├── ChatRoom.jsx          # 聊天主大廳 (包含太空人/UFO/星空/自適應樣式)
│   │   ├── AdminPanelModal.jsx   # 管理員控制台 (滾動適應/每日上限/踢除/清空)
│   │   ├── EmojiPicker.jsx       # 快捷表情選擇器
│   │   └── ConfigModal.jsx       # Firebase 連線配置
│   ├── App.jsx            # 主要路由控管
│   ├── firebase.js        # Firebase SDK 初始與核心 API (包含 stale-cleaner/limit-guard)
│   ├── index.css          # 全域 HSL 設計系統與 UI 基本變數
│   └── main.jsx           # React 入口點
├── .gitignore             # Git 忽略清單 (嚴格排除敏感環境變數與金鑰)
├── .firebaserc            # Firebase Hosting 指向設定
├── firebase.json          # Firebase Hosting 部署規則
├── vite.config.js         # Vite 編譯設定
└── package.json           # 專案依賴與腳本
```

---

## 💻 本地開發與部署說明

### 1. 安裝與啟動
複製並進入專案目錄，安裝依賴並啟動開發伺服器：
```bash
npm install
npm run dev
```

### 2. 環境變數設定
專案於編譯時需要 Firebase Web SDK 設定。請於根目錄創建 `.env.local` 檔案（此檔案已由 `.gitignore` 安全隔離，不會上傳）：
```env
VITE_FIREBASE_API_KEY=YOUR_API_KEY
VITE_FIREBASE_AUTH_DOMAIN=YOUR_AUTH_DOMAIN
VITE_FIREBASE_PROJECT_ID=futen-7eff4
VITE_FIREBASE_STORAGE_BUCKET=futen-7eff4.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=396054639868
VITE_FIREBASE_APP_ID=YOUR_APP_ID
```

### 3. 編譯與部署
執行編譯並將靜態 Bundle 發布到 Firebase Hosting：
```bash
# 編譯打包
npm run build

# 部署至 Firebase Hosting
npx firebase-tools deploy
```

---

## 📜 安全與許可聲明
本專案的資料安全性完全透過 Google Firestore 控制台配置的 **安全性規則 (Security Rules)** 以及本專案特有的 **每日計數阻擋機制 (API Limit Guard)** 雙層把關，任何未授權使用者皆無法存取敏感後台設定。

*由 Antigravity 團隊精心設計，祝您使用愉快！* 🌌
