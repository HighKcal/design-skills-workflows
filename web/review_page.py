"""두 시안의 스크린샷을 한 장의 오프라인 비교 페이지로 묶는다."""
import base64
import html
import tempfile
from pathlib import Path

_TYPES = {".jpg": "jpeg", ".jpeg": "jpeg", ".webp": "webp", ".png": "png"}
_LIMIT = 48 * 1024**2


def _screens(folder: Path):
    paths = []
    for path in folder.rglob("*"):
        if path.suffix.lower() in _TYPES and not path.is_symlink() and path.is_file():
            paths.append(path)
            if len(paths) > 512:
                raise ValueError("시안당 이미지는 512개까지 지원합니다. 비교할 구간을 나눠 주세요.")
    if not paths:
        raise ValueError("양쪽 폴더에 각각 PNG, JPEG 또는 WebP 이미지가 필요합니다.")
    return sorted(paths, key=lambda p: p.relative_to(folder).as_posix())


def build_page(left: Path, right: Path, out: Path, *,
               title: str | None = None, question: str | None = None) -> None:
    """폴더 내 경로 순으로 정렬한다. 결과에는 파일명과 버전 라벨을 넣지 않는다."""
    groups = [_screens(Path(left)), _screens(Path(right))]
    out = Path(out)
    if any(out.resolve() == p.resolve() for group in groups for p in group):
        raise ValueError("출력 경로는 입력 이미지와 달라야 합니다.")
    out.parent.mkdir(parents=True, exist_ok=True)
    label = out.parent.name
    ident = " #" + label if label.isascii() and label.isdigit() and len(label) <= 9 else ""
    prefix, suffix = _HTML.split("__DATA__")
    prefix = prefix.replace("디자인 비교", html.escape(title) if title else "디자인 비교" + ident)
    if question:
        prefix = prefix.replace("전체적으로 어느 쪽이 더 마음에 드나요?", html.escape(question))
    budget = _LIMIT
    with tempfile.NamedTemporaryFile("w", encoding="utf-8", dir=out.parent, delete=False) as f:
        temp = Path(f.name)
        try:
            f.write(prefix)
            for index, paths in enumerate(groups):
                f.write(",[" if index else "[")
                for i, path in enumerate(paths):
                    with path.open("rb") as source:
                        data = source.read(budget + 1)
                    budget -= len(data)
                    if budget < 0:
                        raise ValueError("이미지 합계가 48 MiB를 넘습니다. 크기를 줄이거나 구간을 나눠 주세요.")
                    kind = _TYPES[path.suffix.lower()]
                    if not {"png": data.startswith(b"\x89PNG\r\n\x1a\n"),
                            "jpeg": data.startswith(b"\xff\xd8\xff"),
                            "webp": data.startswith(b"RIFF") and data[8:12] == b"WEBP"}[kind]:
                        raise ValueError("형식이 맞지 않는 이미지가 있습니다. PNG, JPEG 또는 WebP로 다시 저장해 주세요.")
                    if i:
                        f.write(",")
                    f.write(f'"data:image/{kind};base64,')
                    f.write(base64.b64encode(data).decode("ascii"))
                    f.write('"')
                f.write("]")
            f.write(suffix)
            f.close()
            temp.replace(out)
        finally:
            temp.unlink(missing_ok=True)


