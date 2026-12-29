import test from 'node:test'
import assert from 'node:assert/strict'
import {settle,visit,withBrowser} from '../research/browser.mjs'
import {visitFile} from '../research/local-file.mjs'
import {plate,landmarks,locate,lookup,probe,report} from '../research/surface/refraction.mjs'

test('require a unique reading on an opaque patch',()=>{
  const navy=[19,51,84,255], blue=[24,70,123,255]
  assert.equal(lookup(navy,[navy,blue]),0)
  assert.equal(lookup(blue,[navy,blue]),1)
  assert.equal(lookup(navy,[navy,navy]),null)
  assert.equal(lookup(navy,[blue]),null)
  assert.throws(()=>lookup([19,51,84,0],[navy]))
})

// Fill each cut alone, before any metal can hide an overlap. Check
// intersections separately because small crossings can miss the raster.
function inspectShape() {
  const shapes=Goldfish.panes, nodes=Goldfish.points
  const overlaps={}, coincident=[], crossings=[]
  const c=document.createElement('canvas'), n=1600
  c.width=c.height=n
  const ctx=c.getContext('2d',{willReadFrequently:true}), id=new Uint8Array(n*n)
  ctx.scale(n/800,n/800)
  const area={}
  shapes.forEach((pane,index)=>{
    ctx.clearRect(0,0,800,800)
    ctx.fill(new Path2D(pane.path))
    let count=0
    const pixels=ctx.getImageData(0,0,n,n).data
    for(let i=0;i<id.length;i++){
      if(pixels[4*i+3]<240) continue
      if(id[i]){
        const key=shapes[id[i]-1].id+' / '+pane.id
        overlaps[key]=(overlaps[key]||0)+.25
      }
      id[i]=index+1
      count++
    }
    area[pane.id]=count*.25
  })
  for(const a of Object.keys(nodes))for(const b of Object.keys(nodes)){
    if(a<b&&nodes[a][0]===nodes[b][0]&&nodes[a][1]===nodes[b][1]) coincident.push([a,b])
  }
  // Flatten the curves for a separate check of thin crossings that a raster can miss.
  const segments=[]
  for(const {a,b,c:[u,v,U,V]} of Goldfish.seams) {
    const [x,y]=nodes[a], [X,Y]=nodes[b]
    let p=[x,y]
    for(let i=1;i<=48;i++){
      const t=i/48, s=1-t
      const q=[x*s**3+3*u*s*s*t+3*U*s*t*t+X*t**3, y*s**3+3*v*s*s*t+3*V*s*t*t+Y*t**3]
      segments.push({p,q,name:a+'-'+b})
      p=q
    }
  }
  function orient(a,b,c) { return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]) }
  for(let i=0;i<segments.length;i++) {
    const {p:a,q:b,name}=segments[i]
    for(let j=0;j<i;j++) {
      const {p:c,q:d,name:other}=segments[j]
      if (orient(a,b,c)*orient(a,b,d)<-1e-8 && orient(c,d,a)*orient(c,d,b)<-1e-8) crossings.push([name,other])
    }
  }
  return {cuts:shapes.length,nodes:Object.keys(nodes).length,edges:Goldfish.seams.length,
    overlaps,coincident,crossings,area}
}

test('the 28 original pieces have no detected overlaps or crossings',()=>
  withBrowser('chromium',b=>visitFile(b,plate,{width:700,height:700},async(page,issues)=>{
    const {cuts,nodes,edges,overlaps,coincident,crossings,area}=await page.evaluate(inspectShape)
    assert.deepEqual([cuts,nodes,edges],[28,49,76])
    assert.deepEqual([overlaps,coincident,crossings],[{},[],[]])
    assert.deepEqual(Object.keys(area),Object.keys(landmarks))
    assert.ok(Object.values(area).every(size=>size>0))
    assert.deepEqual(issues,[])
  })))

for(const engine of ['chromium','firefox','webkit']){
  test(engine+' • replace the fin in the URL and change the scale without losing its hue',()=>
    withBrowser(engine,b=>visitFile(b,plate,{width:700,height:700},async(page,issues)=>{
      const colors=()=>page.evaluate(points=>{
        const g=preview.getContext('2d')
        return Object.entries(points).map(([id,[x,y]])=>{
          const k=preview.width/700
          return [id,...g.getImageData(Math.floor((x+.5)*k),Math.floor((y+.5)*k),1,1).data]
        })
      },landmarks)
      const before=await colors()
      const base=page.url()
      await page.goto(base+'?ribbon=dc3e35')
      await settle(page)
      const red=await colors()
      assert.deepEqual(red.filter((v,i)=>v.some((p,j)=>p!==before[i][j])).map(v=>v[0]),['ribbon'])
      await page.setViewportSize({width:280,height:390})
      await settle(page)
      const small=await locate(page,280)
      const side=id=>small.find(q=>q.id===id).side
      assert.ok(side('breast')<side('ribbon'))
      const compact=await colors()
      await page.setViewportSize({width:700,height:700})
      await settle(page)
      assert.deepEqual(await colors(),red)
      await page.goto(base+'?view=flat&ribbon=dc3e35')
      await page.setViewportSize({width:280,height:390})
      await settle(page)
      const flat=await colors()
      assert.deepEqual(flat.find(r=>r[0]==='ribbon'),['ribbon',220,62,53,255])
      assert.notDeepEqual(compact.find(r=>r[0]==='ribbon'),['ribbon',220,62,53,255])
      assert.deepEqual(issues,[])
    })))

  test(engine+' • compare mixed colours with the two references and the full set',()=>
    withBrowser(engine,b=>visit(b,plate,{width:280,height:280},async(page,issues)=>{
      const glass=report(await probe(page,false,280))
      const flat=report(await probe(page,true,280))
      for(const d of [glass,flat]){
        assert.equal(d.n,280)
        assert.equal(d.all,336)
        assert.equal(d.matches,d.all)
        assert.equal(d.wrong,0)
        assert.ok(d.equalPatch<=d.equalSum && d.equalSum<=d.collisions)
      }
      assert.equal(flat.undecided+flat.rawWrong+flat.collisions,0)
      assert.ok(glass.undecided>0 && glass.rawWrong>0 && glass.collisions>glass.equalSum)
      assert.deepEqual(issues,[])
    })))
}
