<img src="assets/logo.png" alt="Cube Logic Lab" width="96">

# Cube Logic Lab

**Play. Reason. Discover.** — 玩耍、推理、發現。

[English](README.md) · [简体中文](README.zh-CN.md) · **繁體中文** · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Español](README.es.md) · [Português](README.pt.md) · [Italiano](README.it.md) · [Русский](README.ru.md)

一個透過探索與遊戲學習魔方邏輯與空間推理的互動實驗室。理解不同路徑如何抵達同一還原狀態，而不只是照著步驟操作。

[線上體驗](https://cube-logic-lab.lanny-aistudio.chatgpt.site/) · [CubeLogicLab-v0.6.11.html](CubeLogicLab-v0.6.11.html)

![Cube Logic Lab V0.6.10](assets/lab.png)

## 快速開始

下載單一 HTML 檔案，以目前版本的 Chromium 瀏覽器開啟。已測試的離線學習與求解功能無須安裝或連線。介面支援簡體中文與英文。模組化開發時，使用 Python 3 提供 `dist/` 目錄。

首次開啟預設英文；瀏覽器儲存可用時保留使用者選擇的中英文偏好。

```sh
python3 -m http.server 8000 --directory dist
```

http://localhost:8000/

## 核心功能

探索同步的九環與三維魔方視圖，旋轉觀察視角不會改變魔方狀態。回到歷史狀態、建立分支、重播操作，以同一 HTM 指標比較 LBL、CFOP 與最短路徑搜尋，並從目前狀態學習。內建案例為 124 / 57 / 4 HTM；這是單一驗證案例，不代表普遍保證。手動輸入色塊，或以兩張對角照片重建並核對，照片在本機處理。支援案例匯入與匯出。相容 GAN 裝置可使用測試版 Web Bluetooth。

![截圖：實驗室、鍵盤速查圖、路線比較、學習。](assets/routes.png)

## 操作

按 ! 開啟鍵盤速查圖；每個鍵執行一次四分之一轉動，撇號表示反向。方向鍵用於歷史與分支導覽；適用時以 Page Up / Page Down 切換章節；Escape 關閉速查圖。

| 鍵位 | 操作 |
|---|---|
| Q / W | F' / F |
| A / S | S' / S |
| Z / X | B / B' |
| E / R | U' / U |
| D / F | E / E' |
| C / V | D / D' |
| T / Y | R' / R |
| G / H | M / M' |
| B / N | L / L' |

![18 keys · 9 layers](assets/keyboard.png)

## 學習

選擇學習，或從支援的實驗狀態進入課程，比對預期與目前魔方狀態、練習操作並跟隨檢查點。

![Cube Logic Lab · Learn](assets/learning.png)

## 架構與限制

模型與介面在瀏覽器中執行，求解器使用 Worker。單一 HTML 內嵌所有執行資源，包括剪枝表。HUD 區分已證明最優結果與估計，並不保證任意狀態都能證明全域最優。0.6.10 通過 38 個模組化回歸測試套件；離線版本另有 Chromium 測試。GAN 實體裝置由專案 Owner 在模組化版本上確認，單檔版未獨立取得硬體驗證。Web Bluetooth 需要支援的瀏覽器、裝置與安全環境；原生 Safari/iOS 及低階裝置效能尚未認證，橫向畫面的鍵盤焦點有已知限制。

## 開發與建置

模組化原始碼位於 `dist/`。建置指南說明固定版本相依項、單檔封裝與冒煙測試。

[建置指南](docs/BUILD.md)

## 致謝與授權

感謝以下專案的維護者與貢獻者：

- [neichen/cube-solver](https://github.com/neichen/cube-solver) — 魔方模型與九環視圖基礎.
- [cubejs](https://github.com/ldez/cubejs) — 求解器與剪枝表.
- [ductm54/rubik_solver](https://github.com/ductm54/rubik_solver) — LBL 與 CFOP 求解轉接器.
- [gan-web-bluetooth](https://github.com/afedotov/gan-web-bluetooth) — 智慧魔方通訊.

保留上游原始版權聲明，各封裝相依項保留各自授權條款。來源與適用條款請見第三方聲明。

[LICENSE](LICENSE) · [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)
