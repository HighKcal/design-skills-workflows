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
    "OOXML Transitional의 기본 발표 순서에 숨김 장도 포함합니다. hidden은 슬라이드, "
    "hiddenBy는 숨김을 지정한 그룹·개체 ID입니다. text는 도형의 저장 문자열입니다. "
    "objects는 인식한 그림·그룹과 그 안의 개체, 자리표시자, 숨김 관련 항목입니다. "
    "제목은 명시된 title·ctrTitle만 구별합니다. 연결선의 start와 end는 저장된 앵커이며 "
    "mark는 각 끝에 직접 지정한 장식입니다. 테마와 화면의 방향은 따로 확인하세요. "
    "목록 번호와 병합 좌표는 1부터, 차트 점은 원래 idx를 씁니다. "
    "그림 속 글자, 마스터·레이아웃, 확장 개체는 누락되거나 중복될 수 있습니다. "
    "timing은 타이밍 요소 유무입니다. 차트는 저장된 값과 수식만 읽습니다. "
    "실제 표시·재생, 차트 원본과의 일치, 편집 가능성은 따로 확인하세요."
)


def check_editable(deck):
    """Only allow a plain, unsigned PPTX as the input to either copy editor."""
    names = deck.namelist()
    if len(names) != len(set(names)):
        raise ValueError("ZIP에 중복된 부품 경로가 있습니다")
    types = ET.fromstring(deck.read("[Content_Types].xml"))
    kinds = [part.get("ContentType", "").lower() for part in types]
    rels = ET.fromstring(deck.read("_rels/.rels"))
    if (any(name.lower().startswith("_xmlsignatures/") for name in names)
            or any("digital-signature" in rel.get("Type", "").lower() for rel in rels)
            or any("digital-signature" in kind or "macroenabled" in kind for kind in kinds)
            or "application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml" not in kinds):
        raise ValueError("서명이 없는 일반 PPTX만 지원합니다")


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


def _points(container):
    # Preserve indices, including gaps. Two levels may both have a point 0.
    return [[pt.get("idx"), pt.findtext("c:v", namespaces=NS)]
            for pt in container.findall(".//c:pt", NS)]


def _chart(deck, part, warnings):
    root = _xml(deck, part, C + "chartSpace")
    series, formulas = [], []
    for item in root.findall("c:chart/c:plotArea/*/c:ser", NS):
        data, refs = {}, {}
        for key in ("tx", "cat", "val", "xVal", "yVal", "bubbleSize"):
            field = item.find("c:" + key, NS)
            if field is None:
                continue
            formula = field.findtext("*/c:f", namespaces=NS)
            if formula is not None:
                refs[key] = formula
            multi = field.find("c:multiLvlStrRef", NS)
            if multi is None:
                data[key] = _points(field) or field.findtext("c:v", namespaces=NS)
                missing = data[key] is None
            else:
                cache = multi.find("c:multiLvlStrCache", NS)
                levels = [_points(level) for level in multi.findall("c:multiLvlStrCache/c:lvl", NS)]
                data[key] = {"levels": levels} if cache is not None else None
                missing = not levels or not all(levels)
                warnings.add("다단계 차트는 단계별로 점 번호를 대조하세요.")
            if missing:
                warnings.add("차트에 저장값이 없는 항목이 있습니다. 원본에서 확인하세요.")
        series.append(data)
        formulas.append(refs)
    ref = root.find("c:externalData", NS)
    embedded = None
    if ref is not None:
        embedded = _Links(deck, part).target(ref.get(R + "id"), "package", allow_external=True)
        if embedded is None:
            warnings.add("외부 차트 원본의 내용과 연결 상태는 확인하지 않았습니다.")
    chart = {"part": part, "series": series, "embedded": embedded,
             "external": ref is not None and embedded is None}
    if any(formulas):
        chart["formulas"] = formulas
    return chart


def _objects(tree):
    """Pair each inventoried item with its own properties and enclosing group IDs."""
    parents = {child: node for node in tree.iter() for child in node}
    kinds = {P + "grpSp": "group", P + "sp": "shape", P + "pic": "picture",
             P + "cxnSp": "connector", A + "tbl": "table", C + "chart": "chart"}
    for node in tree.iter():
        kind = kinds.get(node.tag)
        if kind is None:
            continue
        owner = node
        if kind in ("table", "chart"):
            while owner is not tree and owner.tag != P + "graphicFrame":
                owner = parents[owner]
            if owner is tree:
                owner = node
        groups = []
        cursor = parents.get(owner)
        while cursor is not None:
            if cursor.tag == P + "grpSp":
                groups.append(cursor)
            cursor = parents.get(cursor)
        groups.reverse()
        props = [obj.find("*/p:cNvPr", NS) for obj in [*groups, owner]]
        ids = [prop.get("id") if prop is not None else None for prop in props]
        hidden = [ident for ident, prop in zip(ids, props)
                  if prop is not None and prop.get("hidden") in ("1", "true")]
        ph = owner.find("*/p:nvPr/p:ph", NS)
        info = {"kind": kind, "id": ids[-1]}
        if props[-1] is not None:
            info["name"] = props[-1].get("name", "")
        if groups:
            info["groups"] = ids[:-1]
        if hidden:
            info["hiddenBy"] = hidden
        if ph is not None:
            info["placeholder"] = ph.get("type", "obj")
        yield node, info


