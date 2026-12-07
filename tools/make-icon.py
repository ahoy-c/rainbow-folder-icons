"""Иконка расширения: три папки каскадом, чистые цвета Material.

128x128 для Marketplace, 256x256 для запаса качества.
"""

from PIL import Image, ImageDraw

BG_TOP = (42, 45, 51)
BG_BOTTOM = (24, 26, 30)

# Material-цвета: розовый, жёлтый, зелёный
COLORS = [
    ((236, 64, 122), (252, 228, 236)),   # pink-500 + pink-50
    ((251, 192, 45), (255, 253, 231)),   # yellow-700 + yellow-50
    ((104, 159, 56), (220, 237, 200)),   # light-green-700 + light-green-100
]


def folder_shape(d, x, y, w, h, body, inner):
    """Папка с язычком и внутренним бликом."""
    r = int(w * 0.09)
    tab_w = int(w * 0.40)
    tab_h = int(h * 0.26)

    # язычок
    d.rounded_rectangle([x, y, x + tab_w, y + tab_h + r], radius=r, fill=body)
    # тело
    d.rounded_rectangle([x, y + tab_h, x + w, y + h], radius=r, fill=body)
    # блик внутри (создаёт объём)
    inset = int(w * 0.11)
    d.rounded_rectangle(
        [x + inset, y + tab_h + inset, x + w - inset, y + h - inset],
        radius=max(2, r // 2),
        fill=inner,
    )


def make(size=256):
    s = size / 256.0

    # фон с вертикальным градиентом
    img = Image.new("RGB", (size, size), BG_TOP)
    d = ImageDraw.Draw(img)
    for i in range(size):
        t = i / max(1, size - 1)
        c = tuple(int(BG_TOP[k] + (BG_BOTTOM[k] - BG_TOP[k]) * t) for k in range(3))
        d.line([(0, i), (size, i)], fill=c)

    w = int(150 * s)
    h = int(96 * s)
    step_x = int(16 * s)
    step_y = int(52 * s)
    x0 = int((size - w - step_x * 2) / 2)
    y0 = int((size - h - step_y * 2) / 2) - int(4 * s)

    for i, (body, inner) in enumerate(COLORS):
        x = x0 + step_x * i
        y = y0 + step_y * i

        # тень
        shadow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        folder_shape(ImageDraw.Draw(shadow), x, y + int(4 * s), w, h, (0, 0, 0, 70), (0, 0, 0, 0))
        img = Image.alpha_composite(img.convert("RGBA"), shadow).convert("RGB")

        folder_shape(ImageDraw.Draw(img), x, y, w, h, body, inner)

    # скругление полотна
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        [0, 0, size - 1, size - 1], radius=int(52 * s), fill=255
    )
    out = Image.new("RGB", (size, size), (0, 0, 0))
    out.paste(img, (0, 0), mask)
    return out


if __name__ == "__main__":
    big = make(256)
    big.save("icon-256.png")
    big.resize((128, 128), Image.LANCZOS).save("icon.png")
    print("готово")
