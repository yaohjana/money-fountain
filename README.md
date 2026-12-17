# 金錢噴泉 · Money Fountain

[開啟金錢噴泉](https://yaohjana.github.io/money-fountain/) · [查看匯率更新](https://github.com/yaohjana/money-fountain/actions/workflows/update-rates.yml)

輸入主動與被動年收入，就能看到每秒累積的金額。選一個喜歡的場景，讓金幣按時間出現，或在每累積一個貨幣單位時跳出。

- 15 種場景與 240 則理財錦囊，另有財富階梯、收支紀錄與願望進度。
- 支援繁體中文、簡體中文、英文、日文與韓文。幣別可跟隨語言，也能單獨指定 TWD、CNY、USD、JPY 或 KRW。
- 用手機或電腦開啟網站，點「安裝」依瀏覽器指引操作。首次連線並完成快取後可離線開啟。

## 資料與匯率

收入、資產、願望及帳本儲存在目前瀏覽器。網站不會將這些金額傳給 GitHub 或匯率服務。換裝置、換網站來源或清除網站資料會影響本機紀錄。

「收入設定」會列出四種外幣兌新臺幣的參考中間價和臺灣時間。匯率由 [CC](https://ccvia.app/) 提供，僅供試算。實際換匯請以交易機構報價為準。

GitHub Actions 排定每 15 分鐘執行一次 [更新程式](scripts/update-rates.mjs)，檢查幣別、數值與時間後才將新資料寫入 [rates 分支](https://github.com/yaohjana/money-fountain/blob/rates/rates.json)。瀏覽器在前景每 5 分鐘檢查一次，也可以按「更新匯率」讀取已發佈的資料。排程和快取都可能造成延遲。無法連線時沿用上次儲存的資料，沒有紀錄時使用內建參考值。

## 維護網站

1. 在專案根目錄執行 `python -m http.server 8080 --bind 127.0.0.1`，開啟 [本機預覽](http://127.0.0.1:8080/)。
2. 主要頁面是 `moneymoney.html`，語言檔在 `assets/languages.js`。更動程式、插畫或音樂時，一併調高 `sw.js` 的快取版本。
3. 推送到 `main` 後，[GitHub Pages](https://github.com/yaohjana/money-fountain/settings/pages) 會從根目錄發佈網站。可在 [Actions](https://github.com/yaohjana/money-fountain/actions) 檢查發佈進度及手動執行匯率更新。

## 素材與製作

配樂為 [Kevin MacLeod](https://incompetech.com/) 的 Carefree、Monkeys Spinning Monkeys、Pixel Peeker Polka 和 Local Forecast - Elevator，採用 [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) 授權。安裝用 QR Code 元件取自 Kazuhiko Arase 的 QRCode for JavaScript，授權文字保留於 [install-qr.js](assets/install-qr.js)。

Developed by Dennis.Z @2026 v1.0
