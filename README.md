# Phoenix Music Player

黑金凤凰主题的音乐播放器，Windows 优先。永久免费、个人使用，归属 **Phoenix Studio**。

本仓库是**二次开发工程**，不是从头写的新播放器：播放、曲库、界面主底子来自 LX Music 桌面版，搜索下载来自 musicdl（独立进程）。

![主界面](docs/S2-主界面.png)

## 当前状态

S0–S5 完成，已产出 Windows 安装包与便携包。

- [x] S0 许可证审计（`docs/01-上游与许可.md`）与架构设计（`docs/02-架构与集成方案.md`）
- [x] S1 拉取 LX Music 桌面版 v2.12.7（`vendor/lx-music-desktop`，提交 `84b4638`），依赖安装并首次启动
- [x] S2 改名、黑金凤凰主题、凤凰图标、关于页与修改声明
- [x] S3 musicdl 搜索 sidecar（本地 HTTP 服务，主进程自动拉起，设置页「凤凰增强」面板联调通过）
- [x] S4 视频播放采用外部程序策略（不分发 Transub Player 代码）
- [x] S5 Windows 安装包 + 便携包（构建与验收记录见 `docs/03-构建与验收.md`）

## 已实现

| 能力 | 实现 |
| --- | --- |
| 品牌 | 窗口标题、托盘、安装包名、数据目录 `PhoenixData`、协议 `phoenixmusic`、应用 ID `studio.phoenix.musicplayer` |
| 主题 | 新增 `phoenix` 暗色主题（金 `rgb(212,175,55)` + 近黑底 + 凤羽壁纸），默认启用，关闭自动更新检查 |
| 图标 | 凤凰徽记全套 PNG/ICO（16–512）替换窗口、托盘、安装包图标 |
| 关于页 | 五个上游的链接、作者、许可证、使用边界逐条列出，附修改声明 |
| 搜索下载 | `services/musicdl-server`：`/health`、`/search`、`/download`，端口 34115；主进程按需拉起，打包版走 `resources/phoenix-services` |
| 凤凰增强面板 | 设置页新增「凤凰增强」：服务状态、关键词搜索、结果表格、下载落盘 |

## 截图

| 黑金主题 + 协议声明 | 设置页 | 关于页 |
| --- | --- | --- |
| ![](docs/S2-黑金主题.png) | ![](docs/S2-设置页.png) | ![](docs/S2-关于页.png) |

凤凰增强（musicdl 本地搜索联调）：

![凤凰增强](docs/S3-搜索验证.png)

## 上游与协议

