"""Exercise the real Tasks.org 15.15 completion and undo paths with in-memory IO."""
from collections import defaultdict
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
from tempfile import TemporaryDirectory
import xml.etree.ElementTree as ET

from lab import ROOT, check
from research.checklist.setup import HERE, files
from research.compose.run import local
from research.compose.setup import INSTALL, JDK, artifacts, verified

TESTS = ["service.TaskCompleterTest", "data.SubtaskTreesTest", "data.SubtaskTreeMergeTest",
         "data.SubtaskTreeReadsTest", "data.SubtaskTreeModelTest"]
SOURCES = {"refresh": "LocalBroadcastManager.kt", "row": "TaskViewHolder.kt", "list": "TaskListFragment.kt"}


def host(work, inputs):
    """Copy only marked release fragments, never whole Activity or database bindings."""
    for block in (HERE / "hosts.txt").read_text().split("@@ ")[1:]:
        name, body = block.split("\n", 1)
        check(re.fullmatch(r"[A-Za-z0-9]+[.](kt|java)", name), "Expected a host adapter")
        (work / name).write_text(body)

    def extract(name, start, stop):
        rows = inputs[name].read_text().splitlines()
        part = rows[start - 1:stop]
        check(len(part) == stop - start + 1, "Expected pinned source lines")
        return "\n".join(part)

    strings = ET.parse(inputs["strings.xml"])
    merged = []
    for line in (HERE / "adapters.kt.in").read_text().splitlines():
        if line.startswith("@@ string "):
            key = line.split()[2]
            value = strings.find(f'.//string[@name="{key}"]').text
            merged.append(f"  const val {key} = " + json.dumps(value, ensure_ascii=False))
        elif line.startswith("@@ "):
            _, filename, start, stop = line.split()
            merged.append(extract(SOURCES[filename], int(start), int(stop)))
        else:
            merged.append(line)
    (work / "Listener.kt").write_text("\n".join(merged) + "\n")
    for query, start, stop in [("children", 166, 177), ("parents", 182, 190)]:
        sql = extract("TaskDao.kt", start, stop)
        check(sql.startswith("WITH RECURSIVE"), "Expected Tasks.org recursive query")
        (work / (query + ".sql")).write_text(sql)
    shutil.copyfile(HERE / "query.py", work / "query.py")


def execute(work, *args):
    env = dict(HOME=str(work), TMPDIR=str(work), PATH="/usr/bin:/bin", LANG="C.UTF-8",
               XDG_CACHE_HOME=str(work), XDG_CONFIG_HOME=str(work))
    java = local(JDK / "bin/java")
    check(java.is_file(), "Run Compose setup first")
    result = subprocess.run([java, "-XX:-UsePerfData", "-Djava.awt.headless=true", "-Xmx640m",
                             "-Duser.home=" + str(work), "-Djava.io.tmpdir=" + str(work),
                             "-Dquery=" + str(work / "query.py"), "-XX:ActiveProcessorCount=2",
                             "-XX:ErrorFile=" + str(work / "hs_err_pid%p.log"), *args],
                            cwd=ROOT, env=env, check=True, timeout=120, stdout=subprocess.PIPE, text=True)
    return result.stdout


