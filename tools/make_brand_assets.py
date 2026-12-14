"""把品牌素材加工成 Windows 图标集与主题背景图。"""
from PIL import Image, ImageEnhance
import pathlib

brand = pathlib.Path(r"C:\Users\Queen\Doubao\chats\2026-12-12\new-chat\src\phoenix-player\brand")
icons_dir = pathlib.Path(r"C:\Users\Queen\Doubao\chats\2026-12-12\new-chat\src\phoenix-player\vendor\lx-music-desktop\resources\icons")
theme_dir = pathlib.Path(r"C:\Users\Queen\Doubao\chats\2026-12-12\new-chat\src\phoenix-player\vendor\lx-music-desktop\src\common\theme\images")

# 图标：方形居中裁切后重采样
src = Image.open(brand / "phoenix-emblem.png").convert("RGBA")
w, h = src.size
side = min(w, h)
src = src.crop(((w - side) // 2, (h - side) // 2, (w + side) // 2, (h + side) // 2))
src.save(brand / "phoenix-icon-1024.png")

sizes = [16, 32, 48, 64, 128, 256, 512]
for s in sizes:
    src.resize((s, s), Image.LANCZOS).save(icons_dir / f"{s}x{s}.png")
src.resize((512, 512), Image.LANCZOS).save(icons_dir / "icon.png")
# 多尺寸 ico（含 256）
src.save(icons_dir / "icon.ico", sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])

# 背景：压暗 + 向右渐隐，做成主题壁纸
bg = Image.open(brand / "phoenix-bg-raw.png").convert("RGB")
bg = bg.resize((1920, 1080), Image.LANCZOS)
bg = ImageEnhance.Brightness(bg).enhance(0.55)
bg = ImageEnhance.Color(bg).enhance(1.05)
bg.save(theme_dir / "phoenix_bg.png", optimize=True)

print("ok", [p.name for p in sorted(icons_dir.glob("*"))])
print("bg", (theme_dir / "phoenix_bg.png").stat().st_size)
