<img src="assets/logo.png" alt="Cube Logic Lab" width="96">

# Cube Logic Lab

**Play. Reason. Discover.** — 遊ぶ。考える。発見する。

[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · **日本語** · [한국어](README.ko.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Español](README.es.md) · [Português](README.pt.md) · [Italiano](README.it.md) · [Русский](README.ru.md)

キューブの論理と空間推論を遊びながら探究する対話型ラボです。手順をなぞるだけでなく、異なる経路が同じ完成状態に至る仕組みを理解できます。

[オンラインで試す](https://cube-logic-lab.lanny-aistudio.chatgpt.site/) · [CubeLogicLab-v0.6.11.html](CubeLogicLab-v0.6.11.html)

![Cube Logic Lab V0.6.10](assets/lab.png)

## クイックスタート

単一の HTML ファイルをダウンロードし、最新の Chromium 系ブラウザーで開いてください。検証済みのオフライン学習・求解機能にはインストールやネット接続が不要です。UI は簡体字中国語と英語に対応しています。モジュール版の開発では Python 3 で `dist/` を配信します。

初回起動時は英語が既定で、ブラウザーの保存機能が使える場合は言語設定を保持します。

```sh
python3 -m http.server 8000 --directory dist
```

http://localhost:8000/

## 主な機能

同期する九環ビューと 3D キューブを探索できます。視点の回転はキューブの状態を変えません。過去の状態へ戻り、分岐を作成し、操作を再生し、同一の HTM 指標で LBL、CFOP、最短経路探索を比較して現在の状態から学習します。内蔵例の結果は 124 / 57 / 4 HTM ですが、これは検証済みの一例であり一般的な保証ではありません。色の手入力や対角の写真2枚による再構成・確認、ケースの入出力にも対応します。写真処理はローカルです。対応する GAN 機器はベータ版 Web Bluetooth を利用できます。

![画面例：ラボ、キー対応図、経路比較、学習。](assets/routes.png)

## 操作

! を開くとキーボード対応図が表示されます。各キーは90度回転を行い、アポストロフィは逆回転を示します。矢印キーで履歴と分岐、対応画面の Page Up / Page Down で章を移動し、Escape で対応図を閉じます。

| キー | 操作 |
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

## 学習

Learn を選ぶか、対応する実験状態からレッスンを開始します。期待状態と現在状態を比較し、操作とチェックポイントを確認します。

![Cube Logic Lab · Learn](assets/learning.png)

## 構成と制限

モデルと UI はブラウザー内、求解処理は Worker で動作します。単一 HTML は枝刈りテーブルを含む全実行資源を内包します。HUD は証明済み最適解と推定を区別し、任意の状態で大域最適解の証明を保証しません。0.6.10 のモジュール版は38件の回帰テストスイートを通過し、オフライン版には別途 Chromium テストがあります。GAN 実機は所有者がモジュール版で確認し、単一ファイル版の実機検証は独立には行っていません。Web Bluetooth は対応機器・ブラウザー・セキュアコンテキストが必要です。ネイティブ Safari/iOS や低性能端末での性能は未認証で、横画面のキーボードフォーカスには既知の制限があります。

## 開発とビルド

モジュールソースは `dist/` にあります。固定依存関係、単一ファイル生成、スモークテストはビルドガイドを参照してください。

[ビルドガイド](docs/BUILD.md)

## 謝辞とライセンス

以下のプロジェクトのメンテナーと貢献者に感謝します。

- [neichen/cube-solver](https://github.com/neichen/cube-solver) — キューブモデルと九環ビューの基盤.
- [cubejs](https://github.com/ldez/cubejs) — 求解器と枝刈りテーブル.
- [ductm54/rubik_solver](https://github.com/ductm54/rubik_solver) — LBL・CFOP 求解アダプター.
- [gan-web-bluetooth](https://github.com/afedotov/gan-web-bluetooth) — スマートキューブ通信.

上流の著作権表示を保持し、依存ライブラリにはそれぞれのライセンスが適用されます。出所と条件は第三者ライセンス通知を参照してください。

[LICENSE](LICENSE) · [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)