def build(work):
    items = files()
    inputs = {p.name: p for p in items.values()}
    check(len(inputs) == len(items), "Duplicate input name")
    host(work, inputs)
    jars = {name: verified(INSTALL / "deps" / name, sha)
            for name, (_, sha) in artifacts().items()}
    classes = work / "classes"
    classes.mkdir()
    execute(work, "-m", "jdk.compiler/com.sun.tools.javac.Main", "--release", "17", "-proc:none",
            "-d", classes, "-cp", classes, *sorted(work.glob("*.java")), inputs["CheckableImageView.java"])
    runtime = [jars[name] for name in ("kotlin-stdlib-2.1.21.jar", "kotlinx-coroutines-core-jvm-1.8.0.jar",
                                       "annotations-23.0.0.jar")]
    runtime += [p for p in items.values() if p.suffix == ".jar"] + [classes]
    tools = [p for name, p in jars.items() if name.startswith(("kotlin-compiler-embeddable-", "kotlin-reflect-",
             "kotlin-script-runtime-", "kotlin-daemon-embeddable-", "trove4j-"))]
    check(len(tools) == 5 and len(runtime) == 7, "Unexpected Kotlin toolchain")
    originals = [p for p in items.values() if p.suffix == ".kt"
                 and p.name not in {*SOURCES.values(), "TaskDao.kt"}]
    check(len(originals) == 17, "Incorrect original source set")
    jar = work / "probe.jar"
    cp = os.pathsep.join(map(str, runtime))
    execute(work, "-cp", os.pathsep.join(map(str, tools + runtime)),
            "org.jetbrains.kotlin.cli.jvm.K2JVMCompiler", "-no-stdlib", "-no-reflect", "-nowarn",
            "-jvm-target", "17", "-classpath", cp, "-d", jar, *originals,
            *sorted(work.glob("*.kt")), local(HERE / "Probe.kt"))
    return str(jar) + os.pathsep + cp


def validate(forward, reverse):
    check(len(forward) == 38 and reverse == forward[:30][::-1] + forward[30:],
          "Expected exactly the same cases when run in reverse")
    check(forward[34].startswith("equal timestamp stress cases:")
          and forward[35].endswith("-> 00101 in order P,A,B,C,outside")
          and forward[36].endswith(": 011") and forward[37].endswith("010001 | snooze deletion requests on [1, 3]"),
          "Missing nested, leaf or read-only control")
    groups = defaultdict(set)
    preserved = []
    for index, row in enumerate(forward[:34]):
        match = re.fullmatch(
            r"n=(\d+) mask=(\d+) equal_time=(true|false) before=([01]+) after=([01]+) "
            r"ids=\[([0-9, ]+)\] message=(.+) reopen=([01]+) undo=([01]+) draft=([01]+)", row)
        check(match, "Malformed observation")
        n, mask, equal_time, before, done, ids, message, cleared, undo, draft = match.groups()
        n, mask = int(n), int(mask)
        check(1 <= n <= 4 and 0 <= mask < 2**n and equal_time == ("true" if index >= 30 else "false"),
              "Unexpected case")
        if index >= 30:
            check((n, mask) == [(1, 0), (1, 1), (2, 1), (2, 2)][index-30], "Missing time collision")
        expected = "0" + format(mask, f"0{n}b")[::-1]
        changed = [k + 1 for k, value in enumerate(expected) if value == "0"]
        check(before == undo == draft == expected and done == "1" * len(expected)
              and cleared == "0" * len(expected), "Wrong item or lost state")
        check(list(map(int, ids.split(", "))) == changed, "Unexpected changed IDs")
        check(message == ("할일 완료" if len(changed) == 1 else f"{len(changed)} 할일 완료"),
              "Wrong completion message")
        if index < 30:
            groups[done, message].add(before)
            preserved.append(before == cleared)
    check(sum(map(len, groups.values())) == 30 and len(groups) == 14 and sum(preserved) == 4,
          "Wrong case coverage")
    check(groups["111", "2 할일 완료"] == {"010", "001"} and max(map(len, groups.values())) == 6,
          "Expected different histories with identical checked items and message")
    return groups


def main():
    with TemporaryDirectory(dir=local(ROOT / ".local")) as temp:
        work = Path(temp)
        cp = build(work)
        report = execute(work, "-cp", cp, "org.junit.runner.JUnitCore", *["org.tasks." + k for k in TESTS])
        check("OK (114 tests)" in report, "Unexpected upstream test count")
        forward, reverse = [execute(work, "-Dreverse=" + flag, "-cp", cp,
                                    "org.tasks.probe.ProbeKt").splitlines() for flag in ("false", "true")]
        groups = validate(forward, reverse)
        print("Tasks.org 15.15 • 114 upstream tests with substitute IO • 2 independent JVMs")
        print(f"30 initial lists • {len(groups)} distinct pairs of checks and completion message")
        print("Direct uncheck restored 4/30, undo 30/30, staged toggle 30/30")
        print(*forward[32:], sep="\n")


if __name__ == "__main__":
    main()
