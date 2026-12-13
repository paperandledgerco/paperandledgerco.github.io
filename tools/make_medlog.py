"""Build the free large-print medication log sample (original page, not taken from the paid binder).

Usage: python tools/make_medlog.py   -> caregiver/medication-log-large-print-letter.pdf and -a4.pdf
Font: Atkinson Hyperlegible (SIL Open Font Licence), embedded. Body text >= 18 pt (APH large-print standard).
"""
import os, sys
from reportlab.lib.pagesizes import letter, A4, landscape
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

FONTS = os.environ.get("ATKINSON_DIR", r"C:\Users\joyne\.claude\mastery\domains\etsy-digital-products\fonts")
pdfmetrics.registerFont(TTFont("AH", os.path.join(FONTS, "AtkinsonHyperlegible-Regular.ttf")))
pdfmetrics.registerFont(TTFont("AHB", os.path.join(FONTS, "AtkinsonHyperlegible-Bold.ttf")))
INK = (0.086, 0.137, 0.227)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

COLS = [("Medicine and strength", 0.29), ("How much", 0.14), ("When", 0.17),
        ("What it is for", 0.175), ("Doctor", 0.115), ("Started", 0.11)]


def build(path, size):
    W, H = landscape(size)
    c = canvas.Canvas(path, pagesize=(W, H))
    c.setTitle("Large-print medication log (free sample)")
    c.setAuthor("Paper & Ledger Co")
    c.setSubject("Printable medication list for family caregivers. Not medical advice.")
    c.setFillColorRGB(*INK); c.setStrokeColorRGB(*INK)
    m = 36
    y = H - m - 26
    c.setFont("AHB", 30); c.drawString(m, y, "Medication list")
    c.setFont("AH", 18); c.drawRightString(W - m, y + 4, "List updated on: ____________")
    y -= 40
    c.setFont("AHB", 18); c.drawString(m, y, "Name:")
    c.setLineWidth(1.2); c.line(m + 62, y - 4, W / 2 - 20, y - 4)
    c.drawString(W / 2, y, "Allergies:"); c.line(W / 2 + 92, y - 4, W - m, y - 4)
    y -= 36
    c.drawString(m, y, "Pharmacy and phone:"); c.line(m + 190, y - 4, W - m, y - 4)
    y -= 22
    # table
    tw = W - 2 * m
    top = y
    head_h = 34
    footer_h = 52
    rows = 6
    row_h = (top - head_h - m - footer_h) / rows
    c.setFillColorRGB(0.92, 0.89, 0.82)
    c.rect(m, top - head_h, tw, head_h, stroke=0, fill=1)
    c.setFillColorRGB(*INK)
    x = m
    c.setFont("AHB", 18)
    xs = [m]
    for name, frac in COLS:
        w = tw * frac
        fs = 18
        while pdfmetrics.stringWidth(name, "AHB", fs) > w - 10 and fs > 16:
            fs -= 0.5
        if pdfmetrics.stringWidth(name, "AHB", fs) > w - 10:
            raise SystemExit(f"header '{name}' does not fit at 16 pt")
        c.setFont("AHB", fs)
        c.drawString(x + 6, top - head_h + 10, name)
        x += w; xs.append(x)
    c.setLineWidth(2)
    c.rect(m, top - head_h - rows * row_h, tw, head_h + rows * row_h, stroke=1, fill=0)
    c.setLineWidth(1.2)
    for i in range(rows + 1):
        yy = top - head_h - i * row_h
        c.line(m, yy, m + tw, yy)
    for xx in xs[1:-1]:
        c.line(xx, top, xx, top - head_h - rows * row_h)
    fy = top - head_h - rows * row_h - 22
    lines = [("AH", 16, "List every prescription, over-the-counter medicine, vitamin and supplement."),
             ("AH", 11, "Free sample from paperandledgerco.github.io/caregiver  \u00b7  Not medical advice: follow the doctor's and pharmacist's instructions.")]
    for font, fs, text in lines:
        if pdfmetrics.stringWidth(text, font, fs) > tw:
            raise SystemExit(f"footer line does not fit: {text[:40]}")
        c.setFont(font, fs); c.drawString(m, fy, text); fy -= 19
    c.showPage(); c.save()
    return row_h


if __name__ == "__main__":
    for tag, size in (("letter", letter), ("a4", A4)):
        p = os.path.join(ROOT, "caregiver", f"medication-log-large-print-{tag}.pdf")
        rh = build(p, size)
        print(p, os.path.getsize(p), "bytes, row height", round(rh / 72 * 25.4, 1), "mm")
