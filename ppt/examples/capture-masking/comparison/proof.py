"""Render one comparison deck with the same Korean spacing policy as the original."""
from pathlib import Path
import argparse
import json
import re
import subprocess
from zipfile import ZipFile

from pypdf import PdfReader

BASE = "https://github.com/HighKcal/capture-masking/"
LINKS = {BASE + s for s in ("releases/tag/windows-v0.1.2", "releases/tag/ubuntu-v0.1.2",
                          "blob/main/assets/linux/examples/synthetic.png")}


def run(*args):
    return subprocess.check_output(args, text=True, timeout=150).strip()


def check_pdf(pdf):
    r = PdfReader(pdf)
    assert len(r.pages) == 6
    found = []
    for n, page in enumerate(r.pages, 1):
        w, h = float(page.mediabox.width), float(page.mediabox.height)
        assert abs(w / h - 16 / 9) < 0.002
        for ann in page.get('/Annots', []):
            item = ann.get_object()
            action = item.get('/A')
            if not action or not action.get_object().get('/URI'):
                continue
            uri = action.get_object()['/URI']
            x1, y1, x2, y2 = map(float, item['/Rect'])
            assert x2 > x1 and y2 > y1 and 0 <= x1 < w and 0 <= y1 < h
            if n == 6:
                found.append(uri)
    assert LINKS.issubset(found), found
    pages = run('pdftotext', '-layout', pdf, '-').split('\f')
    assert len(pages) == len(r.pages)
    assert '가림캡처' in re.sub(r'\s+', '', pages[0])
    for value in (60, 149, 117, 19, 4, 9, 23):
        assert re.search(rf'(?<!\d){value}(?!\d)', pages[4]), (value, pages[4])
    return pages


def proof(deck, dest):
    base = Path.cwd()
    deck, dest = base / deck, base / dest
    assert (base / 'PPT_Design_Workflow.txt').is_file()
    assert deck.is_relative_to(base) and deck == deck.resolve() and deck.suffix == '.pptx'
    assert dest.resolve() == dest and dest.is_relative_to(base / '.work')
    dest.mkdir(parents=True)
    raw = json.loads(run('python3', '-B', 'exports/0002/scripts/inspect_deck.py', deck, '--json'))
    (dest / 'inventory.json').write_text(json.dumps(raw, ensure_ascii=False, indent=2))
    assert len(raw['slides']) == 6 and not any(s['hidden'] for s in raw['slides'])
    assert all(any(t.strip() for t in s['notes']) for s in raw['slides'])
    office = ['soffice', '-env:UserInstallation=' + (dest / 'profile').as_uri(), '--headless']
    run(*office, '--convert-to', 'odp', '--outdir', dest, deck)
    # Only adjust Impress typesetting on a disposable ODP. Never resave the source.
    with ZipFile(dest / (deck.stem + '.odp')) as src, ZipFile(dest / 'print.odp', 'x') as dst:
        for entry in src.infolist():
            data = src.read(entry)
            if entry.filename == 'styles.xml':
                data = data.replace(b'style:text-autospace="ideograph-alpha"',
                                    b'style:text-autospace="none"')
            dst.writestr(entry, data)
    options = ('pdf:impress_pdf_Export:{"UseLosslessCompression":{"type":"boolean","value":"true"},'
               '"ReduceImageResolution":{"type":"boolean","value":"false"},'
               '"UseTaggedPDF":{"type":"boolean","value":"true"}}')
    run(*office, '--convert-to', options, '--outdir', dest, dest / 'print.odp')
    pdf = dest / 'print.pdf'
    views = dest / 'views'
    views.mkdir()
    run('pdftoppm', '-scale-to-x', '1280', '-scale-to-y', '-1', '-png', pdf, views / 'page')
    pages = check_pdf(pdf)
    (dest / 'text.txt').write_text('\f'.join(pages))
    print(pdf)
    print(run('pdfinfo', '-url', pdf))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('deck')
    parser.add_argument('dest')
    proof(**vars(parser.parse_args()))
