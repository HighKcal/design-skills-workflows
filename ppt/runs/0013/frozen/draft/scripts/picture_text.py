#!/usr/bin/env python3
"""List picture descriptions in a PPTX, or apply reviewed changes to a new file."""
import argparse
from copy import copy
from hashlib import sha256
import io
import json
from pathlib import Path
import sys
import xml.etree.ElementTree as ET
from xml.dom import minidom
from zipfile import BadZipFile, ZipFile

if __package__:
    from .inspect_deck import check_editable, inspect_deck, NS
else:
    from inspect_deck import check_editable, inspect_deck, NS


def inventory(data):
    """Key each description to the exact original file, slide order and drawing ID."""
    slides = inspect_deck(io.BytesIO(data))["slides"]
    if len({slide["part"] for slide in slides}) != len(slides):
        raise ValueError("A slide occurs multiple times in the presentation")
    entries = []
    with ZipFile(io.BytesIO(data)) as archive:
        for slide in slides:
            root = ET.fromstring(archive.read(slide["part"]))
            ids = set()
            for props in root.findall(".//p:pic/p:nvPicPr/p:cNvPr", NS):
                ident = props.get("id")
                if not ident or ident in ids:
                    raise ValueError("Missing or duplicate picture ID")
                ids.add(ident)
                decorative = any(x.get("val") in ("1", "true")
                                 for x in props.findall(".//{*}decorative"))
                entries.append(dict(slide=slide["number"], part=slide["part"], id=ident,
                                    name=props.get("name", ""), decorative=decorative,
                                    description=props.get("descr", "")))
    return {"sha256": sha256(data).hexdigest(), "pictures": entries}


def descriptions(data, requested):
    """Only touch p:pic description attributes. A name is not a text alternative."""
    current = inventory(data)
    proposal = requested["pictures"]
    if set(current) != set(requested) or current["sha256"] != requested["sha256"]:
        raise ValueError("The PPTX has changed. Review a new inventory.")
    changes = {}
    for old, new in zip(current["pictures"], proposal, strict=True):
        desc = new["description"]
        if {**old, "description": desc} != new:
            raise ValueError("Change only the description fields, keeping the same order")
        if desc == old["description"]:
            continue
        if old["decorative"] or not isinstance(desc, str) or not desc.strip() or not desc.isprintable():
            raise ValueError("Provide a single nonempty line for an informative picture")
        changes.setdefault(old["part"], {})[old["id"]] = desc
    if not changes:
        raise ValueError("No changed descriptions")
    output = io.BytesIO()
    with ZipFile(io.BytesIO(data)) as src, ZipFile(output, "w") as dst:
        check_editable(src)
        dst.comment = src.comment
        for item in src.infolist():
            raw = src.read(item)
            if item.filename in changes:
                raw = edit_slide(raw, changes[item.filename])
            dst.writestr(copy(item), raw)
    result = output.getvalue()
    if inventory(result)["pictures"] != proposal:
        raise ValueError("The new descriptions differ on reopen")
    return result


def edit_slide(raw, changes):
    """Ensure serialization preserved every other attribute and text value."""
    with minidom.parseString(raw) as doc:
        for pic in doc.getElementsByTagNameNS(NS["p"], "pic"):
            props = pic.getElementsByTagNameNS(NS["p"], "cNvPr")[0]
            ident = props.getAttribute("id")
            if ident in changes:
                props.setAttribute("descr", changes[ident])
        updated = doc.toxml(encoding="utf-8")
    source = ET.fromstring(raw)
    reopened = ET.fromstring(updated)
    for props in source.findall(".//p:pic/p:nvPicPr/p:cNvPr", NS):
        if props.get("id") in changes:
            props.set("descr", changes[props.get("id")])
    if ET.tostring(source) != ET.tostring(reopened):
        raise ValueError("Unexpected changes to another slide field")
    return updated


def main():
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("deck", type=Path)
    parser.add_argument("--descriptions", type=Path, help="Reviewed JSON from listing mode")
    parser.add_argument("--save-as", type=Path, help="New PPTX path")
    args = parser.parse_args()
    if bool(args.descriptions) != bool(args.save_as):
        parser.error("Supply both --descriptions and --save-as or neither")
    data = args.deck.read_bytes()
    if not args.save_as:
        print(json.dumps(inventory(data), ensure_ascii=False, indent=2))
        return
    if args.save_as.suffix.lower() != ".pptx" or args.deck.suffix.lower() != ".pptx":
        parser.error("Only .pptx files are supported")
    result = descriptions(data, json.loads(args.descriptions.read_text(encoding="utf-8")))
    with args.save_as.open("xb") as out:
        out.write(result)
    print(f"Saved {args.save_as}. Reopen and render before delivery.")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, TypeError, KeyError, IndexError, ET.ParseError, BadZipFile, OSError) as exc:
        sys.exit(f"Picture check failed: {exc}")
