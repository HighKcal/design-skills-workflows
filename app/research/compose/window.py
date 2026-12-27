"""Run App.kt in a Compose window. Automated input uses a disposable private X server."""
import argparse
import json
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

from lab import ROOT, check
from research.compose.run import LOCAL, compile_app, local, viewport
from research.compose.setup import HERE, INSTALL, JDK
from research.xdisplay import prepare


def source_file(path):
    path = local(path)
    check(Path.cwd() == ROOT and path.name == "App.kt" and path.is_file(), "Run in app/ with App.kt")
    check(LOCAL == LOCAL.resolve(), "Unexpected .local/ link")
    return path


def command(cp, profile, width, height, title):
    return [local(JDK / "bin/java"), "-XX:-UsePerfData", "-Xmx768m", "-Duser.home=" + str(profile),
            "-Djava.io.tmpdir=" + str(profile / "tmp"), "-Dskiko.renderApi=SOFTWARE",
            "-cp", cp, "WindowKt", str(width), str(height), title]


def launch(source, width=820, height=600, title="Compose"):
    """Interactive only. No test actions run against the caller's display."""
    source = source_file(source)
    viewport([width, height])
    check(os.environ.get("DISPLAY"), "A graphical Linux session is needed for interactive use")
    with TemporaryDirectory(dir=LOCAL, prefix="window-") as folder:
        work = Path(folder)
        (work / "tmp").mkdir()
        cp = compile_app(source, work, launcher=HERE / "Window.kt")
        env = dict(os.environ, HOME=str(work), TMPDIR=str(work / "tmp"), SKIKO_RENDER_API="SOFTWARE")
        subprocess.run(command(cp, work, width, height, title), cwd=ROOT, env=env, check=True)


def exercise(source, destination, width=820, height=600, actions=None, *, press_ms=60):
    source = source_file(source)
    with TemporaryDirectory(dir=LOCAL, prefix="x-window-") as folder:
        work = Path(folder)
        display = prepare(work, destination, width, height, actions, press_ms)
        cp = compile_app(source, work, launcher=HERE / "Window.kt")
        java = command(cp, display.profile, width, height, display.title)
        java.insert(2, "-Dsun.java2d.uiScale=1")
        display.exercise(java, [INSTALL / "deps", JDK, work / "app.jar"])


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("source", type=Path)
    cli.add_argument("--size", nargs=2, type=int, default=[820, 600])
    cli.add_argument("--title", default="Compose")
    cli.add_argument("--exercise", metavar="NEW_DIRECTORY", type=Path)
    cli.add_argument("--actions", type=Path)
    cli.add_argument("--press-ms", type=int, default=60)
    args = cli.parse_args()
    if args.exercise:
        actions = json.loads(local(args.actions).read_text()) if args.actions else None
        exercise(args.source, args.exercise, *args.size, actions, press_ms=args.press_ms)
    else:
        check(args.actions is None, "Actions require --exercise on a private display")
        launch(args.source, *args.size, args.title)


if __name__ == "__main__":
    try:
        main()
    except subprocess.CalledProcessError as error:
        raise SystemExit(error.returncode) from None
    except (ValueError, OSError, RuntimeError, subprocess.SubprocessError) as error:
        raise SystemExit(str(error)) from None
