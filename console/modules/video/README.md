# Phoenix 视频模块（外置）

本目录只放启动适配器，不放播放器本体。

## 为什么不内置

Transub Player（https://github.com/dlsandy/Transub-Player）仓库未声明任何开源许可证，按著作权默认规则属于「保留所有权利」，因此本项目：

- 不 fork、不修改它的代码；
- 不把它打包进安装包、不随包分发；
- 只在控制台里通过 `launch-video.ps1` 唤起用户自己安装的副本。

## 使用方式

1. 自行从官方发布页下载安装 Transub Player（要求 .NET 10）。
2. 在 Phoenix Console 里点视频模块的「设置路径」，选中它的 exe。
3. 路径会写入本目录的 `config.json`，视频模块以独立进程、独立窗口启动，与音乐模块互不影响。

## config.json

```json
{
  "targetPath": "C:\\Path\\To\\Transub Player.exe",
  "args": [],
  "workingDir": ""
}
```

`workingDir` 留空时使用播放器自身所在目录。
