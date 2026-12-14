# Phoenix Console（主控制台）

只做启动与唤起，不内嵌音乐、视频、搜索任何一个模块。

## 结构

```
Phoenix Console.exe            主控制台（Electron，约 90 MB）
modules/
  music/    module.json        音乐模块：指向 Phoenix Music Player.exe（独立安装、独立更新）
  video/    module.json        视频模块：launch-video.ps1 + config.json，唤起用户自装播放器
  search/   module.json        搜索模块：phoenix-musicdl-server.exe，端口 34115
```

## 三个模块的边界

| 模块 | 进程 | 目录 | 配置 | 更新方式 |
| --- | --- | --- | --- | --- |
| 音乐 | Phoenix Music Player.exe | 自己的安装目录（默认 `%LOCALAPPDATA%\Programs\Phoenix Music Player`） | `%APPDATA%\phoenix-music-player` | 自己重装 / 覆盖安装包 |
| 视频 | 用户自装播放器（如 Transub Player） | 播放器自己的目录 | `modules/video/config.json` + 播放器自身配置 | 播放器自己升级 |
| 搜索 | phoenix-musicdl-server.exe | `modules/search` | 命令行参数 + `downloads/` | 替换 exe 即可 |

控制台自身配置在 `%APPDATA%\phoenix-console\modules.json`，只记录用户手动指定的模块路径，不混入任何模块的业务配置。

## 交互

- **启动**：以独立进程拉起模块，不等待、不接管窗口；音乐关掉不影响控制台。
- **设置路径**：音乐/搜索选择 exe；视频选择外部播放器 exe，写入 `modules/video/config.json`。
- **打开目录**：定位到模块目录或 exe 所在位置。
- 每 3 秒刷新状态：进程存活 + 搜索模块的 `/health`。

## 模块清单（module.json）

```json
{
  "id": "search",
  "name": "搜索模块 · musicdl 服务",
  "kind": "exe",
  "order": 3,
  "path": "phoenix-musicdl-server.exe",
  "args": ["--port", "34115"],
  "healthUrl": "http://127.0.0.1:34115/health"
}
```

`kind` 取 `exe` 或 `launcher`；新增模块只需在 `modules/` 下放一个目录和 `module.json`，控制台自动列出。
