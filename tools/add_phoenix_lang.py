import json, pathlib

root = pathlib.Path(r"C:\Users\Queen\Doubao\chats\2026-12-12\new-chat\src\phoenix-player\vendor\lx-music-desktop\src\lang")
labels = {
    "zh-cn": "凤凰增强",
    "zh-tw": "鳳凰增強",
    "en-us": "Phoenix Boost",
    "ko-kr": "피닉스 기능",
}
for code, label in labels.items():
    p = root / f"{code}.json"
    data = json.loads(p.read_text(encoding="utf-8"))
    data["setting__phoenix"] = label
    p.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(code, data["setting__phoenix"])
