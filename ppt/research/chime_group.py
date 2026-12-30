"""Narrow Chime slide 3 OOXML probe, run from ppt/ with tools/runtime.sh sourced."""
from collections import Counter
from hashlib import sha256
from pathlib import Path
import json
import math
import os
import subprocess
import sys
import tempfile
from xml.sax.saxutils import escape
from zipfile import ZipFile

from lxml import etree as E
from PIL import Image, ImageChops

if not __debug__:
    raise RuntimeError("Run with assertions enabled.")
sys.path.insert(0, str(Path.cwd()))
from tools.render import local, order, render

source = local(Path('examples/chime/Chime.pptx'))
digest = sha256(source.read_bytes()).hexdigest()
assert digest == '35e56f7047a1c3c4012908c66b412b35e60cf5c8333d6e59498c07bfa7b98fee'
assert not order(source)[2]['timing']
root = Path(tempfile.mkdtemp(prefix='chime-', dir=local('.work')))
print('Trial copies:', root.relative_to(Path.cwd()))
for key in ('HOME', 'TMPDIR', 'XDG_CONFIG_HOME', 'XDG_DATA_HOME', 'XDG_STATE_HOME', 'XDG_CACHE_HOME'):
    folder = root / key
    folder.mkdir()
    os.environ[key] = str(folder)
fontdir = root / 'font'
fontdir.mkdir()
with ZipFile('examples/combloux/Barlow-Condensed.zip') as bundle:
    for weight in ('Regular', 'Bold'):
        bundle.extract('BarlowCondensed-' + weight + '.ttf', fontdir)
conf = root / 'fonts.conf'
conf.write_text('<fontconfig><dir>' + escape(str(fontdir)) + '</dir><cachedir>' +
                escape(str(root / 'XDG_CACHE_HOME')) +
                '</cachedir><include>/etc/fonts/fonts.conf</include></fontconfig>')
os.environ['FONTCONFIG_FILE'] = str(conf)

P = '{http://schemas.openxmlformats.org/presentationml/2006/main}'
A = '{http://schemas.openxmlformats.org/drawingml/2006/main}'
part = order(source)[2]['part']
target = 'Surplus 6-6-group'
alt = ('Of the 5,184 good dies in a third 200 mm lot, only the 132 bright squares '
       'at the upper left (12 across by 11 down) fill the shortfall. '
       'The other 5,052 dark squares are surplus good dies.')


def read(deck):
    assert order(deck)[2]['part'] == part
    with ZipFile(deck) as z:
        return E.fromstring(z.read(part))


def meta(picture):
    return picture.find(P+'nvPicPr/'+P+'cNvPr')


def bounds(picture):
    transform = picture.find(P+'spPr/'+A+'xfrm')
    offset, size = transform.find(A+'off'), transform.find(A+'ext')
    x, y = int(offset.get('x')), int(offset.get('y'))
    return x, y, x + int(size.get('cx')), y + int(size.get('cy'))


def selected(slide):
    found = [pic for pic in slide.iter(P+'pic') if meta(pic).get('name') == target]
    assert len(found) == 1
    return found[0]


def save(src, dest, slide):
    with ZipFile(src) as z, ZipFile(dest, 'x') as out:
        for item in z.infolist():
            data = E.tostring(slide, xml_declaration=True, encoding='utf-8') if item.filename == part else z.read(item)
            out.writestr(item, data)
    with ZipFile(src) as z, ZipFile(dest) as copy:
        assert z.namelist() == copy.namelist()
        assert [k for k in z.namelist() if z.read(k) != copy.read(k)] == [part]
    assert E.tostring(read(dest), method='c14n') == E.tostring(slide, method='c14n')


def group(dest, retain):
    slide = read(source)
    tree = slide.find(P+'cSld/'+P+'spTree')
    items = tree.findall(P+'pic')
    start = tree.index(items[0])
    assert len(items) == 143 and tree[start:start + len(items)] == items
    x, y, right, bottom = zip(*(bounds(pic) for pic in items))
    offset = dict(x=str(min(x)), y=str(min(y)))
    extent = dict(cx=str(max(right)-min(x)), cy=str(max(bottom)-min(y)))
    ident = 1 + max(int(n.get('id')) for n in tree.iter(P+'cNvPr'))
    grp = E.Element(P+'grpSp', nsmap={'p': P[1:-1]})
    nv = E.SubElement(grp, P+'nvGrpSpPr')
    E.SubElement(nv, P+'cNvPr', id=str(ident), name='Third 200 mm lot', descr=alt)
    E.SubElement(nv, P+'cNvGrpSpPr')
    E.SubElement(nv, P+'nvPr')
    xf = E.SubElement(E.SubElement(grp, P+'grpSpPr'), A+'xfrm', nsmap={'a': A[1:-1]})
    for key, attrs in [('off', offset), ('ext', extent), ('chOff', offset), ('chExt', extent)]:
        E.SubElement(xf, A+key, **attrs)
    for pic in items:
        if not retain:
            del meta(pic).attrib['descr']
        grp.append(pic)
    tree.insert(start, grp)
    save(source, dest, slide)

    # Reverse precisely the grouping and intended child metadata changes after reopening.
    check = read(dest)
    tree = check.find(P+'cSld/'+P+'spTree')
    grp = tree.find(P+'grpSp')
    for i, (pic, original) in enumerate(zip(grp.findall(P+'pic'), read(source).iter(P+'pic'), strict=True)):
        if not retain:
            assert meta(pic).get('descr') is None
            meta(pic).set('descr', meta(original).get('descr'))
        tree.insert(start+i, pic)
    tree.remove(grp)
    assert E.tostring(check, method='c14n') == E.tostring(read(source), method='c14n')


