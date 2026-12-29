#!/usr/bin/env python3
"""Inventory a saved PPTX in presentation order. Python 3.10+, standard library only."""

import argparse
import json
import posixpath
import xml.etree.ElementTree as ET
from urllib.parse import unquote
from zipfile import BadZipFile, ZipFile

NS = {
    "p": "http://schemas.openxmlformats.org/presentationml/2006/main",
    "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
    "c": "http://schemas.openxmlformats.org/drawingml/2006/chart",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
}
P, A, C, R = ("{" + NS[key] + "}" for key in ("p", "a", "c", "r"))
RELS = "{http://schemas.openxmlformats.org/package/2006/relationships}Relationships"
SCOPE = (
    "OOXML Transitional의 기본 발표 순서에 숨김 장도 포함합니다. text는 도형의 저장 문자열입니다. "
    "표·일반 차트·그림 설명·노트 본문은 별도입니다. 그림 속 글자, 마스터, 확장 개체는 누락될 수 있습니다. "
    "timing은 타이밍 요소 유무입니다. 실제 표시·재생, 차트 원본과의 일치, 편집 가능성은 따로 확인하세요."
)


def _xml(deck, part, expected):
    try:
        root = ET.fromstring(deck.read(part))
    except (LookupError, ET.ParseError) as exc:
        raise ValueError(f"{part} XML 읽기 실패 ({exc})") from exc
    if root.tag != expected:
        raise ValueError(f"{part} 지원하지 않거나 잘못된 XML 루트 {root.tag}")
    return root


def _has_part(deck, part):
    try:
        deck.getinfo(part)
    except KeyError:
        return False
    return True


class _Links:
    """Resolve only the relationships used by this inventory, never fetching external data."""

    def __init__(self, deck, part):
        self.deck = deck
        self.part = part
        folder, name = posixpath.split(part)
        rels = posixpath.join(folder, "_rels", name + ".rels")
        self.links = {}
        if _has_part(deck, rels):
            root = _xml(deck, rels, RELS)
            for rel in root:
                rid = rel.get("Id")
                if not rid or rid in self.links:
                    raise ValueError(f"{rels} 관계 ID 없거나 중복 ({rid})")
                self.links[rid] = rel

    def ids(self, kind):
        return [rid for rid, link in self.links.items() if link.get("Type", "").endswith("/" + kind)]

    def target(self, rid, kind, allow_external=False):
        source = f"{self.part or '/'} → {kind} ({rid})"
        link = self.links.get(rid)
        if link is None or not link.get("Type", "").endswith("/" + kind):
            raise ValueError(f"{source} 관계 누락 또는 유형 불일치")
        target = link.get("Target")
        if not target:
            raise ValueError(f"{source} 대상 경로 없음")
        if link.get("TargetMode") == "External":
            if allow_external:
                return None
            raise ValueError(f"{source} 외부 관계 미지원")
        path = posixpath.normpath(posixpath.join(posixpath.dirname(self.part), target)).lstrip("/")
        if not _has_part(self.deck, path):
            path = unquote(path)
        if not _has_part(self.deck, path):
            raise ValueError(f"{source} 대상 파일 누락 ({path})")
        return path


def _text(body):
    if body is None:
        return ""
    lines = []
    for paragraph in body.findall("a:p", NS):
        lines.append("".join(
            "\n" if node.tag == A + "br" else node.text or ""
            for node in paragraph.iter() if node.tag in (A + "t", A + "br")
        ))
    return "\n".join(lines)


def _chart(deck, part):
    root = _xml(deck, part, C + "chartSpace")
    series = []
    for item in root.findall("c:chart/c:plotArea/*/c:ser", NS):
        data = {}
        for key in ("tx", "cat", "val", "xVal", "yVal", "bubbleSize"):
            field = item.find("c:" + key, NS)
            if field is not None:
                # Keep point indices. A cache can omit points, even in the middle.
                points = [[pt.get("idx"), pt.findtext("c:v", namespaces=NS)]
                          for pt in field.findall(".//c:pt", NS)]
                data[key] = points or field.findtext("c:v", namespaces=NS)
        series.append(data)
    ref = root.find("c:externalData", NS)
    embedded = None
    if ref is not None:
        embedded = _Links(deck, part).target(ref.get(R + "id"), "package", allow_external=True)
    return {"part": part, "series": series, "embedded": embedded,
            "external": ref is not None and embedded is None}


