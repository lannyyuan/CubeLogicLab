<img src="assets/logo.png" alt="Cube Logic Lab" width="96">

# Cube Logic Lab

[**v0.6.12 · R12.2**](https://github.com/lannyyuan/CubeLogicLab/releases/tag/v0.6.12)

**Play. Reason. Discover.** — 玩耍、推理、发现。

[English](README.md) · **简体中文** · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Español](README.es.md) · [Português](README.pt.md) · [Italiano](README.it.md) · [Русский](README.ru.md)

一个通过探索与游戏学习魔方逻辑和空间推理的交互式实验室。发现不同路径如何抵达同一复原状态，而不只是照着步骤操作。

[在线体验](https://cube.lanny-aistudio.chatgpt.site/) · [离线版 0.6.12](https://github.com/lannyyuan/CubeLogicLab/releases/download/v0.6.12/CubeLogicLab-v0.6.12.html) · [GAN 校对指南](#gan-校对指南) · [更新记录](CHANGELOG.md)

![Cube Logic Lab V0.6.10](assets/lab.png)

## 快速开始

连接 GAN 时，请用支持 Web Bluetooth 的浏览器打开 [HTTPS 在线版](https://cube.lanny-aistudio.chatgpt.site/)。离线练习可[下载单文件 HTML](https://github.com/lannyyuan/CubeLogicLab/releases/download/v0.6.12/CubeLogicLab-v0.6.12.html)，用 Chromium 打开。首次启动默认为英文，切换到简体中文后，浏览器会在本地存储可用时记住选择。

本地开发时，在仓库根目录运行以下命令，再打开 [localhost](http://localhost:8000/)。

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

## 核心功能

- **探索局面**。用键盘、鼠标或实体魔方操作。可独立旋转视角，回到历史节点创建分支、回放步骤、导入或导出案例。
- **比较解法**。内置案例的传统逐层法、CFOP 和最少步数搜索分别得到 **86 / 57 / 4 HTM**。转动 180° 计一步。只有标注「已证明最优」的结果才有最优性保证。
- **分章练习**。从「启蒙」开始，或选择逐层法的「学习当前步骤」。章节下方的九环和 3D 魔方同步转动。
- **录入实物**。可手动填色、正对六面拍照，或拍两张对角照片。照片在本机处理。普通照片导入只建立案例，不会写入魔方。

![实验室、键盘、路径比较和学习](assets/routes.png)

## GAN 校对指南

先断开 CubeStation 和其他设备的连接。Mac 可用 Chrome，iPad 可用 Bluefy 打开在线版。点「连接 GAN」或「GAN 实时同步」进入设备面板。六面写回功能适用于初代 **GAN 356 i Carry（Gen2 协议）**。

**画面跟不上时**，先停手，点「⟳ 校对实物」。这会重新读取 GAN 内部记录。画面与实物一致后即可继续。

**GAN 内部记录也错了时**，无需先复原魔方。

1. 点「六面拍照校对」，正对每个面各拍一张。拍摄时只翻转整颗魔方，从第一张到回读完成都不要拧动任何一层。
2. 检查颜色与朝向，修正可疑色块，点「选择此状态 · 最终核对」。如有提示，先配对。
3. 白顶绿前，对照实物检查照片和设备的展开图。合法局面也可能识别错，六面全部核对后再勾选确认。
4. 有差异时点「写回 GAN 并同步」。一致时点「开始实时同步」，程序会跳过写入。等显示「GAN 实时同步」，转一面再反向转回，确认画面跟手。

程序在写入前后分别连续读取两次，并保留原案例。中途断线时，先重连并核对回读结果，避免重复写入。**只有实物六面已经复原，才能使用「校准已复原状态」。**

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

实物跟练时，每完成一章就核对一次预期局面。中途走了不同的路径，可以从当前局面重新求解。

![Cube Logic Lab · Learn](assets/learning.png)

## 架构与限制

求解器在浏览器 Worker 中运行。离线版内嵌 JavaScript 求解器和剪枝表，已通过 Chromium 离线测试。可选的 Rust/WASM 求解器和 GAN 连接历史页请使用模块化版本。拍照校对的自动化测试使用模拟设备事件，具体浏览器、固件与实物组合仍需真机验证。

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