_HTML = r'''<!doctype html>
<html lang="ko">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>디자인 비교</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#182923;background:#f5f6f3;font:15px/1.5 system-ui,-apple-system,"Apple SD Gothic Neo","Noto Sans CJK KR",sans-serif;word-break:keep-all}
main{width:min(1180px,94%);margin:auto;padding:24px 0 max(28px,env(safe-area-inset-bottom))}
header,nav,.row,figcaption,.foot{display:flex;align-items:center;gap:8px}header,nav,figcaption,.foot{justify-content:space-between}
h1,h2,figure,p{margin:0}h1{font-size:23px;letter-spacing:-.05em}h2{font-size:17px;letter-spacing:-.03em}
small,#status{color:#55665e;font-size:13px}svg{width:22px;height:22px;flex:none}
button,textarea{font:inherit;color:inherit}button{background:white;border:1px solid #d7dfd9;border-radius:10px;min-height:40px;padding:6px 15px;cursor:pointer;font-weight:600}
button:disabled{opacity:.4;cursor:default}button:enabled:hover{border-color:#247058}
button:focus-visible,textarea:focus-visible{outline:3px solid #2d856f;outline-offset:3px}
nav{margin:18px 0 12px}.toggle{gap:0;padding:3px;border-radius:12px;background:#e4e9e4}
.toggle button{background:none;border:0;color:#52635c;min-height:36px}
.toggle button[aria-pressed=true]{background:white;color:#16392e;box-shadow:0 1px 4px #1e382421}
#page{font-variant-numeric:tabular-nums;min-width:58px;text-align:center;font-size:14px}
.arr{font:24px/1 sans-serif;width:41px;padding:0}
#panels{display:grid;gap:14px}#panels.both{grid-template-columns:repeat(2,minmax(0,1fr))}
figure,section{min-width:0;border-radius:16px;background:white;border:1px solid #dce2dc;overflow:hidden}
figcaption{padding:4px 10px 4px 17px;font-size:14px}figcaption button{border:0;font-size:13px;color:#345f50;padding:6px 10px;min-height:36px}
.frame{height:clamp(260px,49vh,680px);background:#ebefec;display:grid;place-items:center;color:#58685e;font-size:13px}
.frame img{width:100%;height:100%;min-height:0;min-width:0;display:block;object-fit:contain;cursor:zoom-in}
section{margin-top:14px;padding:20px}.votes{flex-wrap:wrap;margin:13px 0}.votes button[aria-pressed=true]{background:#e0f3e7;color:#114933;border-color:#247058}
textarea{width:100%;resize:vertical;border:1px solid #d7dfd9;border-radius:10px;padding:10px 12px;font-size:16px;display:block}
.foot{margin-top:12px}#copy{background:#174f3e;color:white;border:0;flex:none;padding:10px 18px}#copy:enabled:hover{background:#0a3829}
#manual{margin-top:12px}dialog{border:0;background:#15211c;color:white;padding:0;width:100%;max-width:none;height:100%;max-height:none}
dialog nav{margin:0;padding:10px 12px;height:66px}dialog button{background:#33423b;border-color:#53625b;padding:6px 12px}
#viewport{height:calc(100% - 66px);overflow:auto;display:grid;background:#101613}#large{display:block;max-width:none;object-fit:contain;margin:auto}
[hidden]{display:none!important}
@media(max-width:650px){
main{padding-top:16px;width:94%}h1{font-size:20px}.toggle button,button{padding:7px 11px;font-size:14px}.row{gap:6px}.toggle{gap:0}
nav{margin:13px 0 10px;gap:4px}#page{min-width:45px;font-size:13px}.arr{width:36px}
#panels{gap:8px}figcaption{padding:3px 2px 3px 10px;font-size:13px}figcaption button{padding:5px 7px}
.both .frame{height:clamp(205px,37svh,400px)}
#panels.both.wide{grid-template-columns:1fr}.both.wide .frame{height:clamp(125px,48vw,310px)}
section{margin-top:10px;padding:15px 12px}h2{font-size:16px}.votes button{flex:1 0 auto;min-height:42px}
small,#status{font-size:12px}#copy{padding:10px 14px}
}
</style>
<main>
<header><div class="row"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="2" width="10" height="20" rx="3" fill="#18553f"/><rect x="13" y="2" width="10" height="20" rx="3" fill="#8bb99b"/></svg><h1>디자인 비교</h1></div><small>외부 전송 없음</small></header>
<nav aria-label="보기와 페이지">
<div class="row toggle" id="modes"><button>나란히</button><button>A만</button><button>B만</button></div>
<div class="row"><button class="arr" id="prev" aria-label="이전 페이지">‹</button><b id="page" aria-live="polite"></b><button class="arr" id="next" aria-label="다음 페이지">›</button></div>
</nav>
<div id="panels"></div>
<section><h2>전체적으로 어느 쪽이 더 마음에 드나요?</h2>
<div class="row votes" id="votes" role="group" aria-label="선호 선택">
<button>A 선호</button><button>B 선호</button><button>동등</button><button>둘 다 미흡</button><button>판단 유보</button></div>
<textarea id="note" rows="2" aria-label="메모" placeholder="눈에 띈 점이나 선택한 이유를 적어 주세요 (선택)"></textarea>
<div class="foot"><span id="status" role="status">선택과 메모는 이 창에서만 유지돼요.</span><button id="copy" disabled>의견 복사</button></div>
<textarea id="manual" rows="3" readonly hidden aria-label="직접 복사할 내용"></textarea>
</section>
</main>
<dialog id="zoom" aria-label="확대 보기">
<nav><b id="title"></b><div class="row"><button id="minus" aria-label="축소">−</button><button id="fit" aria-label="화면에 맞추기">맞춤</button><button id="plus" aria-label="확대">+</button><button id="close">닫기</button></div></nav>
<div id="viewport"><img id="large" alt="확대된 시안"></div></dialog>
<script>
const images=[__DATA__], $=id=>document.getElementById(id), panels=$('panels'), zoom=$('zoom'), large=$('large');
let mode=0, page=0, choice='', scale=1;
function paint(){
  const sides=mode?[mode-1]:[0,1], count=Math.max(...sides.map(i=>images[i].length));
  page=Math.min(count-1,Math.max(0,page));
  $('page').textContent=(page+1)+' / '+count;
  $('prev').disabled=page===0; $('next').disabled=page===count-1;
  Array.from($('modes').children).forEach((b,i)=>b.setAttribute('aria-pressed',mode===i));
  panels.className=mode?'':'both'; panels.replaceChildren();
  for(const i of sides){
    const src=images[i][page], name='AB'[i], fig=document.createElement('figure');
    fig.innerHTML='<figcaption><b></b><button>확대 ↗</button></figcaption><div class="frame"></div>';
    const frame=fig.lastChild, btn=fig.querySelector('button');
    fig.querySelector('b').textContent=name+' · '+images[i].length+'장'; btn.setAttribute('aria-label',name+' 확대');
    panels.append(fig);
    if(!src){frame.textContent='해당 페이지 없음';btn.hidden=true;continue}
    const img=new Image(); img.alt=name+' 시안 '+(page+1)+'쪽';
    img.onload=()=>{if(img.isConnected && img.naturalWidth>img.naturalHeight)panels.classList.add('wide')};
    img.onerror=()=>{frame.textContent='이미지 표시 실패';btn.hidden=true};
    btn.onclick=img.onclick=()=>{
      $('title').textContent=name+' · '+(page+1)+'쪽';large.src=src;
      zoom.showModal();resize(1);
    };
    frame.append(img);img.src=src;
  }
}
function resize(value){
  scale=Math.max(1,Math.min(6,value));
  const v=$('viewport'), w=large.naturalWidth, h=large.naturalHeight;
  if(w&&h){
    const unit=Math.min(v.clientWidth/w,v.clientHeight/h)*scale;
    large.style.width=w*unit+'px';large.style.height=h*unit+'px';
    v.scrollTo((v.scrollWidth-v.clientWidth)/2,(v.scrollHeight-v.clientHeight)/2);
  }
  $('minus').disabled=scale===1;$('plus').disabled=scale===6;
}
large.onload=()=>resize(scale);
window.addEventListener('resize',()=>{if(zoom.open)resize(scale)});
$('minus').onclick=()=>resize(scale-.5);$('plus').onclick=()=>resize(scale+.5);
$('fit').onclick=()=>resize(1);$('close').onclick=()=>zoom.close();
zoom.onclick=e=>{if(e.target===large)resize(scale===1?2:1)};
zoom.onclose=()=>large.removeAttribute('src');
$('prev').onclick=()=>{page--;paint()};$('next').onclick=()=>{page++;paint()};
Array.from($('modes').children).forEach((b,i)=>b.onclick=()=>{mode=i;paint()});
document.addEventListener('keydown',e=>{
  if(zoom.open||e.target.tagName==='TEXTAREA'||e.altKey||e.metaKey||e.ctrlKey)return;
  if(e.key==='ArrowLeft')$('prev').click();if(e.key==='ArrowRight')$('next').click();
});
function changed(){
  $('manual').hidden=true;$('copy').disabled=!choice;
  $('status').textContent='선택과 메모는 이 창에서만 유지돼요.';
  for(const b of $('votes').children)b.setAttribute('aria-pressed',choice===b.textContent);
}
for(const b of $('votes').children)b.onclick=()=>{choice=b.textContent;changed()};
$('note').oninput=changed;
$('copy').onclick=async()=>{
  const value=document.title+'\n선택: '+choice+'\n메모: '+($('note').value.trim()||'없음');
  try{await navigator.clipboard.writeText(value);$('status').textContent='복사했어요. 원하는 곳에 붙여 넣으세요.'}
  catch{
    const manual=$('manual');manual.hidden=false;manual.value=value;manual.focus();manual.select();
    $('status').textContent='아래 내용을 직접 복사해 주세요.';
  }
};
paint();changed();
</script></html>'''
