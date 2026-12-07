"""Генерация демонстрационных скриншотов для README.

Рисует имитацию дерева Explorer: слева «до», справа «после».
"""

from PIL import Image, ImageDraw, ImageFont
import os

W, H = 1200, 630
BG = (30, 33, 38)
PANEL = (37, 41, 47)
TEXT = (204, 204, 204)
DIM = (128, 128, 128)
ACCENT = (86, 156, 214)

# Material-цвета папок
COLORS = {
    "features": (104, 159, 56),
    "domain": (25, 118, 210),
    "auth": (249, 168, 37),
    "infra": (251, 192, 45),
    "migrations": (236, 64, 122),
}
GRAY = (144, 164, 174)

TREE = [
    (0, "src", None),
    (1, "Modules", None),
    (2, "Recipes", None),
    (3, "Features", "features"),
    (4, "CreateRecipe", "features"),
    (4, "DeleteRecipe", "features"),
    (4, "GetRecipeById", "features"),
    (3, "Domain", "domain"),
    (4, "Entities", "domain"),
    (3, "Authorization", "auth"),
    (4, "Policies", "auth"),
    (3, "Infrastructure", "infra"),
    (4, "Persistence", "infra"),
    (3, "Migrations", "migrations"),
]


def load_font(size):
    for name in ["segoeui.ttf", "arial.ttf", "DejaVuSans.ttf"]:
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default()


def draw_folder(d, x, y, color, size=13):
    """Простая иконка папки."""
    r = max(2, size // 5)
    tab_w = int(size * 0.42)
    tab_h = int(size * 0.30)
    # язычок
    d.rounded_rectangle([x, y, x + tab_w, y + tab_h + r], radius=r, fill=color)
    # тело
    d.rounded_rectangle(
        [x, y + tab_h, x + size, y + size], radius=r, fill=color
    )


def draw_tree(img, d, x0, y0, colored, font, title):
    d.text((x0, y0 - 42), title, fill=ACCENT if colored else DIM, font=font)
    d.line([(x0, y0 - 16), (x0 + 470, y0 - 16)], fill=(60, 64, 70), width=1)

    y = y0
    for depth, name, key in TREE:
        indent = 26 + depth * 18
        # направляющая линия вложенности
        if depth > 0:
            d.line(
                [(x0 + indent - 12, y - 8), (x0 + indent - 12, y + 18)],
                fill=(58, 62, 68),
                width=1,
            )

        color = COLORS.get(key, GRAY) if colored else GRAY
        draw_folder(d, x0 + indent, y + 2, color)
        d.text((x0 + indent + 22, y + 1), name, fill=TEXT, font=font)
        y += 33


def main():
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)

    font_title = load_font(26)
    font = load_font(17)
    font_small = load_font(14)

    d.text((48, 34), "Rainbow Folder Icons", fill=(240, 240, 240), font=font_title)
    d.text(
        (48, 72),
        "Color by folder name, inherited by all subfolders",
        fill=DIM,
        font=font_small,
    )

    draw_tree(img, d, 48, 170, False, font, "Without")
    draw_tree(img, d, 620, 170, True, font, "With Rainbow Folder Icons")

    img.save("images/screenshot-compare.png")

    # отдельный кроп с «после»
    right = img.crop((600, 100, 1140, 620))
    right.save("images/screenshot-features.png")

    print("готово: images/screenshot-compare.png, images/screenshot-features.png")


if __name__ == "__main__":
    os.makedirs("images", exist_ok=True)
    main()
