"""Compile a local main.dart and replay a JSON scenario in the Flutter test shell."""

import argparse
import json
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory
from xml.sax.saxutils import escape

from PIL import Image

from lab import ROOT, check
from research.flutter.scenario import plan
from research.flutter.setup import HERE, INSTALL, SDK, digest, local, verify

LOCAL = ROOT / ".local"


def environment(folder):
    env = dict(PATH="/usr/bin:/bin", LANG="C.UTF-8", FLUTTER_TEST="true", CI="true",
               FLUTTER_SUPPRESS_ANALYTICS="true", DART_SUPPRESS_ANALYTICS="true")
    for key in ("HOME", "TMPDIR", "XDG_CACHE_HOME", "XDG_CONFIG_HOME", "XDG_RUNTIME_DIR",
                "XDG_STATE_HOME", "XDG_DATA_HOME", "PUB_CACHE"):
        path = folder / key.lower()
        path.mkdir(mode=0o700, parents=True)
        env[key] = str(path)
    fonts = folder / "fonts"
    fonts.mkdir()
    conf = folder / "fonts.conf"
    conf.write_text(f"<fontconfig><dir>{escape(str(fonts))}</dir>"
                    f"<cachedir>{escape(env['XDG_CACHE_HOME'])}</cachedir></fontconfig>\n")
    return dict(env, FONTCONFIG_FILE=str(conf), FONTCONFIG_PATH=str(folder))


def invoke(args, env, stage):
    result = subprocess.run(args, env=env, text=True, stderr=subprocess.STDOUT, stdout=subprocess.PIPE,
                            timeout=100, cwd=ROOT)
    if result.returncode or stage == "engine" and not passed(result.stdout):
        raise ValueError(f"Flutter {stage} failed (exit {result.returncode})\n{result.stdout[:8000]}")


def passed(log):
    return "All tests passed!" in log and "Some tests failed." not in log


def compile_app(work, source):
    for path in (source, HERE / "probe.dart", HERE / "semantics.dart"):
        shutil.copyfile(local(path), work / path.name)
    invoke([SDK / "dart-sdk/bin/dartaotruntime",
            SDK / "dart-sdk/bin/snapshots/frontend_server_aot.dart.snapshot",
            "--sdk-root", str(SDK / "flutter_patched_sdk") + "/", "--target=flutter",
            "--no-link-platform", "--enable-asserts", f"--packages={SDK / 'packages.json'}",
            f"--output-dill={work / 'app.dill'}", work / "probe.dart"],
           environment(work / "compile"), "compiler")
    check((work / "app.dill").stat().st_size > 0, "No compiled application")


def launch(work, out):
    env = environment(work / ("env-" + out.name))
    env.update(PROBE_OUTPUT=str(out), PROBE_RUNTIME=str(SDK), PROBE_JOB=str(work / "job.json"))
    invoke([SDK / "flutter_tester", "--disable-vm-service", "--disable-vm-service-publication",
            "--enable-checked-mode", "--enable-software-rendering", "--skia-deterministic-rendering",
            "--disable-asset-fonts", f"--packages={SDK / 'packages.json'}",
            f"--icu-data-file-path={SDK / 'icudtl.dat'}", f"--flutter-assets-dir={SDK / 'assets'}",
            work / "app.dill"], env, "engine")


def validate(out, job, shots):
    expected = {f"{name}.{ext}" for name in shots for ext in ["png", "json"]} | {"trace.json"}
    check({p.name for p in out.iterdir()} == expected, "Missing or unexpected files")
    trace = json.loads(local(out / "trace.json").read_text())
    check([x["action"] for x in trace] == [next(iter(a)) for a in job["actions"]]
          and [x["name"] for x in trace if x["action"] == "shot"] == list(shots),
          "Incomplete Flutter replay")
    for name, metrics in shots.items():
        data = json.loads(local(out / (name + ".json")).read_text())
        check(data["semantics"] and data["boxes"], "No render or semantics tree")
        for key, expected in metrics.items():
            check(data[key] == expected, f"{name} • {key} got {data[key]} expected {expected}")
        with Image.open(local(out / (name + ".png"))) as im:
            check(im.format == "PNG" and list(im.size) == metrics["pixels"], "Unexpected image size")
            im.verify()


def run(source, output, width=360, height=720, actions=None, *, dpr=1, repeat=False):
    source, output = local(source), local(output)
    check(Path.cwd() == ROOT and source.name == "main.dart" and source.is_file(),
          "Use app/ and a main.dart file")
    check(output.is_relative_to(LOCAL) and output != LOCAL and not output.is_relative_to(INSTALL),
          "Use a separate .local/ directory")
    job, shots = plan(width, height, dpr, actions)
    verify()
    with TemporaryDirectory(dir=LOCAL, prefix="widgets-") as directory:
        work = Path(directory)
        (work / "job.json").write_text(json.dumps(job, ensure_ascii=False))
        compile_app(work, source)
        first = work / "first"
        for out in [first, *([work / "second"] if repeat else [])]:
            out.mkdir()
            launch(work, out)
            validate(out, job, shots)
            if out != first:
                for file in out.iterdir():
                    check(digest(first / file.name) == digest(file), f"Replay differs in {file.name}")
        # Publish tested frames only after a complete run in isolated, fresh directories.
        output.mkdir(parents=True, exist_ok=True)
        files = [(p, local(output / p.name)) for p in first.iterdir()]
        check(all(not d.exists() or d.is_file() for _, d in files), "Unexpected output path")
        for src, dest in files:
            src.replace(dest)
    print(f"Flutter • {len(shots)} captures • {2 if repeat else 1} test shell runs")


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("source", type=Path)
    cli.add_argument("destination", type=Path)
    cli.add_argument("--size", type=int, nargs=2, default=[360, 720])
    cli.add_argument("--dpr", type=float, default=1)
    cli.add_argument("--actions", type=Path)
    cli.add_argument("--repeat", action="store_true")
    args = cli.parse_args()
    actions = json.loads(local(args.actions).read_text()) if args.actions else None
    run(args.source, args.destination, *args.size, actions, dpr=args.dpr, repeat=args.repeat)


if __name__ == "__main__":
    try:
        main()
    except ValueError as error:
        raise SystemExit(str(error)) from None
