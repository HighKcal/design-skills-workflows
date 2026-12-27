"""Render a single composable App() with CPU Skia and local JVM input events."""
import argparse
import base64
import json
import os
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory

from lab import ROOT, check
from research.compose.setup import HERE, INSTALL, JDK, artifacts, verified

TOOLS = ("kotlin-compiler-", "kotlin-compose-compiler-", "kotlin-daemon-", "kotlin-script-",
         "kotlin-reflect-", "trove4j-")
KEY = re.compile(r"(?:CTRL\+)?(?:SHIFT\+)?(?:TAB|ENTER|SPACE|ESCAPE|UP|DOWN|LEFT|RIGHT|"
                 r"BACKSPACE|DELETE|[A-Z0-9]|HOME|END|PAGEUP|PAGEDOWN)")
LOCAL = ROOT / ".local"


def local(path):
    p = Path(path).absolute()
    check(p.is_relative_to(ROOT) and p == p.resolve(), "Expected an app/ path without links")
    return p


def viewport(arg):
    check(type(arg) is list and len(arg) == 2
          and all(type(x) is int and 100 <= x <= 2048 for x in arg), "Invalid viewport")
    return tuple(arg)


def plan(width, height, actions):
    """Validate coordinates against the active viewport before compiling."""
    viewport([width, height])
    rows = [f"start\t{width}\t{height}"]
    shots = {}
    scale = 1
    if actions is None:
        actions = [{"shot": "initial"}]
    check(type(actions) is list, "Expected an array of actions")
    for event in actions:
        check(isinstance(event, dict) and len(event) == 1, "Expected one action per row")
        op, arg = next(iter(event.items()))
        if op in ("tap", "click", "move", "drag", "mouseDrag", "mouseDragBeforeFrame", "scroll"):
            dragging = op in ("drag", "mouseDrag", "mouseDragBeforeFrame")
            size = 4 if dragging or op == "scroll" else 2
            check(type(arg) is list and len(arg) == size and all(type(x) is int for x in arg),
                  "Expected integer coordinates")
            for x, y in [arg[:2], *([arg[2:]] if dragging else [])]:
                check(0 <= x < width and 0 <= y < height, "Pointer outside viewport")
            if op == "scroll":
                check(all(abs(n) <= 100 for n in arg[2:]) and any(arg[2:]), "Invalid wheel delta")
        elif op == "resize":
            width, height = viewport(arg)
        elif op == "fontScale":
            check(type(arg) in (float, int) and .5 <= arg <= 3, "Invalid font scale")
            scale = arg
        elif op == "wait":
            check(type(arg) is int and 1 <= arg <= 5000, "Expected 1–5000 ms")
        elif op == "key":
            check(type(arg) is str and KEY.fullmatch(arg), "Unsupported key")
        elif op == "text":
            check(type(arg) is str and arg and all(32 <= ord(c) < 0x10000 and c != "\x7f"
                  for c in arg), "Use printable BMP characters and separate key events")
            arg = base64.b64encode(arg.encode("utf-8")).decode("ascii")
        elif op == "shot":
            check(type(arg) is str and re.fullmatch(r"[A-Za-z0-9_-]{1,64}", arg)
                  and arg not in shots, "Invalid or repeated capture name")
            shots[arg] = (width, height, scale)
        else:
            raise ValueError("Unsupported action")
        values = arg if isinstance(arg, list) else [arg]
        rows.append("\t".join([op, *map(str, values)]))
    check(shots, "Include a shot to inspect the result")
    return "\n".join(rows) + "\n", shots


def invoke(folder, *args):
    java = local(JDK / "bin/java")
    check(java.is_file(), "Run Compose setup first")
    env = dict(PATH=str(java.parent), LANG="C.UTF-8", JAVA_HOME=str(JDK))
    for name in ("HOME", "TMPDIR", "XDG_CACHE_HOME", "XDG_CONFIG_HOME", "XDG_DATA_HOME",
                 "XDG_RUNTIME_DIR", "XDG_STATE_HOME", "XDG_DATA_DIRS", "XDG_CONFIG_DIRS"):
        (folder / name).mkdir(mode=0o700, parents=True)
        env[name] = str(folder / name)
    subprocess.run([java, "-XX:-UsePerfData", "-Djava.awt.headless=true", "-Xmx768m",
                    "-Duser.home=" + env["HOME"], "-Djava.io.tmpdir=" + env["TMPDIR"], *args],
                   cwd=ROOT, env=env, check=True, timeout=120)


