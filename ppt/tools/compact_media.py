"""Reuse identical JPEG/PNG parts in an ordinary locally authored PPTX.

Retains distinct drawing IDs, relationship IDs, media bytes, source rectangles
and alternative texts. Does not compress pictures or rasterize slide objects.
Use a new local copy and verify its layout and per-picture editability.
"""
import argparse
from collections import defaultdict
from hashlib import sha256
from pathlib import Path
import posixpath
import re
import sys
from urllib.parse import unquote
from xml.etree import ElementTree as ET
from zipfile import BadZipFile, ZipFile

if __name__ == "__main__":
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools.render import local

FORMATS = {"jpeg": "image/jpeg", "jpg": "image/jpeg", "png": "image/png"}
RELS = "http://schemas.openxmlformats.org/package/2006/relationships"
IMAGE = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/image"


def links(archive):
    """Collect internal OPC targets only. The path of a .rels includes an extra folder."""
    for part in archive.namelist():
        if part.endswith(".rels"):
            base = posixpath.dirname(posixpath.dirname(part))
            tree = ET.fromstring(archive.read(part))
            if tree.tag != "{" + RELS + "}Relationships":
                raise ValueError(f"Unsupported relationships {part}")
            for rel in tree:
                if rel.get("TargetMode") == "External":
                    continue
                uri = unquote(rel.attrib["Target"].split("#")[0])
                target = posixpath.normpath(posixpath.join("/", base, uri)).lstrip("/")
                yield part, rel, target


def duplicates(archive):
    names = archive.namelist()
    if any(n.lower().startswith("_xmlsignatures/") for n in names):
        raise ValueError("Signed package. Keep the original signing workflow.")
    if len(names) != len(set(names)):
        raise ValueError("Duplicate part names")
    types = ET.fromstring(archive.read("[Content_Types].xml"))
    defaults = {child.get("Extension"): child.get("ContentType") for child in types.findall("{*}Default")}
    excluded = {entry.attrib["PartName"].lstrip("/") for entry in types.findall("{*}Override")}
    references = defaultdict(list)
    for part, rel, target in links(archive):
        if rel.get("Type") == IMAGE and "#" not in rel.attrib["Target"]:
            references[target].append((part, rel.attrib["Id"]))
        else:
            excluded.add(target)
    replacements, by_hash = {}, {}
    for name in sorted(references):
        m = re.fullmatch(r"ppt/media/([A-Za-z0-9_-]+\.(png|jpg|jpeg))", name)
        if not m or name in excluded or defaults.get(m[2]) != FORMATS[m[2]]:
            continue
        if "ppt/media/_rels/" + m[1] + ".rels" in names:
            continue
        content = archive.read(name)
        key = (m[2], sha256(content).digest())
        other = by_hash.setdefault(key, name)
        if other != name and archive.read(other) == content:
            replacements[name] = other
    edits = defaultdict(dict)
    for name, target in replacements.items():
        for rel, ident in references[name]:
            edits[rel][ident] = "/" + target
    return replacements, edits


def inventory(archive):
    """Resolve every reference to a media object by bytes, not by its filename."""
    result = {}
    for part, rel, target in links(archive):
        item = (part, rel.attrib["Id"])
        if item in result:
            raise ValueError("Duplicate relationship id")
        result[item] = (rel.attrib["Type"], sha256(archive.read(target)).digest()
                        if target.startswith("ppt/media/") else target)
    return result


def compact(source, dest):
    source, dest = local(source), local(dest)
    if not dest.is_relative_to(local(".work")) or dest.suffix != ".pptx":
        raise ValueError("Write a new .work/ PPTX for validation")
    with ZipFile(source) as src:
        removed, edits = duplicates(src)
        if not removed:
            raise ValueError("No supported repeated images")
        dest.parent.mkdir(parents=True, exist_ok=True)
        with ZipFile(dest, "x") as dst:
            for entry in src.infolist():
                name = entry.filename
                if name in removed:
                    continue
                data = src.read(entry)
                if name in edits:
                    root = ET.fromstring(data)
                    for rel in root:
                        if rel.get("Id") in edits[name]:
                            rel.set("Target", edits[name][rel.get("Id")])
                    data = ET.tostring(root, encoding="utf-8", xml_declaration=True,
                                       default_namespace=None)
                dst.writestr(name, data, compress_type=entry.compress_type)
        with ZipFile(dest) as dst:
            if inventory(src) != inventory(dst):
                raise ValueError("A relationship no longer resolves to the same content")
            if set(src.namelist()) - set(removed) != set(dst.namelist()) or any(
                src.read(n) != dst.read(n) for n in dst.namelist() if n not in edits
            ):
                raise ValueError("Unexpected part change")
    return len(removed)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("dest", type=Path)
    try:
        args = parser.parse_args()
        n = compact(args.source, args.dest)
        print("Reused", n, "image parts.", args.source.stat().st_size, "->", args.dest.stat().st_size)
    except (BadZipFile, KeyError, ValueError, ET.ParseError, OSError) as exc:
        sys.exit(f"Compaction incomplete: {exc}")
