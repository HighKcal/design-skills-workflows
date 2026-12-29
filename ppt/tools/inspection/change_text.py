#!/usr/bin/env python3
"""지정한 한 장의 유일한 한 줄 도형 문구 또는 표 셀을 새 PPTX 사본에서 교체합니다.

Python 3.10+ 표준 라이브러리와 같은 폴더의 inspect_deck.py가 필요합니다.
신뢰하는 로컬 무서명 일반 PPTX의 UTF-8 슬라이드만 사용하세요. 숨김 장도 셉니다.
복수 서식, 자동 필드, 여러 줄, 병합 셀, 차트 등은 원천 자료나 일반 편집기에서 수정하세요.
연동 숫자, 노트, 대체 설명, 미리보기 등은 갱신하지 않습니다. 저장 후 다시 렌더링해
줄바꿈과 잘림을 확인하고 관련 문구와 데이터의 일관성을 따로 검토하세요.
"""

import argparse
from copy import copy
from pathlib import Path
import xml.etree.ElementTree as ET
from xml.parsers import expat
from xml.sax.saxutils import escape
from zipfile import BadZipFile, ZipFile

if __package__:
    from .inspect_deck import A, P, _text, check_editable, inspect_deck
else:
    from inspect_deck import A, P, _text, check_editable, inspect_deck


def _field(root, old):
    tree = root.find(f"{P}cSld/{P}spTree")
    shapes = tree.findall(f".//{P}sp/{P}txBody")
    cells = {body: cell for cell in tree.iter(A + "tc") for body in cell.findall(A + "txBody")}
    # Count *all* exact matches before checking editability, including split runs.
    matches = [body for body in [*shapes, *cells] if _text(body) == old]
    if len(matches) != 1:
        raise ValueError(f"이 장에 원문과 정확히 일치하는 도형 또는 셀이 {len(matches)}개입니다")
    body = matches[0]
    cell = cells.get(body)
    if cell is not None and (any(cell.get(key, "1") != "1" for key in ("gridSpan", "rowSpan"))
                             or any(cell.get(key) in ("1", "true") for key in ("hMerge", "vMerge"))):
        raise ValueError("병합 셀은 일반 편집기에서 수정하세요")
    nodes = body.findall(f"{A}p/{A}r/{A}t")
    if (len(nodes) != 1 or nodes[0].text != old or len(nodes[0])
            or len(list(body.iter(A + "t"))) != 1
            or len(body.findall(A + "p")) != 1
            or len(body.findall(f"{A}p/{A}r")) != 1
            or any(node.tag in (A + "fld", A + "br") for node in body.iter())):
        raise ValueError("줄바꿈과 필드가 없는 한 문단, 한 서식의 단일 텍스트만 지원합니다")
    return nodes[0]


def _replace(data, old, new):
    """Splice a single text span. Reserializing can rename prefixes used by Office extensions."""
    if b"\0" in data or b"<!DOCTYPE" in data:
        raise ValueError("일반 UTF-8 슬라이드 XML만 지원합니다")
    root = ET.fromstring(data)
    field = _field(root, old)
    texts = iter(root.iter(A + "t"))
    parser = expat.ParserCreate(namespace_separator="}")
    span = []

    def declaration(version, encoding, standalone):
        if encoding and encoding.lower() != "utf-8":
            raise ValueError("슬라이드 XML은 UTF-8이어야 합니다")

    def start(tag, attrs):
        if tag == A[1:] + "t" and next(texts) is field:
            span.append(parser.CurrentByteIndex)

    def end(tag):
        if tag == A[1:] + "t" and len(span) == 1:
            span.append(parser.CurrentByteIndex)

    parser.XmlDeclHandler = declaration
    parser.StartElementHandler = start
    parser.EndElementHandler = end
    parser.Parse(data, True)
    left, right = span
    left = data.index(b">", left, right) + 1
    if b"<" in data[left:right]:
        raise ValueError("문구 안에 별도 XML 마크업이 있습니다")
    changed = data[:left] + escape(new).encode("utf-8") + data[right:]
    field.text = new
    if ET.tostring(ET.fromstring(changed)) != ET.tostring(root):
        raise ValueError("대상 문구 외의 슬라이드 변경이 감지되었습니다")
    return changed


def change_text(src, dest, *, slide, old, new):
    """Write a verified copy without overwriting any file. Return its changed part name."""
    src, dest = Path(src), Path(dest)
    if src.suffix.lower() != ".pptx" or dest.suffix.lower() != ".pptx" or not src.is_file():
        raise ValueError("입력과 출력은 로컬 .pptx 경로여야 합니다")
    if dest.exists() or dest.is_symlink():
        raise FileExistsError(f"새 파일 이름을 지정하세요 ({dest})")
    if old == new or any(not s.strip() or any(ord(c) < 32 or c in "\x85\u2028\u2029\ufffe\uffff" for c in s)
                         for s in (old, new)):
        raise ValueError("서로 다른 한 줄짜리 원문과 새 문구를 지정하세요")
    with src.open("rb") as stream, ZipFile(stream) as before:
        check_editable(before)
        slides = inspect_deck(stream)["slides"]
        parts = [item["part"] for item in slides]
        if not 1 <= slide <= len(parts) or len(parts) != len(set(parts)):
            raise ValueError("슬라이드 번호가 범위를 벗어났거나 중복된 장이 있습니다")
        part = parts[slide - 1]
        changed = _replace(before.read(part), old, new)
        out = dest.open("x+b")
        try:
            with out:
                with ZipFile(out, "w") as after:
                    after.comment = before.comment
                    for item in before.infolist():
                        data = changed if item.filename == part else before.read(item)
                        after.writestr(copy(item), data)
                with ZipFile(out) as check:
                    if check.namelist() != before.namelist() or any(
                        check.read(name) != (changed if name == part else before.read(name))
                        for name in before.namelist()
                    ):
                        raise ValueError("저장한 ZIP 부품 대조 실패")
        except BaseException:
            dest.unlink(missing_ok=True)
            raise
    return part


def main():
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("src", help="원본 PPTX")
    parser.add_argument("dest", help="새 사본 PPTX")
    parser.add_argument("--slide", type=int, required=True, help="숨김 장을 포함한 1부터의 순번")
    parser.add_argument("--old", required=True, help="현재 문구 전체")
    parser.add_argument("--new", required=True, help="교체할 문구 전체")
    args = parser.parse_args()
    try:
        part = change_text(**vars(args))
    except (OSError, ValueError, LookupError, RuntimeError, ET.ParseError, expat.ExpatError, BadZipFile) as exc:
        parser.error(str(exc))
    print(f"{args.dest} 저장 완료. {args.slide}장({part}) 한 문구와 나머지 부품 대조 완료.")
    print("다시 렌더링해 글자가 잘리거나 다른 정보와 어긋나지 않는지 확인하세요.")


if __name__ == "__main__":
    main()
