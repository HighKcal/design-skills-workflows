"""Finalize the Korean Garim Capture example and export its PDF from the saved PPTX."""
import os
from pathlib import Path
import re
import subprocess
import sys
from xml.etree import ElementTree as ET
from zipfile import ZipFile


def run(*args):
    return subprocess.check_output(args, text=True, timeout=120).strip()


def export(directory):
    root = Path.cwd()
    work = root / directory
    if (work.resolve() != work or not work.is_relative_to(root / '.work')
            or not (root / 'PPT_Design_Workflow.txt').is_file()):
        raise ValueError('Run from ppt/ and use the freshly built .work/ subdirectory.')
    source = work / 'out/deck.pptx'
    assert source.resolve() == source and source.is_file()
    stage = work / 'publish'
    stage.mkdir()
    # Preserve every slide, asset, note and workbook. Set document properties separately.
    with ZipFile(source) as src, ZipFile(stage / 'candidate.pptx', 'x') as dst:
        for entry in src.infolist():
            data = src.read(entry)
            if entry.filename == 'docProps/core.xml':
                data = data.replace(b'>Walnut Exporter<', b'><')
                data = data.replace(b'>Presentation<', '>가림캡처 소개<'.encode())
            if entry.filename == 'docProps/app.xml':
                for field in ('Slides', 'Notes'):
                    data = data.replace(f'<ap:{field}>0<'.encode(), f'<ap:{field}>6<'.encode())
            dst.writestr(entry, data)
    print(run(os.environ['RUNTIME_NODE'], 'tools/refinalize.mjs', stage, source,
              'Noto Sans CJK KR', '12192000,6858000', '6', '-', '5', '--review'))
    deck = stage / 'out/deck.pptx'
    with ZipFile(source) as src, ZipFile(deck) as dst:
        assert set(src.namelist()) == set(dst.namelist())
        assert {k for k in src.namelist() if src.read(k) != dst.read(k)} <= {
            'docProps/core.xml', 'docProps/app.xml'}
        assert '가림캡처 소개' in dst.read('docProps/core.xml').decode()
        rels = ET.fromstring(dst.read('ppt/slides/_rels/slide6.xml.rels'))
        links = [rel.get('Target') for rel in rels if rel.get('Type').endswith('/hyperlink')]
    # In the print copy only, suppress the extra gaps Impress inserts around
    # mixed Korean and Latin text, e.g. in the executable name. See research/spacing.md.
    office = ['soffice', '-env:UserInstallation=' + (stage / 'profile').as_uri(), '--headless']
    run(*office, '--convert-to', 'odp', '--outdir', stage, deck)
    with ZipFile(stage / 'deck.odp') as src, ZipFile(stage / 'print.odp', 'x') as dst:
        for entry in src.infolist():
            data = src.read(entry)
            if entry.filename == 'styles.xml':
                data = data.replace(b'style:text-autospace="ideograph-alpha"',
                                    b'style:text-autospace="none"')
            dst.writestr(entry, data)
    options = ('pdf:impress_pdf_Export:{"UseLosslessCompression":{"type":"boolean","value":"true"},'
               '"ReduceImageResolution":{"type":"boolean","value":"false"},'
               '"UseTaggedPDF":{"type":"boolean","value":"true"}}')
    run(*office, '--convert-to', options, '--outdir', stage, stage / 'print.odp')
    pdf = stage / 'out/deck.pdf'
    (stage / 'print.pdf').rename(pdf)
    assert re.search(r'^Pages:\s+6$', run('pdfinfo', pdf), re.M)
    assert len(links) == 3 and set(links) == set(re.findall(r'https://\S+', run('pdfinfo', '-url', pdf)))
    pages = run('pdftotext', '-layout', pdf, '-').split('\f')
    assert len(pages) == 6 and '가림캡처.exe' in pages[5]
    norm = lambda s: re.sub(r'\s+', '', s)
    raw = (work / 'actual/pages.txt').read_text().strip().split('\f')
    assert list(map(norm, raw)) == list(map(norm, pages))
    views = stage / 'views'
    views.mkdir()
    run('pdftoppm', '-scale-to-x', '1280', '-scale-to-y', '-1', '-png', pdf, views / 'slide')
    print(deck, pdf, sep='\n')


if __name__ == '__main__':
    export(sys.argv[1])
