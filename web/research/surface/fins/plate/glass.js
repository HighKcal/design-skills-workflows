// A static, local Canvas 2D study. Geometry is in model units, light in a square view.
const makeSunCatcher = (() => {
  const pi = Math.PI
  const unit = x => x<0 ? 0 : x>1 ? 1 : x
  const mix = (a,b,t) => a+(b-a)*t
  const curve = x => x*x*(3-2*x)
  const smooth = x => curve(unit(x))
  const bump = (x,r) => smooth(1-Math.abs(x)/r)
  const tint = color => {
    if (typeof color!=='string'||!/^#[a-f0-9]{6}$/i.test(color)) throw TypeError('A piece needs a six digit RGB colour')
    return [+('0x'+color.slice(1,3)),+('0x'+color.slice(3,5)),+('0x'+color.slice(5))]
  }
  function sequence(seed) {
    let q = seed
    return () => {
      q = Math.imul(1664525,q)+1013904223|0
      return (q>>>0) / 4294967296
    }
  }
  const rng=sequence(27431)
  const field=Float32Array.from({length:65536},()=>2*rng()-1)
  function wave(x,y) {
    const i=Math.floor(x), j=Math.floor(y)
    const l=i&255, r=(i+1)&255, a=(j&255)*256, b=((j+1)&255)*256
    const u=curve(x-i), v=curve(y-j)
    return mix(mix(field[a+l],field[a+r],u),mix(field[b+l],field[b+r],u),v)
  }
  function canvas(n) {
    const el=document.createElement('canvas')
    el.width=el.height=n
    return el.getContext('2d',{willReadFrequently:true})
  }
  function ellipse(x,y,u,v=u,a=0) {
    const path=new Path2D()
    path.ellipse(x,y,u,v,a,0,pi*2)
    return path
  }
  function transform(path,matrix) {
    const p=new Path2D()
    p.addPath(path,matrix)
    return p
  }

  // Each front or rear element has a real width, including the hanging links.
  function assemble(scene) {
    const back=[], front=[]
    const { rail, tilt=0, offset=0, eye }=scene
    const cx=rail?.x??scene.span/2, cy=rail?.y??scene.span/2
    const mat=new DOMMatrix().translate(offset+cx,cy).rotate(tilt*180/pi).translate(-cx,-cy)
    const xy=([x,y])=>({x:x*mat.a+y*mat.c+mat.e,y:x*mat.b+y*mat.d+mat.f})
    const panes=scene.panes.map((p,id)=>{
      const angle=(p.angle??0)*pi/180+tilt
      if (typeof p.id!=='string'||!p.id||!p.path||!Number.isFinite(angle)) throw TypeError('Invalid pane')
      tint(p.color)
      return {...p, index:id+1, path:transform(new Path2D(p.path),mat),
        cos:Math.cos(angle),sin:Math.sin(angle), phase:(''+p.id).split('').reduce((v,c)=>(v*37+c.charCodeAt(0))%50159,0)}
    })
    if (!panes.length||panes.length>250||new Set(panes.map(p=>p.id)).size!==panes.length)
      throw TypeError('Provide 1 to 250 distinctly named pieces')

    if (rail) {
      const { r, attach=.73, rise=.34, width=5.7 }=rail
      const x=cx+offset
      back.push({path:ellipse(x,cy,r),width,brass:1})
      for (const sign of [-1,1]) {
        const ax=x+sign*r*attach, ay=cy-r*Math.sqrt(1-attach*attach)
        const dx=-rise*sign, dy=-Math.sqrt(1-rise*rise)
        back.push({path:ellipse(ax+dx*8,ay+dy*8,6.5,8,sign*.36),width:3,brass:.9})
        back.push({path:ellipse(ax,ay,3.3),width:4.5,brass:.7})
        const odd=new Path2D(), even=new Path2D()
        for(let i=0; i<100&&ay+dy*(11+9*i)>-9; i++){
          const t=19+9*i
          const link=ellipse(ax+dx*t,ay+dy*t,i%2?2.85:1.22,6.2,-sign*.35)
          ;(i%2?odd:even).addPath(link)
        }
        back.push({path:even,width:2.25,brass:.85},{path:odd,width:1.8,brass:1})
      }
    }

    if (scene.seams) {
      const rim=new Path2D(), lead=new Path2D(), degree=new Map()
      const solder=[]
      for (const edge of scene.seams) {
        const border=edge.count===1
        const bucket=border?rim:lead
        if(!edge.c||!scene.points) bucket.addPath(transform(new Path2D(edge.path),mat))
        else {
          // The solder wanders slightly along the cut lines.
          const [x0,y0]=scene.points[edge.a], [x3,y3]=scene.points[edge.b]
          const [x1,y1,x2,y2]=edge.c
          const steps=Math.ceil((Math.hypot(x1-x0,y1-y0)+Math.hypot(x2-x1,y2-y1)+Math.hypot(x3-x2,y3-y2))/2)
          let distance
          for(let i=0;i<=steps;i++) {
            const t=i/steps, s=1-t
            const x=x0*s**3+3*x1*s*s*t+3*x2*s*t*t+x3*t**3
            const y=y0*s**3+3*y1*s*s*t+3*y2*s*t*t+y3*t**3
            const p=xy([x+.44*wave(.093*x,.086*y),y+.43*wave(.073*x,.097*y)])
            if(i) bucket.lineTo(p.x,p.y)
            else bucket.moveTo(p.x,p.y)
            if (border&&rail) {
              const d=Math.hypot(x-cx,y-cy)-rail.r
              if(distance*d<0&&Math.abs(d-distance)>.08) solder.push({...p,n:4})
              distance=d
            }
          }
        }
        for (const point of [edge.a,edge.b]) degree.set(point,(degree.get(point)||0)+1)
      }
      front.push({path:rim,width:scene.rim??6.7,brass:.28},{path:lead,width:scene.join??5.4,brass:.2})
      if (scene.points) {
        for (const [key,n] of degree) if(n>2||scene.pins?.includes(key)) {
          solder.push({...xy(scene.points[key]),n})
        }
      }
      const domes=q=>{
        const path=new Path2D()
        for (const {x,y,n} of solder) {
          path.addPath(ellipse(x,y,(3+n*.55)*q,(2.9+n*.35)*q,x*.1))
        }
        return path
      }
      front.push({domes,brass:.24})
    } else {
      const lead=new Path2D()
      for (const p of panes) lead.addPath(p.path)
      front.push({path:lead,width:scene.join??6.5,brass:.25})
    }
    const jewel=eye ? {...eye,...xy([eye.x,eye.y])} : null
    if (jewel) front.push({path:ellipse(jewel.x,jewel.y,jewel.r-2),width:5,brass:.55})
    return {span:scene.span,panes,back,front,jewel}
  }
  function simple(c,art,colors,backdrop) {
    c.fillStyle='#f9efdb'
    if (backdrop) c.fillRect(0,0,art.span,art.span)
    else c.clearRect(0,0,art.span,art.span)
    c.lineCap=c.lineJoin='round'
    c.strokeStyle='#392725'
    for (const {path,width} of art.back) {
      c.lineWidth=width
      c.stroke(path)
    }
    for (const p of art.panes) {
      c.fillStyle=Object.hasOwn(colors,p.id)?colors[p.id]:p.color
      c.fill(p.path)
    }
    for (const {path,width,domes} of art.front) {
      if(domes) {
        c.fillStyle=c.strokeStyle
        c.fill(domes(1))
      } else {
        c.lineWidth=width
        c.stroke(path)
      }
    }
    if (art.jewel) {
      const {x,y,r}=art.jewel
      c.fillStyle='#ffcc55'
      c.fill(ellipse(x,y,r-4))
      c.fillStyle='#2f201a'
      c.fill(ellipse(x-2,y-2,r*.6))
    }
  }

  // Alpha stores coverage, G the rounded ridge and B the metal blend.
  function mould(c,art) {
    const n=c.canvas.width, k=n/art.span
    c.scale(k,k)
    for (const p of art.panes) {
      c.fillStyle='rgb('+p.index+',0,0)'
      c.fill(p.path)
    }
    const pixels=c.getImageData(0,0,n,n).data
    const ids=new Uint8Array(n*n)
    for (let i=0;i<n*n;i++) ids[i]=pixels[i*4]
    c.clearRect(0,0,art.span,art.span)
    c.lineCap=c.lineJoin='round'
    function cast(parts) {
      for (let step=0; step<=10; step++) {
        const q=(10.5-step)/10.5
        for(const {path,width,brass,domes} of parts) {
          c.strokeStyle='rgb(255,'+Math.round(35+220*Math.sqrt(1-q*q))+','+Math.round(255*brass)+')'
          if (domes) {
            c.fillStyle=c.strokeStyle
            c.fill(domes(q))
          } else {
            c.lineWidth=width*q
            c.stroke(path)
          }
        }
      }
    }
    cast(art.back)
    c.globalCompositeOperation='destination-out'
    c.fillStyle='#000'
    for(const p of art.panes) c.fill(p.path)
    c.globalCompositeOperation='source-over'
    if (art.jewel) {
      const {x,y,r}=art.jewel
      c.fillStyle='#ff0044'
      c.fill(ellipse(x,y,r-2.5))
    }
    cast(art.front)
    const metal=c.getImageData(0,0,n,n)
    const {data}=metal, height=new Float32Array(n*n)
    for (let i=0;i<height.length;i++) {
      const a=data[4*i+3]
      height[i]=data[4*i+1]*a/65025
      if (a>245) ids[i]=0
    }
    return {ids,metal,height}
  }

  // Approximate inside distances in thirds of a pixel. Only the first few pixels
  // next to the raised foil contribute to the coloured rim.
  function bevel(ids,data,n) {
    const d=new Uint8Array(n*n)
    for(let i=0;i<d.length;i++) d[i]=data[i*4+3]>128?0:80
    for(let i=n+1;i<d.length-n-1;i++) if (ids[i]) {
      d[i]=Math.min(d[i],d[i-n-1]+4,d[i-n]+3,d[i-n+1]+4,d[i-1]+3)
    }
    for(let i=d.length-n-2;i>n;i--) if(ids[i]) {
      d[i]=Math.min(d[i],d[i+n-1]+4,d[i+n]+3,d[i+n+1]+4,d[i+1]+3)
    }
    return d
  }

  // Local reflected window and dark room, modulated by a rolled solder ridge.
  function polish(image,height,n,k) {
    const {data}=image, random=sequence(380)
    for(let i=0;i<height.length;i++) {
      const j=4*i
      if(!data[j+3]) continue
      const x=(i%n)/k, y=Math.floor(i/n)/k
      const u=wave(.15*x,.15*y), v=wave(.53*x,.51*y), w=wave(.04*x,.04*y)
      const nx=((height[i-1]||0)-(height[i+1]||0))*1.75*k+.105*u+.045*v
      const ny=((height[i-n]??height[i])-(height[i+n]??height[i]))*1.75*k+.08*v+.12*w
      const nz=1/Math.sqrt(nx*nx+ny*ny+1)
      const l=(-.51*nx-.79*ny+.27)*nz
      const flash=bump(.6*nx+.3*ny-.42,.38)*bump(l-.3,.31)
      const sky=.61+.26*wave(x*.032,y*.025)+.24*bump(x+.28*y-331,160)
      const spec=sky*(bump(l-.71,.15)*.88+bump(l-.48,.34)*.44)
        +bump(l+.67,.24)*.24+flash*.57+.29*bump(l-.52,.053)
      const grain=random()-.5
      const b=data[j+2]/255
      const tone=(.61+.39*height[i])*(.21*unit(l+.4)+spec)*(.93+.27*u+.21*grain)
      const dark=1+.19*v+.25*w+.23*grain
      const foil=unit(.75-.93*height[i])*unit(.39-l)*(.44+.25*u+.23*v)
      data[j]=(21+37*b)*dark+(205+42*b)*tone+foil*116
      data[j+1]=(19+14*b)*dark+(207-34*b)*tone+foil*57
      data[j+2]=(18+4*b)*dark+(202-77*b)*tone+foil*24
    }
  }
  // A small fused amber cabochon is fixed to the piece, independent of its tint.
  function eye(image,{x,y,r},n,k) {
    const radius=(r-3.7)*k, data=image.data
    for(let j=Math.max(0,Math.floor((y-r)*k));j<Math.min(n,(y+r)*k);j++) {
      for(let i=Math.max(0,Math.floor((x-r)*k));i<Math.min(n,(x+r)*k);i++) {
        const u=(i+.5-x*k)/radius, v=(j+.5-y*k)/radius
        const radial=Math.sqrt(u*u+v*v)
        if(radial>=1.03) continue
        const edge=smooth((1.03-radial)*radius)
        const lens=Math.hypot(u+.085,v+.065)
        const a=Math.atan2(v+.065,u+.085)
        const striae=wave(a*13,radial*6)*.19+wave(a*32,radial*5)*.22
        const iris=smooth((lens-.61)*23)
        const gold=(.2+.74*bump(radial-.77,.25)+.24*v+striae)*iris
        const accent=bump(radial-.89,.062)*unit(.36+v-.21*u)
        const dark=bump(lens-.45,.34)*unit(.58+v-.39*u)
        const ax=u-.34*v+.14, ay=v+.34*u+.51
        const sky=bump(ay,.29)*bump(ax,.69)
        const glint=bump(ay-.02,.151)*bump(ax+.067,.284)*(1-.66*bump(ax,.04))
        const flash=bump(ay+.05,.069)*bump(ax-.233,.064)
        const shine=sky*.38+glint+flash
        const p=(i+n*j)*4
        data[p]=mix(data[p],15+238*gold+21*dark+shine*261+accent*41,edge)
        data[p+1]=mix(data[p+1],12+134*gold+17*dark+shine*264+accent*59,edge)
        data[p+2]=mix(data[p+2],11+23*gold+24*dark+shine*271+accent*32,edge)
        data[p+3]=255
      }
    }
  }

  // The relief and the absorption are sampled in the coordinates of each cut.
  // Density, lighting and reflection remain fixed when a customer changes its hue.
  function scatter(buffer,n,x,y,flux) {
    const a=Math.floor(x), b=Math.floor(y), index=b*n+a
    if(a<0||b<0||a>=n-1||b>=n-1) return
    const u=x-a, v=y-b
    buffer[index]+=flux*(1-u)*(1-v)
    buffer[index+1]+=flux*u*(1-v)
    buffer[index+n]+=flux*(1-u)*v
    buffer[index+n+1]+=flux*u*v
  }
  // A few hammered pieces catch the window on the rims of irregular lenses.
  function lens(x,y) {
    const u=Math.floor(x), v=Math.floor(y)
    let near=4, other=4
    for(let row=v-1;row<=v+1;row++) {
      for(let col=u-1;col<=u+1;col++) {
        const i=(row&255)*256+(col&255)
        const dx=col+.5+.38*field[i]-x, dy=row+.5+.38*field[(i+652)&65535]-y
        const r=dx*dx+dy*dy
        if(r<near) {other=near;near=r}
        else if (r<other) other=r
      }
    }
    return 1-1.9*near-.11*bump(other-near,.08)
  }
  function optics(art,n,ids,bevels) {
    const k=n/art.span, sheets=[null,...art.panes]
    const depth=new Float32Array(n*n), relief=new Float32Array(n*n)
    for(let i=0;i<ids.length;i++) {
      const p=sheets[ids[i]]
      if(!p) continue
      const x=(i%n)/k, y=Math.floor(i/n)/k
      const a=x*p.cos+y*p.sin+p.phase*.13, b=y*p.cos-x*p.sin+p.phase*.48
      const broad=wave((a+.31*b)*.011,(b-.31*a)*.015)
      const flow=wave((a-.21*b)*.019,(b+.21*a)*.029)
      const curl=wave((a+.47*b)*.04,(b-.47*a)*.059)
      const v=b+14*broad+8*flow+3*curl
      const u=a+10*flow+1.65*curl
      const coarse=wave((u-.3*v)*.026,(v+.3*u)*.052)
      const grain=wave((u+.4*v)*.066,(v-.52*u)*.097)
      const fine=wave((u-.68*v)*.185,(v+.68*u)*.222)
      const vein=wave(u*.018,v*.112)
      const layer=.31*coarse+.28*flow+.32*broad+.045*fine+.083*grain
      const base=1.4*coarse+.34*grain+.043*fine
      if(p.grain===1) {
        const ray=wave(u*.028,v*.263)
        const rib=wave((u-.03*v)*.008,(v+.03*u)*.185)
        depth[i]=1+layer+.37*vein+.18*ray+.06*rib
        relief[i]=.65*base+.51*vein+.12*rib+.023*ray
      } else if(p.grain===2) {
        const dent=lens((a-.3*b+flow*3)*.083,(b+.3*a+curl)*.083)
        depth[i]=1+layer+.12*vein-.16*(dent-.55)
        relief[i]=base*.52+dent*.89
      } else {
        depth[i]=.98+layer+.12*vein
        relief[i]=base+.21*vein
      }
    }
    const focus=new Float32Array(n*n)
    for(let i=0;i<ids.length;i++) if (ids[i]) {
      const x=i%n, y=Math.floor(i/n)
      const dx=k*(relief[i+1]-relief[i-1]), dy=k*(relief[i+n]-relief[i-n])
      scatter(focus,n,x+.5-5.3*dx*k,y+.5-5.3*dy*k,1)
    }
    const grain=sequence(9701), paint=new Uint8ClampedArray(n*n*4)
    for(let i=0;i<ids.length;i++) {
      if(!ids[i]) continue
      const x=(i%n)/k, y=Math.floor(i/n)/k
      const nx=(relief[i+1]-relief[i-1])*k, ny=(relief[i+n]-relief[i-n])*k
      const lx=(bevels[i+1]-bevels[i-1])/6, ly=(bevels[i+n]-bevels[i-n])/6
      const cut=bevels[i]/(3*k)
      const edge=1-smooth((cut-.4)/4.3)
      const ridge=bump(cut-3.4,1.52)*unit(.14-lx*.56-ly*.82)
      const contact=bump(cut-2.5,4.5)*unit(lx*.4+ly*.6)
      const fold=.4*nx-.63*ny
      const caustic=Math.min(3.6,.5*focus[i]+.125*(focus[i+1]+focus[i-1]+focus[i+n]+focus[i-n]))-1
      const pane=x+nx*525, high=y+ny*462
      const window=pane+.28*high
      const strip=bump(window-278,81)+.49*bump(window-663,51)
      const shine=bump(fold-.19,.046)*bump(high-368,298)*bump(window-396,325)
      const glint=bump(window-324,22)*bump(high-314,247)*smooth((nx+.086)/.21)
      const reflection=bump(window-439,124)*bump(high-272,312)
      const step=x+.39*y+nx*169+ny*55+sheets[ids[i]].phase%39-20
      const veil=(.11*bump(step-329,41)+.51*bump(step-343,12))*bump(high-189,256)
      const flank=(.11*bump(step-775,51)+.31*bump(step-767,15))*bump(high-398,348)
      const pin=bump(.35*nx-.91*ny-.116,.058)*bump(high-268,162)*bump(window-529,469)
      const shade=smooth((x+.5*y-217+nx*175+ny*112)/103)
      const ambient=.12*bump(x+.21*y+95*ny-464,190)
      const dither=grain()-.5
      const density=depth[i]+.62*edge+.62*fold-.18*caustic
      const light=.897+.17*fold+.04*dither-.46*edge-.19*contact+.14*ridge+.177*caustic
        -.273*unit((density-1.09)*1.35)+ambient-.155*(1-shade)+.059*shade
      const surface=.014+.16*strip+.64*shine+.41*glint+.06*unit((caustic-1)*.92)
        +.071*unit(-ny+.5*nx)+ridge*.48+.012*dither+.036*reflection+veil+flank+.46*pin
      const j=i*4
      paint[j]=density*121
      paint[j+1]=light*220
      paint[j+2]=surface*255
      paint[j+3]=255
    }
    return {paint,relief}
  }
  function streaks(c,art,ids,n,k) {
    c.save()
    c.setTransform(k,0,0,k,0,0)
    const rng=sequence(8627721)
    for (let i=0;i<525;i++){
      const x=art.span*rng(), y=art.span*rng(), u=rng(), v=rng()
      const p=art.panes[ids[Math.floor(x*k)+n*Math.floor(y*k)]-1]
      if (!p) continue
      const r=.39+Math.pow(u,7)*2.17, h=r*(.36+.43*v)
      const a=Math.atan2(p.sin,p.cos)+v*.51
      c.save()
      c.translate(x,y)
      c.rotate(a)
      c.fillStyle='#4d291929'
      c.fill(ellipse(0,0,r,h))
      c.strokeStyle='#fffde78c'
      c.lineWidth=Math.min(.78,r*.63)
      c.beginPath()
      c.ellipse(0,0,r,h,0,0,pi*.74)
      c.stroke()
      c.restore()
    }
    c.restore()
  }

  // The optical depth curve is fixed. Recolouring touches only changed cuts.
  const density=Float64Array.from({length:256},(_,d)=>.21+.79*Math.pow(d/121,1.47))
  function indexPixels(panes,ids,n) {
    const marks=Array.from({length:panes.length+1},()=>({total:0,lo:n*n,hi:0}))
    for(let i=0;i<ids.length;i++) if(ids[i]) {
      const p=marks[ids[i]]
      p.total++
      if(i<p.lo) p.lo=i
      p.hi=i
    }
    for(const p of marks) p.offsets=new Uint32Array(p.total)
    for(let i=ids.length-1;i>=0;i--) if(ids[i]) {
      const p=marks[ids[i]]
      p.offsets[--p.total]=i*4
    }
    return marks
  }
  function dyeBath(panes,marks,paint,n) {
    const table=new Uint8ClampedArray((panes.length+1)*256*3)
    const glass=canvas(n), film=glass.createImageData(n,n), data=film.data
    return { table, canvas:glass.canvas, update(colors) {
      let top=n, bottom=0
      for (const p of panes) {
        const color=Object.hasOwn(colors,p.id)?colors[p.id]:p.color
        const mark=marks[p.index]
        if(color===mark.color) continue
        mark.color=color
        const rgb=tint(color), base=p.index*768
        for(let d=0;d<256;d++) {
          for(let ch=0;ch<3;ch++) table[base+d*3+ch]=255*Math.pow(rgb[ch]/255,density[d])
        }
        for(let k=0;k<mark.offsets.length;k++) {
          const j=mark.offsets[k], t=base+paint[j]*3
          const sheen=paint[j+2]
          const through=(1-sheen/255)*paint[j+1]/220
          data[j]=table[t]*through+sheen
          data[j+1]=table[t+1]*through+sheen*.995
          data[j+2]=table[t+2]*through+sheen*.968
          data[j+3]=255
        }
        top=Math.min(top,Math.floor(mark.lo/n))
        bottom=Math.max(bottom,Math.floor(mark.hi/n)+1)
      }
      if (bottom>top) glass.putImageData(film,0,0,0,top,n,bottom-top)
    }}
  }

  // Slant of the window and very soft out-of-focus branches on the plaster.
  function branchShadows(n) {
    const c=canvas(n), grow=sequence(8671)
    c.scale(n/800,n/800)
    c.fillStyle=c.strokeStyle='#000'
    function twig(x,y,angle,length,breadth,nodes) {
      c.save()
      c.translate(x,y)
      c.rotate(angle)
      c.lineWidth=3.4
      c.beginPath()
      c.moveTo(0,0)
      c.bezierCurveTo(length*.38,-25,length*.8,-15,length,0)
      c.stroke()
      for(let i=1;i<=nodes;i++) {
        const side=i%2?1:-1
        const l=breadth*(.47+.58*grow()), w=l*(.135+.098*grow())
        c.save()
        c.translate(i/(nodes+1)*length,-12+7*grow())
        c.rotate((.45+.7*grow())*side)
        c.beginPath()
        c.moveTo(0,0)
        c.bezierCurveTo(.26*l,-w,.64*l,-1.68*w,l,0)
        c.bezierCurveTo(.65*l,w,.35*l,w,0,0)
        c.fill()
        c.restore()
      }
      c.restore()
    }
    twig(-92,354,-1.16,316,116,6)
    twig(-61,176,-.54,242,126,5)
    twig(885,439,1.89,355,135,7)
    twig(864,755,2.78,256,130,4)
    const data=c.getImageData(0,0,n,n).data, shade=new Float32Array(n*n)
    for(let i=0;i<n*n;i++) shade[i]=data[4*i+3]/255
    return soften(soften(soften(shade,n,1),n,1),n,1)
  }
  function wall(n,span) {
    const c=canvas(n), pixels=c.createImageData(n,n)
    const {data}=pixels
    const grain=sequence(11709), m=128, tree=branchShadows(m)
    const k=n/span
    for(let y=0,i=0;y<n;y++) {
      const v=y/k, b=y*(m-1)/n, row=Math.floor(b)
      for(let x=0;x<n;x++,i+=4){
        const u=x/k, a=x*(m-1)/n, col=Math.floor(a), j=row*m+col
        const leaf=mix(mix(tree[j],tree[j+1],a-col),mix(tree[j+m],tree[j+m+1],a-col),b-row)
        const dust=grain()+grain()-1
        const cloud=wave(u*.006,v*.006)
        const grit=wave(u*.168,v*.197)
        const line=u+.54*v+cloud*2
        const angle=smooth((line-167)/89)*smooth((1089-line)/71)
        const gleam=bump(line-511,470)
        const tissue=5.5*dust+3.3*grit+3.3*cloud
        const shade=(1-angle)*.28+leaf*.33
        data[i]=244+tissue+gleam*9-shade*127
        data[i+1]=230+tissue+gleam*12-shade*109
        data[i+2]=205+tissue+gleam*18-shade*83
        data[i+3]=255
      }
    }
    c.putImageData(pixels,0,0)
    return c.canvas
  }
  // Integrate each cut's projected light once. Subsequent tint changes only
  // recombine the few cuts which actually illuminate a pixel of the wall.
  function soften(src,n,r,aux=new Float32Array(n*n),dst=new Float32Array(n*n)) {
    for(let y=0;y<n;y++){
      let sum=0
      for(let x=-r,i=y*n;x<n;x++){
        if(x+r<n) sum+=src[i+x+r]
        if(x-r>0) sum-=src[i+x-r-1]
        if(x>=0) aux[i+x]=sum/(2*r+1)
      }
    }
    for(let x=0;x<n;x++){
      let sum=0
      for(let y=-r;y<n;y++){
        if(y+r<n) sum+=aux[(y+r)*n+x]
        if(y-r>0) sum-=aux[(y-r-1)*n+x]
        if(y>=0) dst[y*n+x]=sum/(2*r+1)
      }
    }
    return dst
  }
  function makeProjection(art,paper,n,ids,marks,relief,metal) {
    const sheets=art.panes.length
    const m=Math.min(320,Math.floor(Math.sqrt(3200000/(sheets+1))))
    const k=n/art.span, s=m/art.span
    const shadow=new Float32Array(m*m), flux=(m/n)**2
    for(let i=0;i<ids.length;i++) {
      const coverage=metal[i*4+3]/255, id=ids[i]
      if (!id&&!coverage) continue
      const x=(i%n)/k, y=Math.floor(i/n)/k
      const a=(x+44-.026*y)*s, b=(y+59+.015*x)*s
      const reach=smooth(y/87)
      scatter(shadow,m,a,b,flux*(id?1:coverage)*reach)
    }
    const near=soften(soften(shadow,m,1),m,1), far=soften(near,m,6)
    const light=canvas(m), sample=light.createImageData(m,m), data=sample.data
    // Four scratch planes serve the whole set of cuts.
    const rays=new Float32Array(m*m), pass=new Float32Array(m*m)
    const diffuse=new Float32Array(m*m), mild=new Float32Array(m*m)
    const support=[]
    for(let id=1;id<=sheets;id++) {
      rays.fill(0)
      const offsets=marks[id].offsets
      for(let j=0;j<offsets.length;j++) {
        const i=offsets[j]/4, coverage=metal[i*4+3]/255
        const x=(i%n)/k, y=Math.floor(i/n)/k
        const a=(x+44-.026*y)*s, b=(y+59+.015*x)*s
        const dx=(relief[i+1]-relief[i-1])*k,dy=(relief[i+n]-relief[i-n])*k
        scatter(rays,m,a-dx*32*s,b-dy*32*s,flux*(1-coverage)*smooth(y/87))
      }
      soften(rays,m,4,pass,diffuse)
      soften(rays,m,1,pass,mild)
      const cells=[], watts=[]
      for(let i=0;i<rays.length;i++) {
        const gain=.66*diffuse[i]+.24*mild[i]+.1*rays[i]
        if(gain>.0001) {cells.push(i*4);watts.push(gain)}
      }
      support.push({cells:new Uint32Array(cells),watts:new Float32Array(watts)})
    }
    for(let i=0;i<m*m;i++) {
      const x=i%m+Math.round(26*s), y=Math.floor(i/m)+Math.round(35*s)
      const soft=x<m&&y<m?far[y*m+x]:0
      data[4*i+3]=255*(.145*near[i]+.19*far[i]+.058*soft)
    }
    light.putImageData(sample,0,0)
    const background=paper.getContext('2d')
    background.drawImage(light.canvas,0,0,n,n)
    const sum=new Float32Array(m*m*4)
    return function project(c,tints) {
      sum.fill(0)
      for(let id=1;id<=sheets;id++){
        const {cells,watts}=support[id-1], j=(id*256+121)*3
        const r=tints[j],g=tints[j+1],b=tints[j+2]
        for(let p=0;p<cells.length;p++){
          const cell=cells[p], watt=watts[p]
          sum[cell]+=watt*r
          sum[cell+1]+=watt*g
          sum[cell+2]+=watt*b
        }
      }
      for(let i=0;i<data.length;i+=4){
        data[i]=.355*sum[i]
        data[i+1]=.347*sum[i+1]
        data[i+2]=.336*sum[i+2]
        data[i+3]=255
      }
      light.putImageData(sample,0,0)
      c.drawImage(paper,0,0)
      c.globalCompositeOperation='lighter'
      c.drawImage(light.canvas,0,0,n,n)
      c.globalCompositeOperation='source-over'
    }
  }
  // paint() returns one reusable canvas. Supply a complete set of overrides.
  // piece() accepts fractions of that square and returns null on hardware or air.
  return function makeSunCatcher(input,{resolution=960,flat=false,backdrop=true}={}) {
    const scene={span:800,...input}
    if (!Number.isFinite(scene.span)||scene.span<=0||!Array.isArray(scene.panes))
      throw TypeError('Provide a square model and an array of pieces')
    if (!Number.isInteger(resolution)||resolution<280||resolution>1536)
      throw RangeError('Choose a working resolution between 280 and 1536')
    const art=assemble(scene), n=resolution, k=n/art.span
    const c=canvas(n), layer=canvas(n)
    const {ids,metal,height}=mould(layer,art)
    const known=new Set(art.panes.map(p=>p.id))
    function piece(x,y) {
      if(!Number.isFinite(x)||!Number.isFinite(y)||!(x>=0&&x<1&&y>=0&&y<1)) return null
      const id=ids[Math.floor(x*n)+Math.floor(y*n)*n]
      return art.panes[id-1]?.id??null
    }
    function checked(colors) {
      for (const [key,color] of Object.entries(colors)) {
        if (!known.has(key)) throw RangeError('Unknown piece '+key)
        tint(color)
      }
    }
    if(flat) {
      c.scale(k,k)
      return {piece,paint(colors={}) {
        checked(colors)
        simple(c,art,colors,backdrop)
        return c.canvas
      }}
    }
    const {paint,relief}=optics(art,n,ids,bevel(ids,metal.data,n))
    polish(metal,height,n,k)
    if(art.jewel) eye(metal,art.jewel,n,k)
    layer.putImageData(metal,0,0)
    streaks(layer,art,ids,n,k)
    const marks=indexPixels(art.panes,ids,n)
    const dyes=dyeBath(art.panes,marks,paint,n)
    const project=backdrop ? makeProjection(art,wall(n,art.span),n,ids,marks,relief,metal.data) : null
    return {piece,paint(colors={}) {
      checked(colors)
      dyes.update(colors)
      if (project) project(c,dyes.table)
      else c.clearRect(0,0,n,n)
      c.drawImage(dyes.canvas,0,0)
      c.drawImage(layer.canvas,0,0)
      return c.canvas
    }}
  }
})()
