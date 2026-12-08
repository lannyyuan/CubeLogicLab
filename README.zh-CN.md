<img src="assets/logo.png" alt="Cube Logic Lab" width="96">

# Cube Logic Lab

**Play. Reason. Discover.** — 玩耍、推理、发现。

[English](README.md) · **简体中文** · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Español](README.es.md) · [Português](README.pt.md) · [Italiano](README.it.md) · [Русский](README.ru.md)

一个通过探索与游戏学习魔方逻辑和空间推理的交互式实验室。发现不同路径如何抵达同一复原状态，而不只是照着步骤操作。

[在线体验](https://cube-logic-lab.lanny-aistudio.chatgpt.site/) · [CubeLogicLab-v0.6.11.html](CubeLogicLab-v0.6.11.html)

![Cube Logic Lab V0.6.10](assets/lab.png)

## 快速开始

下载单个 HTML 文件，用当前版本的 Chromium 浏览器打开。已测试的离线学习与求解功能无需安装或联网。界面支持简体中文与英语。模块化开发时，使用 Python 3 提供 `dist/` 目录。

首次打开默认英文；浏览器存储可用时会保留用户选择的中英文偏好。

```sh
python3 -m http.server 8000 --directory dist
```

http://localhost:8000/

## 核心功能

探索同步的九环与三维魔方视图，观察视角旋转不改变魔方状态。回到历史状态、创建分支、回放操作，使用统一 HTM 指标对比 LBL、CFOP 和最短路径搜索，并从当前状态学习。内置案例结果为 124 / 57 / 4 HTM，这是单个已验证案例，并非普遍保证。手动录入色块，或从两张对角照片重建并人工核对，照片在本地处理。支持案例导入导出。兼容的 GAN 设备可以使用测试版 Web Bluetooth。

![截图：实验室、键盘速查图、路线对比、学习。](assets/routes.png)

## 操作

点击 ! 打开键盘速查图；每个键执行一次四分之一转动，撇号表示逆向。方向键用于历史回放和切换分支；适用时 Page Up / Page Down 切换章节；Escape 关闭速查图。

| 键位 | 操作 |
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

## 学习

选择学习，或从受支持的实验状态进入课程，对照预期与当前魔方状态、练习操作并跟随检查点。

![Cube Logic Lab · Learn](assets/learning.png)

## 架构与限制

模型与界面在浏览器运行，求解器使用 Worker。单 HTML 内嵌全部运行资源，包括剪枝表。HUD 区分已证明最优结果与估计；不保证任意状态都能证明全局最优。0.6.10 通过 38 个模块化版本回归套件，离线发布包另有 Chromium 测试。GAN 真机由 Owner 在模块化版本上确认，单文件版未独立获得硬件验证。Web Bluetooth 需要受支持的浏览器、设备及安全上下文；原生 Safari/iOS 和低端设备性能尚未认证，横屏键盘聚焦有已知限制。

## 开发与构建

模块化源码位于 `dist/`。构建指南说明固定版本依赖、单文件打包和冒烟测试。

[构建指南](docs/BUILD.md)

## 致谢与许可

感谢以下项目的维护者和贡献者：

- [neichen/cube-solver](https://github.com/neichen/cube-solver) — 魔方模型与九环视图基础.
- [cubejs](https://github.com/ldez/cubejs) — 求解器与剪枝表.
- [ductm54/rubik_solver](https://github.com/ductm54/rubik_solver) — LBL 和 CFOP 求解适配器.
- [gan-web-bluetooth](https://github.com/afedotov/gan-web-bluetooth) — 智能魔方通信.

保留上游原始版权声明，各打包依赖保留各自许可证。来源与适用条款见第三方声明。

[LICENSE](LICENSE) · [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)
