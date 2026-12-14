# Phoenix Studio v1.0.0 · 桌面三件套

永久免费、仅供个人使用的 Windows 桌面产品线。三个模块各自独立进程、独立目录、独立配置，控制台只负责唤起。

| 模块 | 说明 | 代码基座 |
| --- | --- | --- |
| **Phoenix Music Player** | 音乐播放、曲库、歌单、歌词、音效，附带本地搜索下载 | LX Music Desktop（Apache-2.0，修改版） |
| **Phoenix Sub Player** | 独立视频播放窗口，mpv 内核子进程，待机页金色凤凰 | 自建外壳（Electron）+ mpv（GPLv2+） |
| **Phoenix Console** | 启动台，识别并唤起上面两个模块与搜索服务 | 自建（Electron） |

## 本次包含

中英各一套，每套含安装包与便携包，共 12 个文件：

- `Phoenix Music Player-v1.0.0-x64-Setup-{zh,en}.exe` / `-portable-{zh,en}.exe`
- `Phoenix Sub Player-v1.0.0-Setup-{zh,en}.exe` / `-portable-{zh,en}.zip`
- `Phoenix Console-v1.0.0-Setup-{zh,en}.exe` / `-portable-{zh,en}.zip`
- `SHA256SUMS.txt` 校验值

界面语言在构建期锁定：中文包恒为简体中文，英文包恒为英文，启动时强制写回，设置页不提供语言切换，因此两套包各自单语、不混排。

## 这一版做了什么

**音乐模块**
- 修复「设置 → 凤凰增强 → 打开视频模块」找不到程序的问题（打包后 `process.env` 被静态替换导致路径残缺）；
- 启动时把语言强制写回构建语言，解决中英包混排；
- 视频模块可由音乐播放器或控制台唤起，独立窗口、独立配置。

**视频模块**
- 硬解 `auto-safe`，硬解初始化失败自动降级软解并提示；
- HDR 直通与色调映射、杜比/DTS 直通、多音轨多字幕切换、2K/4K/8K 预加载缓冲参数；
- 容器覆盖 MKV / MP4 / TS / M2TS / MOV / AVI / RMVB / WebM 等；
- 待机页为黑金 + 金色凤凰徽记。

**三端许可披露**
- 音乐：设置 → 关于；视频：播放设置 → 上游与许可；控制台：页脚「上游与许可」；
- 均列出项目名、作者、协议、仓库链接；
- 许可证原文随包附于 `resources\licenses\`（含 `phoenix-upstream\` 子目录与总表）。

## 上游与协议

| 项目 | 作者 | 协议 | 处理方式 |
| --- | --- | --- | --- |
| [lx-music-desktop](https://github.com/lyswhut/lx-music-desktop) | lyswhut | Apache-2.0 | fork 并修改，保留 LICENSE/NOTICE，显著标注改动 |
| [lx-music-mobile](https://github.com/lyswhut/lx-music-mobile) | lyswhut | Apache-2.0 | 移动端后续沿用，本版未分发 |
| [musicdl](https://github.com/CharlesPikachu/musicdl) | CharlesPikachu | PolyForm Noncommercial 1.0.0 | 独立进程随包，仅限非商业 |
| [any-listen](https://github.com/any-listen/any-listen) | any-listen | AGPL-3.0 + 禁止商用附加条款 | 不并入代码，仅预留对接用户自建服务的接口 |
| [Transub-Player](https://github.com/dlsandy/Transub-Player) | dlsandy | 未声明许可证（保留所有权利） | 不复制、不修改、不分发，仅作设计参考 |
| [mpv](https://github.com/mpv-player/mpv) | mpv-player | GPLv2+ | 独立子进程，未修改，二进制来自 shinchiro 构建 |
| [Electron](https://github.com/electron/electron) | OpenJS Foundation | MIT | 桌面运行时 |

## 已知限制

- AI 字幕识别校对、字幕翻译、画质增强、音频降噪为接口位预留，尚未实现；
- 8K 与杜比视界/Atmos 的实测受测试机硬件限制（Intel HD 630 无法实时软解 8K），硬解链路未在支持 8K 的显卡上验证；
- 仅提供 Windows x64 包。

## English

Free for personal use, Windows x64, three separate processes (music / video / console). Chinese and English builds are shipped as separate installers and portable packages; the UI language is locked at build time, so neither build mixes languages. Video playback runs on an unmodified mpv child process; Transub Player is referenced for design only and its code is not used or redistributed. Full upstream license texts are bundled under `resources\licenses\`.

---

## 校验与文件名说明

- 每个包的 SHA-256 见附件 `SHA256SUMS.txt`（格式 `哈希  文件名`）。
- GitHub 上传时会把文件名中的空格自动转为 `.`，因此资产名形如 `Phoenix.Music.Player-v1.0.0-x64-Setup-zh.exe`。校验前把下载文件名改回 `SHA256SUMS.txt` 中记录的原名即可，哈希值不变。

**Verification**: SHA-256 digests are attached in `SHA256SUMS.txt`. GitHub replaces spaces in asset names with dots; rename downloaded files to match the names in `SHA256SUMS.txt` before running `sha256sum -c`. Hashes are unaffected.