def _table(table, number, merges):
    grid = []
    for r, row in enumerate(table.findall("a:tr", NS), 1):
        values = []
        for c, cell in enumerate(row.findall("a:tc", NS), 1):
            values.append(_text(cell.find("a:txBody", NS)))
            attrs = {key: cell.get(key) for key in ("gridSpan", "rowSpan")
                     if cell.get(key, "1") != "1"}
            attrs.update({key: True for key in ("hMerge", "vMerge")
                          if cell.get(key) in ("1", "true")})
            if attrs:
                merges.append({"table": number, "row": r, "column": c, **attrs})
        grid.append(values)
    return grid


def _connections(items, text, warnings):
    """Expose both anchors and explicit decorations. Start is not necessarily the arrow's origin."""
    by_id, lines = {}, []
    for node, info in items:
        if info["id"]:
            by_id.setdefault(info["id"], []).append(info)
        if node.tag == P + "cxnSp":
            lines.append((node, info))

    result = []
    for node, info in lines:
        record = {k: info[k] for k in ("id", "name", "hiddenBy", "groups") if k in info}
        for end, anchor, decoration in (("start", "stCxn", "headEnd"), ("end", "endCxn", "tailEnd")):
            points = node.findall(f"p:nvCxnSpPr/p:cNvCxnSpPr/a:{anchor}", NS)
            marks = node.findall(f"p:spPr/a:ln/a:{decoration}", NS)
            point = points[0] if len(points) == 1 else None
            item = {"id": point.get("id") if point is not None else None,
                    "site": point.get("idx") if point is not None else None,
                    "mark": marks[0].get("type") if len(marks) == 1 else None}
            record[end] = item
            if len(marks) > 1:
                warnings.add("연결선 한쪽 끝에 장식 지정이 중복됐습니다.")
            targets = by_id.get(item["id"], [])
            if len(targets) != 1 or item["site"] is None:
                warnings.add("연결점이 없거나 모호합니다. 고정되지 않은 선과 끊어진 연결을 구별하세요.")
                continue
            target = targets[0]
            item["kind"] = target["kind"]
            if "text" in target:
                item["label"] = text[target["text"] - 1]
            if "hiddenBy" in target:
                item["hiddenBy"] = target["hiddenBy"]
        result.append(record)
    return result


def _slide(deck, part, number):
    root = _xml(deck, part, P + "sld")
    links = _Links(deck, part)
    tree = root.find("p:cSld/p:spTree", NS)
    if tree is None:
        raise ValueError(f"{part} 슬라이드 개체 트리 누락")
    text, tables, charts, pictures, objects, merges = [], [], [], [], [], []
    warnings = set()
    items = list(_objects(tree))
    for node, info in items:
        if node.tag == P + "sp":
            value = _text(node.find("p:txBody", NS))
            if value.strip():
                text.append(value)
                info["text"] = len(text)
        elif node.tag == A + "tbl":
            info["tables"] = len(tables) + 1
            tables.append(_table(node, info["tables"], merges))
        elif node.tag == C + "chart":
            info["charts"] = len(charts) + 1
            charts.append(_chart(deck, links.target(node.get(R + "id"), "chart"), warnings))
        elif node.tag == P + "pic":
            info["pictures"] = len(pictures) + 1
            props = node.find("p:nvPicPr/p:cNvPr", NS)
            pictures.append({key: props.get(key, "") if props is not None else ""
                             for key in ("title", "descr")})
            if props is not None and any(flag.get("val") in ("1", "true")
                                         for flag in props.findall(".//{*}decorative")):
                info["decorative"] = True
            elif not pictures[-1]["descr"].strip():
                warnings.add("그림 설명(descr)이 빈 곳이 있습니다. 개체 이름과 구별하고 용도를 확인하세요.")
            for blip in node.findall("p:blipFill/a:blip", NS):
                for key in ("embed", "link"):
                    if R + key in blip.attrib:
                        links.target(blip.get(R + key), "image", allow_external=key == "link")
        if "hiddenBy" in info:
            warnings.add("숨김 표시가 있는 개체도 집계합니다. 선택 창과 발표 화면에서 확인하세요.")
        if info["kind"] in ("group", "picture") or {"groups", "placeholder", "hiddenBy"}.intersection(info):
            objects.append(info)
    connections = _connections(items, text, warnings)
    if merges:
        warnings.add("병합된 표에서 빈 문자열은 병합에 포함된 칸일 수 있습니다.")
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
        "text": text, "tables": tables, "charts": charts,
        "objects": objects, "merges": merges, "connections": connections, "warnings": sorted(warnings),
        "pictures": pictures, "notes": [s for s in notes if s.strip()],
    }


def inspect_deck(path):
    """Return a JSON-ready report, raising ValueError on broken inspected links.

    A chart series maps OOXML roles (tx, cat, val, xVal, yVal, bubbleSize) to
    [index, value] pairs, a direct label, None for an uncached reference, or
    {"levels": [...]} for a multilevel cache. Optional formulas parallel series.
    embedded names a linked package part. Its contents are never interpreted.
    objects links groups, placeholders and hidden objects to 1-based list entries.
    merges uses 1-based table, row and column positions in the stored cell grid.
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
        for warning in slide["warnings"]:
            print(f"  확인  {warning}")
        for key in ("text", "tables", "charts", "pictures", "notes", "merges", "connections"):
            if slide[key]:
                print(f"  {key}  {json.dumps(slide[key], ensure_ascii=False)}")
        for obj in slide["objects"]:
            print(f"  object  {json.dumps(obj, ensure_ascii=False)}")


if __name__ == "__main__":
    main()
