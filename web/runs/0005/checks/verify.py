"""Run one matched technical comparison, storing only local evidence in a fresh folder."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import re
import subprocess
from tempfile import mkdtemp

root = Path("runs/0005")
engines = ["chromium", "firefox", "webkit"]
pairs = ["x1", "x2", "y1", "y2"]


def execute(dest, label, name, arguments, paired):
    args = ["./with-env", "node", root / "checks" / (name + ".mjs"), *arguments]
    if paired and "/" not in name:
        args.append("--paired")
    log = dest / (label + ".log")
    with log.open("xb") as fp:
        subprocess.run(args,stdout=fp,stderr=subprocess.STDOUT,check=True)
    lines = log.read_text().splitlines()
    title, path = lines[0].split()
    assert re.fullmatch(r"work/0005/[a-z]+-[\w-]+",path) and Path(path).is_dir()
    print(dest.name,label,title,path,flush=True)
    return path


def check(task,paired,workers):
    assert Path.cwd()/root/"checks" == Path(__file__).resolve().parent
    base = Path("work/0005")
    assert base.resolve()==Path.cwd()/base
    base.mkdir(exist_ok=True,parents=True)
    source = root/"pair" if paired else root
    for side in ("A","B") if paired else ("before","after"):
        site = source/side/"out"/task
        assert site.resolve()==Path.cwd()/site and site.is_dir()
    dest = Path(mkdtemp(dir=base,prefix="check-"+task+"-")).resolve().relative_to(Path.cwd())
    print("Comparison",dest,flush=True)
    logs = {}

    def run(label, name, *arguments):
        return execute(dest,label,name,arguments,paired)

    def driver(e):
        group = {}
        for name in ("matrix","access"):
            group[name]=run(name+"-"+e,name,e,task)
        if task.startswith("x"):
            group["instructions"]=run("instructions-"+e,"instructions",e,task)
        if task.startswith("y"):
            group["guides"]=run("guides-"+e,"matrix",e,task,"--reverse-guides")
        return group

    with ThreadPoolExecutor(max_workers=workers) as pool:
        logs.update(zip(engines,pool.map(driver,engines),strict=True))
    matrices = [logs[e]["matrix"] for e in engines]
    accesses = [logs[e]["access"] for e in engines]
    logs["notes"]=run("notes","notes",task)
    logs["proof"]=run("summary","summarize",task,*matrices,*accesses,logs["notes"])
    with (dest/"mutations.log").open("xb") as fp:
        subprocess.run(["./with-env","node",root/"checks/mutate.mjs",*matrices],
                       stdout=fp,stderr=subprocess.STDOUT,check=True)
    if task.startswith("x"):
        logs["pictures"]=run("pictures","pattern/contact",*matrices)
    else:
        logs["pictures"]=run("pictures","trace/inspect",*matrices)
        if "guides" in logs[engines[0]]:
            others=[logs[e]["guides"] for e in engines]
            logs["reversed"]=run("reversed","trace/inspect",*others)
    with (dest/"locations.json").open("x") as f:
        json.dump(logs,f,indent=2)
        f.write("\n")
    print("Completed",task,dest,flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("task", choices=pairs)
    parser.add_argument("--paired",action="store_true")
    parser.add_argument("--workers",type=int,choices=(1,2,3),default=1)
    args = parser.parse_args()
    check(args.task,args.paired,args.workers)