| 项目 | 用途 | 协议 | 处理方式 |
| --- | --- | --- | --- |
| [lx-music-desktop](https://github.com/lyswhut/lx-music-desktop) | 播放器主底子 | Apache-2.0 | fork，保留 LICENSE、NOTICE，显著标注修改 |
| [lx-music-mobile](https://github.com/lyswhut/lx-music-mobile) | 移动端 | Apache-2.0 | 后续阶段沿用，当前未分发 |
| [musicdl](https://github.com/CharlesPikachu/musicdl) | 搜索与下载 | PolyForm-Noncommercial-1.0.0 | 独立进程随包，仅限非商业使用 |
| [any-listen](https://github.com/any-listen/any-listen) | 跨设备播放 | AGPL-3.0 + 禁止商用 | **不并入代码**，仅预留对接用户自建服务的接口 |
| [Transub-Player](https://github.com/dlsandy/Transub-Player) | 视频播放 | 仓库未声明许可证 | **不分发、不修改**，由用户自行安装后外部调用 |

完整义务说明见 `docs/01-上游与许可.md`。三个包都把上游许可证原文随包附上：音乐与控制台为 `resources\licenses\`（其中 `phoenix-upstream\` 子目录含五家上游 + mpv/Electron 原文与总表 `PHOENIX-UPSTREAM-NOTICE.txt`），视频模块为 `resources\licenses\`。

三端各有许可披露入口：音乐播放器「设置 → 关于 Phoenix Music Player」、视频模块「播放设置 → 上游与许可」、控制台页脚「上游与许可」弹层，均列全项目名、作者、协议与仓库链接。

## 目录

```
vendor/lx-music-desktop/   上游底子（保持可跟踪 upstream）
services/musicdl-server/   musicdl HTTP sidecar（Python）
brand/                     原始品牌素材
tools/                     截图、主题、图标、许可等辅助脚本
docs/                      审计、架构、阶段截图
```

## 模块化（主控制台）

音乐、视频、搜索各自独立进程、独立目录、独立配置，控制台只负责唤起：

`
Phoenix Console（主控制台）
  modules/music   → Phoenix Music Player.exe（独立安装，独立数据目录）
  modules/video   → Phoenix Sub Player.exe（独立安装，独立数据目录，可由音乐播放器「设置→凤凰增强」唤起）
  modules/search  → phoenix-musicdl-server.exe（端口 34115）
`

详见 docs/04-模块化架构.md 与 console/README.md。

## 开发

```powershell
cd vendor/lx-music-desktop
npm install --ignore-scripts      # better-sqlite3 需手动补 prebuilds 二进制
npm run build
node_modules\electron\dist\electron.exe . --remote-debugging-port=9222
```

sidecar 单独调试：`services/musicdl-server/.venv/Scripts/python.exe server.py --port 34115`。

## 授权

本项目新增代码沿用 Apache-2.0，与底子兼容；上游代码与素材归各原作者。
Copyright (c) 2026 Phoenix Studio

## 多语言与发布包

界面语言在构建期**锁定**：中文包恒为 `zh-cn`、英文包恒为 `en-us`，启动时若发现用户配置里的语言与构建语言不一致会强制写回，设置页也不再提供语言切换入口，因此两套包各自单语、不混排。

```powershell
node tools/set-lang.js zh     # 或 en
cd vendor/lx-music-desktop; node build-config/pack.js
$env:PHOENIX_LANG='zh'; node build-config/build-pack.js target=win arch=x64 type=setup
$env:PHOENIX_LANG='zh'; node build-config/build-pack.js target=win arch=x64 type=portable
```

`release/` 内是十二个成品（中英各一套，各含安装包与便携包）：

| 语言 | 音乐模块 | 控制台 | 视频模块 |
| --- | --- | --- | --- |
| 简体中文 | `Phoenix Music Player-v1.0.0-x64-Setup-zh.exe` / `-portable-zh.exe` | `Phoenix Console-v1.0.0-Setup-zh.exe` / `-portable-zh.zip` | `Phoenix Sub Player-v1.0.0-Setup-zh.exe` / `-portable-zh.zip` |
| English | `Phoenix Music Player-v1.0.0-x64-Setup-en.exe` / `-portable-en.exe` | `Phoenix Console-v1.0.0-Setup-en.exe` / `-portable-en.zip` | `Phoenix Sub Player-v1.0.0-Setup-en.exe` / `-portable-en.zip` |

`SHA256SUMS.txt` 为对应校验值。语言机制细节见 `docs/03-构建与验收.md`。

## 视频模块（Phoenix Sub Player）

独立进程、独立目录、独立配置的视频播放模块，解码内核为 mpv/FFmpeg，由主控台或音乐播放器唤起，不内嵌。

- 硬解 `auto-safe`，失败自动降级软解并提示；HDR 直通与色调映射、杜比/DTS 直通、多音轨多字幕、2K/4K/8K 缓冲参数均已内置；
- 待机页为黑金 + 金色凤凰徽记，播放窗口由 mpv 独立弹出；
- 「播放设置 → 上游与许可」列出 Transub Player、LX Music Desktop/Mobile、Any Listen、musicdl、mpv、mpv-winbuild-cmake、Electron 的作者与协议，可点击跳转；
- Transub Player 仓库未声明许可证，按"保留所有权利"处理，**不分发其任何代码**，仅在设置页与文档致谢；详见 `docs/05-视频模块.md`。

视频模块打包（中英各一套：安装包 + 便携 zip）：

```powershell
# 中文
node tools/set-lang.js zh
cd video
$env:PHOENIX_LANG='zh'
node ..\vendor\lx-music-desktop\node_modules\electron-builder\cli.js --win nsis --x64 --config build-config.cjs

# 英文（生成目录后压缩成便携 zip）
node ..\tools\set-lang.js en
$env:PHOENIX_LANG='en'
node ..\vendor\lx-music-desktop\node_modules\electron-builder\cli.js --win --x64 --dir --config build-config.cjs
Compress-Archive -Path .\dist\win-unpacked\* -DestinationPath ..\release\"Phoenix Sub Player-v1.0.0-portable-en.zip"
```

`release\SHA256SUMS.txt` 由 `tools\make-sha256.ps1` 生成，覆盖全部十二个包。

