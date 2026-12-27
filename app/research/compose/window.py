"""Run App.kt in a Compose window. Automated input uses a disposable private X server."""
import argparse
import json
import os
from pathlib import Path
import secrets
import shutil
import subprocess
from tempfile import TemporaryDirectory

from PIL import Image

from lab import ROOT, check
from research.compose.run import LOCAL, compile_app, local, plan, viewport
from research.compose.setup import HERE, INSTALL, JDK

SUPPORTED = {"click", "mouseDrag", "move", "key", "wait", "resize", "shot"}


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


def private_command(profile, jar, java):
    """Mount the compiled JAR and runtime read-only. Never expose a shared X socket."""
    cmd = ["/usr/bin/bwrap", "--die-with-parent", "--unshare-pid", "--unshare-net", "--unshare-ipc",
           "--new-session", "--clearenv"]
    for key, value in dict(PATH="/usr/bin:/bin", LANG="C.UTF-8", HOME=profile,
                           TMPDIR=profile / "tmp", XDG_RUNTIME_DIR=profile / "runtime",
                           PRIVATE_XVFB=profile, LIBGL_ALWAYS_SOFTWARE="1",
                           SKIKO_RENDER_API="SOFTWARE").items():
        cmd.extend(["--setenv", key, value])
    for path in ["/usr", "/bin", "/lib", "/lib64", "/etc", local(INSTALL / "deps"), local(JDK), jar]:
        cmd.extend(["--ro-bind", path, path])
    cmd.extend(["--dev", "/dev", "--proc", "/proc", "--dir", ROOT, "--chdir", ROOT,
                "--bind", profile, profile, "--bind", profile / "socket", "/tmp",
                "/usr/bin/xvfb-run", "--error-file=" + str(profile / "server.log"),
                "--server-args=-screen 0 2304x2304x24 -nolisten tcp -dpi 96 -extension GLX",
                "/usr/bin/python3", "-B", profile / "virtual.py", *java, profile / "ready"])
    return cmd


def exercise(source, destination, width=820, height=600, actions=None, *, press_ms=60):
    source = source_file(source)
    target = local(destination)
    check(LOCAL in target.parents and not target.exists() and INSTALL not in target.parents and
          JDK.parent not in target.parents, "Choose a new .local/ output outside installed runtimes")
    if actions is None:
        actions = [{"shot": "initial"}]
    check(type(press_ms) is int and 0 <= press_ms <= 2000, "Unsupported press duration")
    _, shots = plan(width, height, actions)
    check(all(set(a) <= SUPPORTED for a in actions), "Use only desktop window actions")
    for exe in ("bwrap", "Xvfb", "xvfb-run", "xauth", "xdotool"):
        check(os.access("/usr/bin/" + exe, os.X_OK), f"Missing {exe} for a private display")
    with TemporaryDirectory(dir=LOCAL, prefix="x-window-") as folder:
        work = Path(folder)
        cp = compile_app(source, work, launcher=HERE / "Window.kt")
        profile = work / "profile"
        profile.mkdir(mode=0o700)
        for name in ("tmp", "runtime", "socket", "shots"):
            (profile / name).mkdir(mode=0o700)
        (profile / "socket/studio").touch()
        title = "Compose" + secrets.token_hex(8)
        job = dict(actions=actions, press_ms=press_ms, size=[width, height], title=title)
        (profile / "actions.json").write_text(json.dumps(job))
        shutil.copyfile(local(HERE / "virtual.py"), profile / "virtual.py")
        java = command(cp, profile, width, height, title)
        java.insert(2, "-Dsun.java2d.uiScale=1")
        args = private_command(profile, work / "app.jar", java)
        try:
            subprocess.run(args, cwd=ROOT, check=True, timeout=120)
        except subprocess.CalledProcessError as exc:
            log = profile / "server.log"
            if log.exists():
                print(log.read_text(errors="replace")[-800:])
            raise RuntimeError("Private Compose window failed") from exc
        frames = profile / "shots"
        check({p.name for p in frames.iterdir()} == {key + ".png" for key in shots},
              "Missing or unexpected window captures")
        for key, (w, h, _) in shots.items():
            with Image.open(local(frames / (key + ".png"))) as image:
                check(image.size == (w, h) and image.format == "PNG", "Wrong window geometry")
                image.verify()
        api = local(profile / "ready").read_text()
        check(api in ("SOFTWARE", "SOFTWARE_FAST"), "Unexpected rendering backend")
        target.parent.mkdir(parents=True, exist_ok=True)
        frames.rename(target)
    print(f"Compose window • {api} • {len(shots)} captures • private Xvfb")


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
