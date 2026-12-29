"""Rebuild the pointing studies from an archived source, in a fresh directory."""
import argparse
from hashlib import sha256
import os
from pathlib import Path
import subprocess
from zipfile import ZipFile


SEED = Path("runs/0023/after/out/build.mjs")
FROZEN = Path("runs/0023/frozen")
SEED_HASH = "235b80cf92736a420d22e85d510eb4b052b1e7c4ebf6c280a91e8df85d612754"
LIGHT_HASH = "f827c2239559312a9f758767bf373f33823998fcc172e56d43a2d0fa735021d6"
LABELS = {
    "timed": """        if(!j)word(s,c.who+' 시작',c.when[c.gaps.indexOf(4)]+'초부터',xAt(time),y-58,155,50,21,c.color,true);""",
    "every": """        const local=(c.when[c.gaps.indexOf(4)]+time)%12;
        word(s,c.who+' 시계 '+(j+1),local+'초',xAt(time),y-58,113,50,21,c.color,true);""",
}

GLOW = """const balls=await fs.readFile(path.join(path.dirname(dest),'orbs.png'));
function glow(s,c,i,j,time,x,y,width){
  const desc=c.who+'의 '+(j+1)+'번째 불빛. 관측 시작 후 '+time+'초.';
  descriptions.push({slide:D.presentation.slides.items.length,description:desc});
  const image=s.images.add({blob:balls,contentType:'image/png',alt:desc,
    position:box(x-width/2,y-width*0.547,width,width),fit:'cover'});
  image.crop={left:i/3,top:0,right:(2-i)/3,bottom:0};
  image.lockAspectRatio=true;
}"""

GROUP = """  if(compare) rows.forEach((c,i)=>{
    const y=$ROW, first=i?c.when[c.gaps.indexOf(observed[0])]:0;
    word(s,c.who+' 이름',c.who,111,y-19,145,64,24,c.color,true);
    word(s,c.who+' 시작',first+'초부터',111,y+27,151,52,19,c.color,true);
    let time=0;
    for(let j=0;j<4;j++){
      glow(s,c,i,j,time,xAt(time),y,$SIZE);
      if(j===3) break;
      const wait=c.aligned[j], focus=j===1;
      $LABEL
      time+=wait;
    }
  });else"""

TYPES = {
    "string": ("210+i*189", "102", """seconds(s,c.who+' 기다린 시간 '+(j+1),wait,xAt(time+wait/2),y,
        wait===2?74:132,focus?104:70,focus?(wait===2?34:58):23,focus?19:16,focus?c.color:MIST,focus);"""),
    "lantern": ("205+i*181", "129", """seconds(s,c.who+' 기다린 시간 '+(j+1),wait,xAt(time+wait/2),y+67,
        focus?124:100,focus?85:68,focus?48:28,focus?25:19,focus?c.color:MIST,focus);"""),
    "digits": ("210+i*189", "129", """word(s,c.who+' 기다린 초 '+(j+1),String(wait),xAt(time+wait/2),y,
        wait===2?56:145,focus?98:76,focus?50:29,focus?c.color:MIST,focus);"""),
}


ON_STAGE = """    '[0:56~1:24] [관측기 숫자 사이를 차례로 짚는다.]',
    '“처음 본 빛부터 넷, 여섯, 둘을 기다렸어요. 사 초 간격은 어디에 있을까요?”',
    '[3초 금빛 4초를 찾게 한다.] “여우는 이 초에서 육 초까지. 토끼는 팔 초에서 시작해요.”',
    '[토끼의 8초부터 손가락을 하나씩 편다.] “아홉, 열, 열하나, 다시 영. 딱 사 초죠?”',
    '“한 바퀴에 딱 한 번씩이에요.” [여우 2초, 토끼 8초를 짚고 1:24에 손으로 넘긴다.]',"""


def source(version, scratch):
    raw = SEED.read_bytes()
    if sha256(raw).hexdigest() != SEED_HASH:
        raise ValueError("Unexpected source for 0023")
    script = raw.decode("utf-8")
    if version in LABELS:
        mark = "        lamp(s,c.key,xAt"
        return script.replace(mark, LABELS[version] + "\n" + mark)
    with ZipFile(Path(__file__).with_name("세-줄의-등불.pptx")) as deck:
        sheet = deck.read("ppt/media/image10.png")
    if sha256(sheet).hexdigest() != LIGHT_HASH:
        raise ValueError("Unexpected lantern sheet")
    (scratch / "orbs.png").write_bytes(sheet)
    row, size, label = TYPES['digits' if version == 'show' else version]
    group = GROUP.replace("$ROW", row).replace("$SIZE", size).replace("$LABEL", label)
    script = script.replace("for(const compare", GLOW + "\nfor(const compare")
    script = script.replace("  rows.forEach((c,i)=>{", group + " rows.forEach((c,i)=>{")
    if version == "show":
        start = script.index("    '[0:56~1:24]")
        end = script.index("\n  ],[received,promise,", start)
        script = script[:start] + ON_STAGE + script[end:]
        script = script.replace("토끼의 세 번째 등을 짚는다.",
                                "둘째 토끼 등에서 파란 2를 지나 세 번째 토끼의 왼쪽 귀로 옮긴다.")
    if version in ("digits", "show"):
        script = script.replace("4초를 기다린 다음엔?", "4초 다음엔 몇 초를 기다릴까요?")
    return script.replace("4초 이르다.',artSource",
                          "4초 이르다.','세 얼굴은 이 이야기를 위해 AI로 만든 종이등 그림 orbs.png.'")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("version", choices=[*LABELS, *TYPES, "show"])
    parser.add_argument("folder", type=Path, help="New subdirectory of .work/")
    args = parser.parse_args()
    base = Path.cwd() / ".work"
    root = args.folder.absolute()
    if (Path(__file__).resolve().parents[2] != Path.cwd() or not root.is_relative_to(base)
            or root == base or root.resolve() != root or root.exists()):
        parser.error("Run in ppt/ with a new, local folder inside .work/")
    node = os.environ["RUNTIME_NODE"]
    root.mkdir(parents=True)
    build = root / "build.mjs"
    build.write_text(source(args.version, root), encoding="utf-8")
    output = root / "show"
    subprocess.run([node, build, output, FROZEN / "brief", FROZEN / "draft"], check=True)
    subprocess.run(["python3", "tools/render.py", output / "out/deck.pptx", output / "actual"],
                   check=True)


if __name__ == "__main__":
    main()
