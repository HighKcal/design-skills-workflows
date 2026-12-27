"""Render a saved PPTX with Impress and Poppler. Keep stable source slide numbers."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import posixpath
import re
import shutil
import subprocess
import sys
import tempfile
from urllib.parse import unquote
from xml.etree import ElementTree as ET
from zipfile import BadZipFile, ZipFile

P = "{http://schemas.openxmlformats.org/presentationml/2006/main}"
R = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"


def order(deck):
    """Use the presentation's relationships, not ZIP order or slide filenames."""
    rows = []
    with ZipFile(deck) as archive:
        rel = ET.fromstring(archive.read("ppt/_rels/presentation.xml.rels"))
        slides = {item.attrib["Id"]: item.attrib["Target"] for item in rel
                  if item.get("Type", "").endswith("/slide") and item.get("TargetMode") != "External"}
        root = ET.fromstring(archive.read("ppt/presentation.xml"))
        for n, entry in enumerate(root.findall(f"{P}sldIdLst/{P}sldId"), 1):
            target = slides[entry.attrib[R + "id"]]
            name = posixpath.normpath(posixpath.join("/ppt", unquote(target))).lstrip("/")
            slide = ET.fromstring(archive.read(name))
            if slide.tag != P + "sld":
                raise ValueError(f"Slide {n} points to {slide.tag}")
            rows.append(dict(slide=n, part=name, hidden=slide.get("show") in ("0", "false", "off"),
                             timing=slide.find(P + "timing") is not None))
    if not rows or len({item["part"] for item in rows}) != len(rows):
        raise ValueError("Empty or duplicate slide list")
    return rows


def local(path):
    """Restrict work to ordinary paths within the current physical lab folder."""
    base = Path.cwd()
    if not (base / "PPT_Design_Workflow.txt").is_file():
        raise ValueError("Run from ppt/")
    path = base / path
    if path.resolve() != path or not path.is_relative_to(base) or path == base:
        raise ValueError(f"Expected a local path without links or traversal: {path}")
    return path


def execute(*args, env):
    result = subprocess.run(args, env=env, capture_output=True, text=True, timeout=120)
    if result.returncode:
        raise ValueError(f"{args[0]} failed: {result.stderr or result.stdout}")
    return (result.stdout or result.stderr).strip()


def render(deck, dest, *, include_hidden=False, width=1280):
    deck, dest = local(deck), local(dest)
    if dest.exists():
        raise FileExistsError(f"Use a fresh render directory: {dest}")
    if not 240 <= width <= 7680:
        raise ValueError("Choose a render width from 240 to 7680 pixels")
    slides = order(deck)
    selected = [s for s in slides if include_hidden or not s["hidden"]]
    if not selected:
        raise ValueError("No slides to render")
    dest.parent.mkdir(parents=True, exist_ok=True)
    digest = hashlib.file_digest if hasattr(hashlib, "file_digest") else None
    with deck.open("rb") as fp:
        sha = (digest(fp, "sha256") if digest else hashlib.sha256(fp.read())).hexdigest()
    with tempfile.TemporaryDirectory(dir=dest.parent) as tmp:
        work = Path(tmp)
        out = work / "result"
        images = out / "views"
        images.mkdir(parents=True)
        env = dict(os.environ, TMPDIR=tmp, XDG_CONFIG_HOME=str(work / "config"),
                   XDG_CACHE_HOME=str(work / "cache"), XDG_DATA_HOME=str(work / "data"),
                   LC_ALL="C.UTF-8")
        profile = "-env:UserInstallation=" + (work / "profile").as_uri()
        fmt = "pdf:impress_pdf_Export"
        if include_hidden:
            fmt += ':{"ExportHiddenSlides":{"type":"boolean","value":"true"}}'
        office = shutil.which("soffice") or shutil.which("libreoffice")
        if not office:
            raise ValueError("A local installation of LibreOffice Impress is required")
        log = execute(office, profile, "--headless", "--convert-to", fmt,
                      "--outdir", out, deck, env=env)
        pdf = out / (deck.stem + ".pdf")
        if not pdf.is_file():
            raise ValueError(f"Impress did not produce a PDF. {log}")
        pages = re.search(r"^Pages:\s+(\d+)", execute("pdfinfo", pdf, env=env), re.M)
        if not pages or int(pages[1]) != len(selected):
            raise ValueError(f"PDF page count differs from the {len(selected)} expected slides")
        execute("pdftoppm", "-scale-to-x", str(width), "-scale-to-y", "-1", "-png",
                pdf, work / "page", env=env)
        files = sorted(work.glob("page-*.png"), key=lambda p: int(p.stem.split("-")[-1]))
        if len(files) != len(selected):
            raise ValueError(f"Poppler produced {len(files)} of {len(selected)} pages")
        for i, (src, slide) in enumerate(zip(files, selected), 1):
            target = images / f"{slide['slide']:04d}.png"
            src.replace(target)
            slide.update(page=i, image=target.name,
                         sha256=hashlib.sha256(target.read_bytes()).hexdigest())
        execute("pdftotext", "-layout", pdf, out / "pages.txt", env=env)
        fonts = execute("pdffonts", pdf, env=env).splitlines()[2:]
        report = dict(sha256=sha, width=width, include_hidden=include_hidden, slides=slides,
                      renderer=execute(office, profile, "--version", env=env),
                      rasterizer=execute("pdftoppm", "-v", env=env).splitlines()[0],
                      fonts=sorted({row.split()[0].split("+")[-1] for row in fonts if row.strip()}),
                      untested=["PowerPoint", "timing and transitions", "live delivery"])
        (out / "render.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n",
                                         encoding="utf-8")
        out.rename(dest)
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("deck", type=Path)
    parser.add_argument("dest", type=Path)
    parser.add_argument("--include-hidden", action="store_true")
    parser.add_argument("--width", type=int, default=1280)
    args = parser.parse_args()
    result = render(**vars(args))
    slides = result["slides"]
    print(f"{sum('image' in row for row in slides)}/{len(slides)} slides rendered",
          "hidden", [s["slide"] for s in slides if s["hidden"]],
          "timing", [s["slide"] for s in slides if s["timing"]])
    print(result["renderer"], result["fonts"])


if __name__ == "__main__":
    try:
        main()
    except (KeyError, OSError, ValueError, ET.ParseError, BadZipFile, subprocess.TimeoutExpired) as error:
        sys.exit(f"Render incomplete: {error}")
