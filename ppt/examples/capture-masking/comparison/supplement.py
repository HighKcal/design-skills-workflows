"""Restore notes, links, image descriptions and the document title on a copy."""
import argparse
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile

from lxml import etree as xml, html

A = '{http://schemas.openxmlformats.org/drawingml/2006/main}'
P = '{http://schemas.openxmlformats.org/presentationml/2006/main}'
R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
REL = '{http://schemas.openxmlformats.org/package/2006/relationships}Relationship'
BASE = 'https://github.com/HighKcal/capture-masking/'
TARGETS = {
    'Windows용 ZIP 다운로드': 'releases/tag/windows-v0.1.2',
    'Ubuntu용 DEB 다운로드': 'releases/tag/ubuntu-v0.1.2',
    '공개 예제 PNG 열기': 'blob/main/assets/linux/examples/synthetic.png',
}


def as_xml(element):
    return xml.tostring(element, encoding='UTF-8', xml_declaration=True, standalone=True)


def fill_note(data, text):
    assert BASE in text
    note = xml.fromstring(data)
    body, = note.xpath('.//p:sp[p:nvSpPr/p:nvPr/p:ph[@type="body"]]/p:txBody',
                       namespaces={'p': P[1:-1]})
    assert not ''.join(body.itertext()).strip()
    for child in body.findall(A+'p'):
        body.remove(child)
    for line in text.splitlines():
        para = xml.SubElement(body, A+'p')
        run = xml.SubElement(para, A+'r')
        xml.SubElement(run, A+'rPr', lang='ko-KR')
        xml.SubElement(run, A+'t').text = line
    return as_xml(note)


def add_links(slide, rels):
    s, r = xml.fromstring(slide), xml.fromstring(rels)
    assert not s.findall('.//'+A+'hlinkClick')
    for index, (label, target) in enumerate(TARGETS.items(), 1):
        shape, = [sh for sh in s.iter(P+'sp') if
                  ''.join(t.text or '' for t in sh.iter(A+'t')).strip() == label]
        key = f'rIdGarim{index}'
        assert all(rel.get('Id') != key for rel in r)
        xml.SubElement(r, REL, Id=key, Type=R+'/hyperlink',
                       Target=BASE+target, TargetMode='External')
        link = xml.Element(A+'hlinkClick', {'{'+R+'}id': key})
        shape.find(P+'nvSpPr/'+P+'cNvPr').insert(0, link)
    return as_xml(s), as_xml(r)


def restore_descriptions(data, page):
    slide = xml.fromstring(data)
    descriptions = html.fromstring(page.read_text()).xpath('//img/@alt')
    pictures = sorted(slide.iter(P+'pic'), key=lambda pic: int(pic.find('.//'+A+'off').get('x')))
    assert len(pictures) == len(descriptions) > 0
    for pic, text in zip(pictures, descriptions):
        props = pic.find(P+'nvPicPr/'+P+'cNvPr')
        assert 'html2pptx-bg-' in props.get('descr', '') and text
        props.set('descr', text)
    return as_xml(slide)


def supplement(work, notes, dest):
    raw = work / 'answer.pptx'
    report = json.loads((work / 'final-report.json').read_text())
    assert report['complete'] and report['delivery_ready'] and report['slides'] == 6
    assert report['artifact_sha256'] == hashlib.sha256(raw.read_bytes()).hexdigest()
    data = json.loads(notes.read_text())
    assert len(data) == 6
    last = 'ppt/slides/slide6.xml'
    rels = 'ppt/slides/_rels/slide6.xml.rels'
    changed = {}
    with ZipFile(raw) as src:
        for i, text in enumerate(data, 1):
            key = f'ppt/notesSlides/notesSlide{i}.xml'
            changed[key] = fill_note(src.read(key), text)
        changed[last], changed[rels] = add_links(src.read(last), src.read(rels))
        # The export put temporary paths in place of the original alt attributes.
        for i in (2, 3):
            key = f'ppt/slides/slide{i}.xml'
            page = work / 'slides' / f'slide{i:02d}.html'
            changed[key] = restore_descriptions(src.read(key), page)
        props = 'docProps/core.xml'
        meta = xml.fromstring(src.read(props))
        title = meta.find('{http://purl.org/dc/elements/1.1/}title')
        assert title.text == 'DeepPresenter Presentation'
        title.text = '가림캡처'
        changed[props] = as_xml(meta)
        with ZipFile(dest, 'x') as out:
            for item in src.infolist():
                name = item.filename
                out.writestr(item, changed[name] if name in changed else src.read(name))
    with ZipFile(raw) as src, ZipFile(dest) as out:
        assert src.namelist() == out.namelist()
        assert {k for k in src.namelist() if src.read(k) != out.read(k)} == set(changed)
    print('Restored notes, links, image descriptions and title on', dest)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for option in ('work', 'notes', 'dest'):
        parser.add_argument(option, type=Path)
    supplement(**vars(parser.parse_args()))
