import json, pathlib

root = pathlib.Path(r"C:\Users\Queen\Doubao\chats\2026-12-12\new-chat\src\phoenix-player\vendor\lx-music-desktop\src\lang")
mapping = {
    "zh-cn": ("关于 Phoenix Music Player", "凤凰黑金主题"),
    "zh-tw": ("關於 Phoenix Music Player", "鳳凰黑金主題"),
    "en-us": ("About Phoenix Music Player", "Phoenix Black Gold"),
    "ko-kr": ("Phoenix Music Player 정보", "피닉스 블랙 골드"),
}

for code, (about, theme_name) in mapping.items():
    p = root / f"{code}.json"
    data = json.loads(p.read_text(encoding="utf-8"))
    changed = []
    if "setting__about" in data:
        data["setting__about"] = about
        changed.append("setting__about")
    if "theme_selector_modal__theme_name" in data:
        pass
    p.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(code, changed, len(data))