def inspect(deck):
    slide = read(deck)
    groups = list(slide.iter(P+'grpSp'))
    pics = list(slide.iter(P+'pic'))
    names = [meta(pic).get('name') for pic in pics]
    return dict(sha256=sha256(deck.read_bytes()).hexdigest(),
                group_alts=[g.find(P+'nvGrpSpPr/'+P+'cNvPr').get('descr') for g in groups],
                group_children=[len(g.findall(P+'pic')) for g in groups],
                picture_count=len(pics), distinct_picture_names=len(set(names)),
                child_alts=Counter(meta(p).get('descr') for p in pics if meta(p).get('descr')),
                flipped=[meta(p).get('name') for p in pics
                         if p.find(P+'spPr/'+A+'xfrm').get('flipH') in ('true', '1')])


def differences(left, right):
    result = {}
    for n in range(1, 5):
        def view(label):
            return Image.open(root / label / 'views' / f'{n:04}.png').convert('RGB')
        a, b = view(left), view(right)
        assert a.size == b.size
        diff = ImageChops.difference(a, b)
        if diff.getbbox():
            result[n] = dict(box=diff.getbbox(), pixels=sum(max(pix) != 0 for pix in diff.get_flattened_data()))
    return result


keep, single, edited = (root / (label+'.pptx') for label in ('keep', 'single', 'edited'))
group(keep, True)
group(single, False)
slide = read(single)
tile = selected(slide)
assert meta(tile).get('id') == '86' and tile.getparent().tag == P+'grpSp'
tile.find(P+'spPr/'+A+'xfrm').set('flipH', '1')
save(single, edited, slide)
reopened = read(edited)
assert selected(reopened).find(P+'spPr/'+A+'xfrm').attrib.pop('flipH') == '1'
assert E.tostring(reopened, method='c14n') == E.tostring(read(single), method='c14n')

# Keep the Impress full-file resave separate from a read-only reopening.
resave = root / 'resave'
resave.mkdir()
subprocess.run(['soffice', '-env:UserInstallation=' + (root / 'profile').as_uri(),
                '--headless', '--convert-to', 'pptx', '--outdir', resave, edited],
               check=True, timeout=120)
files = dict(original=source, keep=keep, single=single, edited=edited, saved=resave / edited.name)
report = dict(slide=part, selected=target, id_before_resave=86,
              single_slide_only_change=['keep', 'single', 'edited'],
              xml={key:inspect(deck) for key,deck in files.items()})
for key, deck in files.items():
    entry = render(deck, root / key, width=1280)
    assert len(entry['slides']) == 4
    report['renderer'] = entry['renderer']
    report['rasterizer'] = entry['rasterizer']
    report['xml'][key]['fonts'] = entry['fonts']
report['pixels'] = {a+'-'+b:differences(a,b)
                    for a,b in [('original','keep'),('original','single'),('single','edited'),('edited','saved')]}
with ZipFile(source) as z:
    size = E.fromstring(z.read('ppt/presentation.xml')).find(P+'sldSz')
    assert int(size.get('cx'))==1280*9525 and int(size.get('cy'))==720*9525
    report['original_parts'] = len(z.namelist())
report['target_box_px'] = [(math.floor if i<2 else math.ceil)(v/9525)
                           for i,v in enumerate(bounds(tile))]
assert sha256(source.read_bytes()).hexdigest() == digest
report['untested'] = ['PowerPoint editing', 'screen-reader output', 'live audience']
(root / 'evidence.json').write_text(json.dumps(report,indent=2)+'\n')
variants = report['xml']
assert sorted(variants['original']['child_alts'].values()) == [1, 2, 140]
assert variants['original']['child_alts'] == variants['keep']['child_alts']
for label in ('keep', 'single', 'edited'):
    entry = variants[label]
    assert entry['group_children'] == [143] and entry['group_alts'] == [alt]
    assert entry['picture_count'] == entry['distinct_picture_names'] == 143
    if label != 'keep':
        assert not entry['child_alts']
assert variants['edited']['flipped'] == [target]
changes = report['pixels']
assert changes['original-keep'] == changes['original-single'] == {}
assert list(changes['single-edited']) == [3]
x, y, r, b = report['target_box_px']
left, top, right, bottom = changes['single-edited'][3]['box']
assert left >= x - 1 and top >= y - 1 and right <= r + 1 and bottom <= b + 1
print('Group, child edit and scope verified. Full resave checked separately:')
print('Group description(s) after a full resave:', variants['saved']['group_alts'])
print('Edited pieces after a full resave:', variants['saved']['flipped'])
print(json.dumps(changes))
