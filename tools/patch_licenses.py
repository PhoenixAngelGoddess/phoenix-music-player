"""更新安装包许可文本并补充上游许可清单（licenses/ 会随包分发）。"""
import pathlib, shutil

root = pathlib.Path(r"C:\Users\Queen\Doubao\chats\2026-12-12\new-chat\src\phoenix-player\vendor\lx-music-desktop")
lic = root / "licenses"

notice_zh = (
    "Phoenix Music Player 由 Phoenix Studio 基于 LX Music 桌面版（作者：落雪无痕 / lyswhut，"
    "Apache License 2.0）二次开发，属于修改版本，与上游作者无隶属关系，也未获得其背书。\n"
    "本软件永久免费、仅供个人使用。\n"
    "上游项目：LX Music 桌面版（Apache-2.0）、LX Music 移动版（Apache-2.0）、"
    "Any Listen（AGPL-3.0，未包含其代码）、musicdl（PolyForm Noncommercial 1.0.0，独立进程调用）、"
    "Transub Player（未声明许可证，未分发其代码）。\n"
    "完整许可与版权声明见安装目录 licenses 文件夹。\n\n"
)

notice_en = (
    "Phoenix Music Player is a modified distribution of LX Music Desktop (author: lyswhut, "
    "Apache License 2.0), maintained by Phoenix Studio. It is not affiliated with, or endorsed by, "
    "the original author.\nThis software is free of charge and for personal use only.\n"
    "Upstream projects: LX Music Desktop (Apache-2.0), LX Music Mobile (Apache-2.0), "
    "Any Listen (AGPL-3.0, code not included), musicdl (PolyForm Noncommercial 1.0.0, invoked as a "
    "separate process), Transub Player (no license declared, code not distributed).\n"
    "See the licenses folder for full license texts.\n\n"
)

zh = (lic / "license_zh.txt").read_text(encoding="utf-8")
if not zh.startswith("Phoenix Music Player"):
    zh = notice_zh + zh.replace("指 LX Music 桌面版项目", "指 Phoenix Music Player（Phoenix Studio 基于 LX Music 修改的桌面播放器）")
    (lic / "license_zh.txt").write_text(zh, encoding="utf-8")

en = (lic / "license_en.txt").read_text(encoding="utf-8")
if not en.startswith("Phoenix Music Player"):
    en = notice_en + en.replace(
        "the LX Music Desktop Edition (aka lx-music-desktop) project",
        "Phoenix Music Player, a modified distribution of LX Music Desktop maintained by Phoenix Studio",
    )
    (lic / "license_en.txt").write_text(en, encoding="utf-8")

# 上游许可与清单
shutil.copyfile(root / "LICENSE", lic / "LX-Music-Apache-2.0.txt")
shutil.copyfile(root / "NOTICE", lic / "NOTICE.txt")

third = lic / "THIRD-PARTY.md"
third.write_text(
    "# 第三方组件与许可 / Third-party components\n\n"
    "| 项目 | 作者 | 许可证 | 用法 |\n| --- | --- | --- | --- |\n"
    "| [LX Music 桌面版](https://github.com/lyswhut/lx-music-desktop) | 落雪无痕 (lyswhut) | Apache-2.0 | 本项目基础代码（修改版） |\n"
    "| [LX Music 移动版](https://github.com/lyswhut/lx-music-mobile) | 落雪无痕 (lyswhut) | Apache-2.0 | 移动端计划沿用 |\n"
    "| [Any Listen](https://github.com/any-listen/any-listen) | any-listen | AGPL-3.0 + 禁止商用 | 未包含代码，仅预留外部对接 |\n"
    "| [musicdl](https://github.com/CharlesPikachu/musicdl) | CharlesPikachu | PolyForm Noncommercial 1.0.0 | 独立进程调用，非商业用途 |\n"
    "| [Transub Player](https://github.com/dlsandy/Transub-Player) | dlsandy | 未声明（保留所有权利） | 不分发、不修改，用户自行安装 |\n\n"
    "LX Music 的完整 Apache-2.0 许可证见 `LX-Music-Apache-2.0.txt`，修改说明见 `NOTICE.txt`。\n",
    encoding="utf-8",
)

print("licenses updated:", [p.name for p in sorted(lic.iterdir())])
