"""Compile once. Give every gesture sequence and its repeat a clean Flutter test shell."""
import json
from pathlib import Path
import re
from tempfile import TemporaryDirectory

from lab import ROOT, check
from research.flutter.run import LOCAL, compile_app, launch, validate
from research.flutter.scenario import plan
from research.flutter.setup import INSTALL, digest, local, verify


def batch(source, destination, width, height, scenarios, *, dpr=1, repeat=True):
    source, dest = local(source), local(destination)
    check(Path.cwd() == ROOT and source.name == "main.dart" and source.is_file(),
          "Run from app/ with main.dart")
    check(LOCAL in dest.parents and not dest.is_relative_to(INSTALL) and not dest.exists(),
          "Choose a new .local/ directory outside the SDK")
    check(type(scenarios) is dict and scenarios and
          all(type(k) is str and re.fullmatch("[A-Za-z0-9_-]{1,48}", k) for k in scenarios),
          "Expected distinct local scenario names")
    jobs = {key: plan(width, height, dpr, actions) for key, actions in scenarios.items()}
    verify()
    total = 0
    with TemporaryDirectory(dir=LOCAL, prefix="batch-") as directory:
        work = Path(directory)
        compile_app(work, source)
        staging = work / "results"
        staging.mkdir()
        for index, (name, (job, shots)) in enumerate(jobs.items()):
            (work / "job.json").write_text(json.dumps(job, ensure_ascii=False))
            first = work / f"s{index}"
            try:
                for out in [first, *([work / f"r{index}"] if repeat else [])]:
                    out.mkdir()
                    launch(work, out)
                    validate(out, job, shots)
                    if out != first:
                        for file in out.iterdir():
                            check(digest(first / file.name) == digest(file), f"Replay differs in {file.name}")
            except ValueError as err:
                raise ValueError(f"{name}: {err}") from err
            first.rename(staging / name)
            total += len(shots)
        dest.parent.mkdir(exist_ok=True, parents=True)
        check(not dest.exists(), "Destination appeared during testing")
        staging.rename(dest)
    print(f"Flutter • {len(jobs)} scenarios • {total} captures • {len(jobs) * (2 if repeat else 1)} test shells")
    return total