def _slide(deck, part, number):
    root = _xml(deck, part, P + "sld")
    links = _Links(deck, part)
    tree = root.find("p:cSld/p:spTree", NS)
    if tree is None:
        raise ValueError(f"{part} 슬라이드 개체 트리 누락")
    text = [_text(body) for body in tree.findall(".//p:sp/p:txBody", NS)]
    tables = [
        [[_text(cell.find("a:txBody", NS)) for cell in row.findall("a:tc", NS)]
         for row in table.findall("a:tr", NS)]
        for table in tree.findall(".//a:tbl", NS)
    ]
    charts = [_chart(deck, links.target(chart.get(R + "id"), "chart"))
              for chart in tree.findall(".//c:chart", NS)]
    pictures = []
    for pic in tree.findall(".//p:pic", NS):
        props = pic.find("p:nvPicPr/p:cNvPr", NS)
        pictures.append({key: props.get(key, "") if props is not None else ""
                         for key in ("title", "descr")})
        for blip in pic.findall("p:blipFill/a:blip", NS):
            for key in ("embed", "link"):
                if R + key in blip.attrib:
                    links.target(blip.get(R + key), "image", allow_external=key == "link")
    notes = []
    for rid in links.ids("notesSlide"):
        note = _xml(deck, links.target(rid, "notesSlide"), P + "notes")
        for shape in note.findall("p:cSld/p:spTree//p:sp", NS):
            if shape.find("p:nvSpPr/p:nvPr/p:ph[@type='body']", NS) is not None:
                notes.append(_text(shape.find("p:txBody", NS)))
    return {
        "number": number, "part": part,
        "hidden": root.get("show", "1").lower() in {"0", "false", "off"},
        "timing": root.find("p:timing", NS) is not None,
        "text": [s for s in text if s.strip()], "tables": tables, "charts": charts,
        "pictures": pictures, "notes": [s for s in notes if s.strip()],
    }


def inspect_deck(path):
    """Return a JSON-ready report, raising ValueError on broken inspected links.

    A chart series maps OOXML roles (tx, cat, val, xVal, yVal, bubbleSize) to
    [index, value] pairs, a direct text label, or None for an uncached reference.
    embedded names a linked package part. Its contents are never interpreted.
    """
    try:
        with ZipFile(path) as deck:
            package = _Links(deck, "")
            ids = package.ids("officeDocument")
            if len(ids) != 1:
                raise ValueError("패키지의 officeDocument 관계 누락 또는 중복")
            part = package.target(ids[0], "officeDocument")
            root = _xml(deck, part, P + "presentation")
            links = _Links(deck, part)
            order = root.findall("p:sldIdLst/p:sldId", NS)
            slides = [_slide(deck, links.target(item.get(R + "id"), "slide"), number)
                      for number, item in enumerate(order, 1)]
            return {"scope": SCOPE, "slides": slides}
    except BadZipFile as exc:
        raise ValueError(f"PPTX ZIP 읽기 실패 ({exc})") from exc


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("path", help="저장한 .pptx 경로")
    parser.add_argument("--json", action="store_true", help="기계 판독용 JSON 출력")
    args = parser.parse_args()
    try:
        report = inspect_deck(args.path)
    except (OSError, ValueError, RuntimeError) as exc:
        parser.error(str(exc))
    if args.json:
        print(json.dumps(report, ensure_ascii=False, indent=2))
        return
    print(report["scope"])
    print(f"총 {len(report['slides'])}장")
    for slide in report["slides"]:
        print(f"\n[{slide['number']}] {slide['part']}  hidden={slide['hidden']}  timing={slide['timing']}")
        for key in ("text", "tables", "charts", "pictures", "notes"):
            print(f"  {key}  {json.dumps(slide[key], ensure_ascii=False)}")


if __name__ == "__main__":
    main()
