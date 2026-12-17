# 金錢噴泉 · Money Fountain

[開啟金錢噴泉](https://yaohjana.github.io/money-fountain/)

> 本程式僅供娛樂，不代表任何金錢與意義。以台灣資料為主，僅顯示新台幣（TWD）。

輸入主動與被動年收入，就能看到每秒累積的金額。選一個喜歡的場景，讓金幣按時間出現，或在每累積新台幣 1 元時跳出。

- 15 種場景與 240 則理財錦囊，另有財富階梯、收支紀錄與願望進度。
- 支援繁體中文、簡體中文、英文、日文與韓文。切換語言只會改變介面文字和數字格式，金額維持新台幣。
- 在「財富階梯」檢視目前的生活習慣，選擇一個本週行動。點選其他階梯可探索該階段的財富成長方法，不會改變你的淨資產。
- 點「製作小卡」選用 15 款意象或經典階梯，預覽並下載 1080 × 1620 的 PNG。小卡預設隱藏實際淨資產，仍會顯示財富等級和解鎖項目。生活檢視的回答不會分享到小卡。
- 用手機或電腦開啟網站，點「安裝」依瀏覽器指引操作。首次連線並完成快取後可離線開啟。

## 財富階梯

各階段的重點參考 Nick Maggiulli《財富階梯》的[中文版書介](https://www.kingstone.com.tw/basic/2015630841662/)與[作者訪談](https://rationalreminder.ca/podcast/376)。台灣生活情境與練習由本站另行設計。生活檢視只在選擇「記為本週行動」後儲存，七天後再開啟時會清除。

## 資料儲存

收入、資產、願望及帳本儲存在目前瀏覽器。網站沿用先前儲存的新台幣金額，不會上傳這些金額。換裝置、換網站來源或清除網站資料會影響本機紀錄。

## 維護網站

1. 在專案根目錄執行 `python -m http.server 8080 --bind 127.0.0.1`，開啟 [本機預覽](http://127.0.0.1:8080/)。
2. 主要頁面是 `moneymoney.html`，語言檔在 `assets/languages.js`，生活檢視和小卡繪製在 `assets/ladder-studio.js`。更動程式、插畫或音樂時，一併調高 `sw.js` 的快取版本。網頁版使用原始 PNG，直接開啟本機 HTML 時則由 `assets/local-card-art.js` 提供插畫的 WebP 副本，供瀏覽器匯出小卡。
3. 推送到 `main` 後，[GitHub Pages](https://github.com/yaohjana/money-fountain/settings/pages) 會從根目錄發佈網站。可在 [Actions](https://github.com/yaohjana/money-fountain/actions) 檢查發佈進度。

## 素材與製作

配樂為 [Kevin MacLeod](https://incompetech.com/) 的 Carefree、Monkeys Spinning Monkeys、Pixel Peeker Polka 和 Local Forecast - Elevator，採用 [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) 授權。安裝用 QR Code 元件取自 Kazuhiko Arase 的 QRCode for JavaScript，授權文字保留於 [install-qr.js](assets/install-qr.js)。

Developed by Dennis.Z @2026 v1.0