def compile_app(source, folder, *, launcher=HERE / "Stage.kt"):
    jars = [str(verified(INSTALL / "deps" / name, sha)) for name, (_, sha) in artifacts().items()]
    plugin, = [x for x in jars if Path(x).name.startswith("kotlin-compose-compiler-plugin-")]
    runtime = os.pathsep.join(x for x in jars if not Path(x).name.startswith(TOOLS))
    jar = folder / "app.jar"
    invoke(folder / "compiler", "-cp", os.pathsep.join(jars), "org.jetbrains.kotlin.cli.jvm.K2JVMCompiler",
           "-no-stdlib", "-no-reflect", "-jvm-target", "17", "-classpath", runtime,
           "-Xplugin=" + plugin, "-d", jar, local(launcher), source)
    return str(jar) + os.pathsep + runtime


def validate(out, shots):
    expected = {f"{name}.{ext}" for name in shots for ext in ["png", "json"]}
    check({p.name for p in out.iterdir()} == expected, "Missing or unexpected files")
    for name, (width, height, scale) in shots.items():
        data = json.loads(local(out / f"{name}.json").read_text())
        check(data["layers"] and data["width"] == width and data["height"] == height
              and abs(data["fontScale"] - scale) < 1e-5, "Unexpected scene geometry")
        with local(out / f"{name}.png").open("rb") as file:
            header = file.read(24)
        check(header[:8] == b"\x89PNG\r\n\x1a\n" and int.from_bytes(header[16:20], "big") == width
              and int.from_bytes(header[20:24], "big") == height, "Invalid PNG size")


def run(source, output, width=360, height=720, actions=None, *, repeat=False):
    source, output = local(source), local(output)
    check(Path.cwd() == ROOT and source.name == "App.kt" and source.is_file(),
          "Run in app/ with App.kt")
    check(output.is_relative_to(LOCAL) and output != LOCAL and not output.is_relative_to(INSTALL)
          and not output.is_relative_to(JDK.parent), "Use a separate .local/ directory")
    table, shots = plan(width, height, actions)
    output.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=LOCAL, prefix="compose-") as directory:
        work = Path(directory)
        job = work / "actions.tsv"
        job.write_text(table)
        cp = compile_app(source, work)
        first = work / "first"
        for out in [first, *([work / "second"] if repeat else [])]:
            out.mkdir()
            invoke(work / f"env-{out.name}", "-cp", cp, "StageKt", job, out)
            validate(out, shots)
            if out != first:
                for f in out.iterdir():
                    check((first / f.name).read_bytes() == f.read_bytes(),
                          f"JVM replay differs in {f.name}")
        # Preserve previous captures on compilation, rendering or replay failure.
        output.mkdir(exist_ok=True)
        files = [(f, local(output / f.name)) for f in first.iterdir()]
        check(all(not d.exists() or d.is_file() for _, d in files), "Unexpected output path")
        for src, dst in files:
            src.replace(dst)
    print(f"Compose desktop • {len(shots)} captures • {2 if repeat else 1} JVM runs")


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("source", type=Path)
    cli.add_argument("destination", type=Path)
    cli.add_argument("--size", type=int, nargs=2, default=[360, 720])
    cli.add_argument("--actions", type=Path)
    cli.add_argument("--repeat", action="store_true")
    args = cli.parse_args()
    actions = json.loads(local(args.actions).read_text()) if args.actions else None
    run(args.source, args.destination, *args.size, actions, repeat=args.repeat)


if __name__ == "__main__":
    try:
        main()
    except subprocess.CalledProcessError as error:
        raise SystemExit(error.returncode) from None
