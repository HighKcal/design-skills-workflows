"""Run one trusted Linux GUI against its own X server and synthetic mouse and keys."""
import json
import os
from pathlib import Path
import secrets
import shutil
import subprocess
from xml.sax.saxutils import escape

from PIL import Image

from lab import ROOT, check
from research.compose.run import LOCAL, local, plan, viewport

SUPPORTED = {"click", "mouseDrag", "move", "key", "wait", "resize", "shot"}
A11Y = Path("/usr/share/dbus-1/services/org.a11y.Bus.service")
MESA = Path("/usr/share/glvnd/egl_vendor.d/50_mesa.json")


def new_destination(destination):
    target = local(destination)
    protected = {"android", "compose", "flutter", "flutter-gtk", "qt"}
    check(LOCAL in target.parents and not target.exists() and
          target.relative_to(LOCAL).parts[0] not in protected,
          "Choose a new .local/ output outside installed runtimes")
    return target


def prepare(work, destination, width, height, actions, press_ms, *, gtk=False, atspi=False, events=False):
    """Check the complete input and output paths before compilation."""
    target = new_destination(destination)
    if actions is None:
        actions = [{"shot": "initial"}]
    check(type(press_ms) is int and 0 <= press_ms <= 2000, "Unsupported press duration")
    _, shots = plan(width, height, actions)
    check(all(set(a) <= SUPPORTED for a in actions), "Use only desktop window actions")
    for exe in ["bwrap", "Xvfb", "xvfb-run", "xauth", "xdotool", *(["dbus-run-session"] if gtk else [])]:
        check(os.access("/usr/bin/" + exe, os.X_OK), f"Missing {exe} for a private display")
    atspi = atspi or events
    check(not atspi or gtk, "AT-SPI requires an isolated GTK session")
    if gtk:
        check(MESA.is_file() and A11Y.is_file(), "Expected Mesa EGL and AT-SPI")
    profile = local(work) / "profile"
    check(LOCAL in profile.parents, "Use private storage in .local/")
    profile.mkdir(mode=0o700)
    for name in ("tmp", "runtime", "socket", "shots"):
        (profile / name).mkdir(mode=0o700)
    (profile / "socket/studio").touch()
    if gtk:
        # A long absolute XDG_RUNTIME_DIR can exceed the AF_UNIX socket limit.
        (profile / "socket/user").mkdir(mode=0o700)
    (profile / "socket/.X11-unix").mkdir()
    (profile / "socket/.X11-unix").chmod(0o1777)
    title = "Studio" + secrets.token_hex(8)
    api = ["Flutter"] if gtk else ["SOFTWARE", "SOFTWARE_FAST"]
    job = dict(actions=actions, press_ms=press_ms, size=[width, height], title=title,
               backends=api, atspi=atspi, events=events)
    (profile / "actions.json").write_text(json.dumps(job))
    shutil.copyfile(local(Path(__file__).with_name("window_worker.py")), profile / "virtual.py")
    return Display(profile, title, api, shots, target, gtk, atspi, events)


def accessibility(profile):
    # A fresh session bus, with only AT-SPI activation. Do not inherit a user's bus or portals.
    directory = profile / "services"
    directory.mkdir(mode=0o700)
    shutil.copyfile(A11Y, directory / A11Y.name)
    config = profile / "control.conf"
    config.write_text(f"""<busconfig>
  <type>session</type>
  <listen>unix:tmpdir=/tmp</listen>
  <servicedir>{escape(str(directory))}</servicedir>
  <policy context="default">
    <allow send_destination="*"/><allow receive_sender="*"/><allow own="*"/>
  </policy>
</busconfig>
""")
    return ["/usr/bin/dbus-run-session", "--config-file=" + str(config), "--"]


