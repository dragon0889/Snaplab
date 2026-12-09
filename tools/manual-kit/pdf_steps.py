"""Cuts a one-frame-per-page building manual PDF (Yahboom WOM Sensor Kit) into steps.

A step starts on a page whose parts box (blue, top left) lists "xN"; the pages after it are the step's other frames.
Writes work/<model>/pdf-steps/sNN-pK.png, sNN-parts.png and layout.json. Usage:
    python tools/manual-kit/pdf_steps.py <pdf> <model> <first page> <last page>     (1-based, title page excluded)
"""
import json
import os
import sys

import pymupdf

pdf, model, first, last = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
out = os.path.join("work", model, "pdf-steps")
os.makedirs(out, exist_ok=True)
doc = pymupdf.open(pdf)
DPI = 108  # 960 pt page -> 1440 px


def is_blue(px):
    r, g, b = px[:3]
    return b > 180 and r < 120 and 120 < g < 200


def parts_box(pix):
    """Right and bottom edge of the blue parts box anchored at the top-left corner, or None."""
    w, h = pix.width, pix.height
    y = int(h * 0.04)
    x0 = next((x for x in range(0, w // 3) if is_blue(pix.pixel(x, y))), None)
    if x0 is None:
        return None
    x1 = x0
    while x1 + 1 < w and any(is_blue(pix.pixel(x1 + d, y)) for d in range(1, 12)):
        x1 += 1
    x = x0 + 20
    y1 = y
    while y1 + 1 < h and any(is_blue(pix.pixel(x, y1 + d)) for d in range(1, 12)):
        y1 += 1
    return x0, x1, y1


steps = []
for n in range(first, last + 1):
    page = doc[n - 1]
    pix = page.get_pixmap(dpi=DPI)
    starts = "×" in (page.get_text() or "")
    if starts or not steps:
        steps.append({"step": len(steps) + 1, "panels": [], "parts": None, "pages": []})
    step = steps[-1]
    tag = f"s{step['step']:02d}"
    name = f"{tag}-p{len(step['panels']) + 1}.png"
    pix.save(os.path.join(out, name))
    step["panels"].append(f"pdf-steps/{name}")
    step["pages"].append(n)
    if starts:
        box = parts_box(pix)
        if box:
            x0, x1, y1 = box
            clip = pymupdf.Rect(0, 0, (x1 + 4) * 72 / DPI, (y1 + 4) * 72 / DPI)
            page.get_pixmap(dpi=DPI, clip=clip).save(os.path.join(out, f"{tag}-parts.png"))
            step["parts"] = f"pdf-steps/{tag}-parts.png"

with open(os.path.join("work", model, "pdf-layout.json"), "w", encoding="utf8") as f:
    json.dump({"model": model, "pdf": os.path.basename(pdf), "pages": [first, last], "steps": steps}, f, indent=1)
print(model, len(steps), "steps,", sum(len(s["panels"]) for s in steps), "frames,", sum(1 for s in steps if s["parts"]), "parts boxes")
