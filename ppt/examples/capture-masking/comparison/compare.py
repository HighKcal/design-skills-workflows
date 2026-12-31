"""Make a six-page, four-way proof without rasterizing text or changing slide order."""
from io import BytesIO
from pathlib import Path
import subprocess
import sys

from pypdf import PdfReader, PdfWriter, Transformation
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

DECKS = [
    ("audience-pptx", "소개"),
    ("Anthropic PPTX", "Anthropic-PPTX"),
    ("PPTAgent", "PPTAgent"),
    ("PPT Master", "PPT-Master"),
]
TOPICS = ["표지", "가림 전후", "사용 방법", "내 PC에서 처리하는 과정", "평가 결과", "설치와 예제"]
W, H = 960, 540
GAP, LABEL = 24, 54
SIZE = W * 2 + 3 * GAP, 2 * (H + LABEL) + GAP


def plate(i):
    return GAP + (i % 2) * (W + GAP), GAP + (1 - i // 2) * (H + LABEL)


def frame(number):
    buf = BytesIO()
    c = canvas.Canvas(buf, pagesize=SIZE)
    c.setFillColor(HexColor("#1D2029"))
    c.rect(0, 0, *SIZE, fill=1, stroke=0)
    for i, (name, _) in enumerate(DECKS):
        x, y = plate(i)
        c.setFillColor(HexColor("#FAFBFF"))
        c.setFont("CompareLabel", 24)
        c.drawString(x + 1, y + H + 18, name)
    c.setFillColor(HexColor("#C2C6D2"))
    c.setFont("CompareLabel", 18)
    c.drawRightString(SIZE[0] - GAP, SIZE[1] - 34, f"{number:02d} / {len(TOPICS):02d}")
    c.showPage()
    c.save()
    buf.seek(0)
    return PdfReader(buf).pages[0]


def compare(dest):
    root = Path.cwd()
    out = root / dest
    assert out.resolve() == out and out.is_relative_to(root / '.work') and not out.exists()
    assert (root / 'PPT_Design_Workflow.txt').is_file()
    face = subprocess.check_output(['fc-match','-f','%{file}','Noto Sans:style=Bold'], text=True)
    pdfmetrics.registerFont(TTFont('CompareLabel', face))
    readers = [PdfReader(root / f"output/pdf/가림캡처-{tag}.pdf") for _, tag in DECKS]
    assert all(len(pdf.pages) == len(TOPICS) for pdf in readers)
    writer = PdfWriter()
    writer.add_metadata({"/Title": "가림캡처 소개 | 네 가지 PPT 스킬 비교"})
    writer.page_mode = "/UseNone"
    for j, topic in enumerate(TOPICS):
        view = writer.add_page(frame(j+1))
        for i, pdf in enumerate(readers):
            page = pdf.pages[j]
            w, h = float(page.mediabox.width), float(page.mediabox.height)
            assert abs(w/h - 16/9) < 0.002 and not page.rotation
            x, y = plate(i)
            scale = min(W / w, H / h)
            tx = x + (W - w * scale) / 2
            ty = y + (H - h * scale) / 2
            # PdfWriter transforms the hyperlink rectangles with their pages.
            view.merge_transformed_page(page, Transformation().scale(scale).translate(tx, ty))
        view.compress_content_streams()
        writer.add_outline_item(f"{j+1}. {topic}", j)
    writer.compress_identical_objects(remove_duplicates=True, remove_unreferenced=True)
    with out.open('xb') as fp:
        writer.write(fp)
    proof = PdfReader(out)
    assert len(proof.pages) == len(TOPICS)
    for j, pg in enumerate(proof.pages):
        assert len(pg.get('/Annots', [])) == sum(len(r.pages[j].get('/Annots', [])) for r in readers)
    print(out)


if __name__ == '__main__':
    compare(sys.argv[1])