class Display:
    def __init__(self, profile, title, backends, shots, target, gtk, atspi, events):
        self.profile, self.title, self.backends = profile, title, backends
        self.events = events
        self.shots, self.target, self.gtk, self.atspi = shots, target, gtk, atspi

    def python_command(self, assets):
        """Start Python in this profile's private desktop without a shared display."""
        profile = self.profile
        cmd = ["/usr/bin/bwrap", "--die-with-parent", "--unshare-pid", "--unshare-net",
               "--unshare-ipc", "--new-session", "--clearenv"]
        env = dict(PATH="/usr/bin:/bin", LANG="C.UTF-8", HOME=profile, TMPDIR=profile / "tmp",
                   XDG_RUNTIME_DIR=profile / "runtime", PRIVATE_XVFB=profile, LIBGL_ALWAYS_SOFTWARE="1")
        args = "-screen 0 2304x2304x24 -nolisten tcp -dpi 96"
        if self.gtk:
            env.update(XDG_RUNTIME_DIR="/tmp/user", GDK_BACKEND="x11", GDK_DPI_SCALE="1",
                       GDK_SCALE="1", GSETTINGS_BACKEND="memory",
                       __EGL_VENDOR_LIBRARY_FILENAMES=MESA, __GLX_VENDOR_LIBRARY_NAME="mesa")
        else:
            args += " -extension GLX"
            env.update(SKIKO_RENDER_API="SOFTWARE")
        for key, value in env.items():
            cmd.extend(["--setenv", key, value])
        for path in ["/usr", "/bin", "/lib", "/lib64", "/etc", *map(local, assets)]:
            cmd.extend(["--ro-bind", path, path])
        cmd.extend(["--dev", "/dev", "--proc", "/proc", "--dir", ROOT, "--chdir", ROOT,
                    "--bind", profile, profile, "--bind", profile / "socket", "/tmp",
                    "/usr/bin/xvfb-run", "--error-file=" + str(profile / "server.log"),
                    "--server-args=" + args])
        if self.gtk:
            cmd.extend(accessibility(profile))
        return [*cmd, "/usr/bin/python3", "-B"]

    def command(self, app, assets):
        return [*self.python_command(assets), self.profile / "virtual.py", *app, self.profile / "ready"]

    def exercise(self, app, assets):
        check(not self.target.exists(), "Use a fresh display output")
        result = subprocess.run(self.command(app, assets), cwd=ROOT, timeout=120,
                                text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        output = result.stdout
        if result.returncode or any(m in output for m in ["CRITICAL **", "WARNING **", "[ERROR:",
                                                         "Unhandled Exception", "EXCEPTION CAUGHT BY"]):
            log = self.profile / "server.log"
            if log.exists():
                print(log.read_text(errors="replace")[-800:])
            raise RuntimeError("Private desktop window failed\n" + output[-3600:])
        if self.gtk:
            check("Using the Impeller rendering backend" in output and
                  "Successfully activated service 'org.a11y.Bus'" in output,
                  "Expected Impeller and the private accessibility bus")
        frames = self.profile / "shots"
        types = [".png", ".json"] if self.atspi else [".png"]
        if self.events:
            types.append(".events.json")
        check({p.name for p in frames.iterdir()} == {k + e for k in self.shots for e in types},
              "Missing or unexpected window captures")
        for key, (w, h, _) in self.shots.items():
            if self.atspi:
                nodes = json.loads(local(frames / (key + ".json")).read_text())
                check(nodes and nodes[0]["role"] == "frame" and nodes[0]["parent"] is None,
                      "Missing AT-SPI window")
            if self.events:
                records = json.loads(local(frames / (key + ".events.json")).read_text())
                check(isinstance(records, list) and all(isinstance(r, dict)
                      and set(r) == {"kind", "detail", "extra", "text"}
                      and isinstance(r["kind"], str) and type(r["detail"]) is int
                      and type(r["extra"]) is int and (r["text"] is None or isinstance(r["text"], str))
                      for r in records), "Invalid AT-SPI event record")
            with Image.open(local(frames / (key + ".png"))) as image:
                check(image.size == (w, h) and image.format == "PNG", "Wrong window geometry")
                image.verify()
        api = local(self.profile / "ready").read_text()
        check(api in self.backends, "Unexpected window backend")
        self.target.parent.mkdir(parents=True, exist_ok=True)
        check(not self.target.exists(), "Output appeared during testing")
        frames.rename(self.target)
        print(f"Window • {api} • {len(self.shots)} captures • private Xvfb")
