// Read the labels on the table and marked totals instead of calling the site's solver.
export async function columns(page){
  return page.evaluate(()=>{
    const all=css=>Array.from(document.querySelectorAll(css))
    const word=el=>el.innerText.trim()
    const middle=el=>{const r=el.getBoundingClientRect();return (r.left+r.right)/2}
    const length=el=>el.getBoundingClientRect().height
    const cells=all('#sessions tr')
    const included=cells.filter(el=>el.querySelector('input').checked)
    const session=tr=>tr.querySelector('.session-name').firstChild.textContent.trim()
    const names=included.map(session)
    const duration=Number(word(document.querySelector('#lengths input:checked + span')).match(/\d+/)[0])
    const badges=[],bars=all('.graphic')
    const rows=all('th.slot').map((th,i)=>{
      const start=word(th.querySelector('.choice'))
      const end=word(th.querySelector('.end'))
      const total=Number(word(bars[i].querySelector('.total b')))
      const parts=Object.fromEntries(included.map(tr=>[session(tr),Number(tr.querySelectorAll('td')[i].firstChild.textContent)]))
      if(bars[i].querySelector('.winner'))badges.push(start)
      return {start,end,total,parts}
    })
    const best=all('.best-times span').map(word)
    const prompt=/pick at least one/i.test(word(document.querySelector('#recommendation')))
    const selected=word(document.querySelector('th.slot input:checked').closest('.choice'))
    const ticks=all('#plot .tick span').map(el=>Number(word(el)))
    const scale=length(document.querySelector('#plot'))/Math.max(...ticks)
    const columns=bars.map((bar,i)=>{
      const chunks=[...bar.querySelectorAll('.piece')]
      const entries=chunks.map(piece=>{
        const cls=[...piece.classList].find(value=>/^ink-/.test(value))
        const marker=document.querySelector('.swatch.'+cls)
        return [session(marker.closest('tr')),length(piece)]
      })
      return {time:rows[i].start,length:length(bar.querySelector('.stack')),
        offset:middle(bar)-middle(all('.slot')[i]),segments:Object.fromEntries(entries)}
    })
    return {duration,names,rows,best,prompt,selected,badges,drawing:{scale,columns}}
  })
}

export function choices(page){
  return {
    hit:target=>target.locator('xpath=ancestor-or-self::*[self::button or self::label][1]'),
    duration:d=>page.getByRole('radio',{name:d+' min',exact:true}),
    start:s=>page.getByRole('radio',{name:new RegExp('^'+s+' to ')}),
    include:name=>page.getByRole('checkbox',{name,exact:true}),
    copy:page.locator('#copy'),
    failure:page.locator('#notice')
  }
}

export async function ledger(page){
  return page.evaluate(()=>{
    const all=css=>Array.from(document.querySelectorAll(css))
    const word=el=>el.innerText.trim()
    const width=el=>el.getBoundingClientRect().width
    const middle=el=>{const r=el.getBoundingClientRect();return (r.left+r.right)/2}
    const session=tr=>tr.querySelector('.session>span').firstChild.textContent.trim()
    const included=all('#sessions tr').filter(tr=>tr.querySelector('input').checked)
    const names=included.map(session)
    const duration=Number(word(document.querySelector('#lengths input:checked + span')).match(/\d+/)[0])
    const headers=all('.start')
    const footers=all('#totals td')
    const rows=headers.map((th,i)=>{
      const start=word(th.querySelector('strong'))
      const end=word(th.querySelector('.finish'))
      const parts=Object.fromEntries(included.map(tr=>[session(tr),Number(word(tr.querySelectorAll('td')[i]))]))
      const total=Number(word(footers[i].querySelector('strong')))
      return {start,end,parts,total}
    })
    const best=rows.filter((_,i)=>width(footers[i].querySelector('.badge'))>0).map(r=>r.start)
    const prompt=/select at least one/i.test(word(document.querySelector('#note')))
    const selected=word(document.querySelector('.start input:checked').closest('label').querySelector('strong'))
    const bars=all('.bar')
    const columns=bars.map((bar,i)=>{
      const segments=Object.fromEntries([...bar.children].map(piece=>{
        const marker=document.querySelector('#sessions tr.'+piece.className)
        return [session(marker),width(piece)]
      }))
      return {time:rows[i].start,length:Object.values(segments).reduce((a,b)=>a+b,0),
        offset:middle(bar)-middle(headers[i]),segments}
    })
    // Longest possible stack for this brief is 45 minutes.
    const scale=width(bars[0])/45
    return {duration,names,rows,best,prompt,selected,drawing:names.length?{columns,scale}:null}
  })
}

export function tickets(page){
  return {
    duration:d=>page.getByRole('radio',{name:d+' min',exact:true}),
    start:s=>page.getByRole('radio',{name:new RegExp('^Start '+s)}),
    include:name=>page.getByRole('checkbox',{name:new RegExp('^'+name)}),
    copy:page.locator('#copy'),
    failure:page.locator('#feedback')
  }
}

export async function swatches(page,draw=true){
  return page.evaluate(draw=>{
    const all=css=>Array.from(document.querySelectorAll(css))
    const word=el=>el.innerText.trim()
    const width=el=>el.getBoundingClientRect().width
    const middle=el=>{const r=el.getBoundingClientRect();return (r.left+r.right)/2}
    const session=tr=>tr.querySelector('.name').firstChild.textContent.trim()
    const included=all('#sessions tr').filter(tr=>tr.querySelector('input').checked)
    const names=included.map(session)
    const duration=Number(word(document.querySelector('#lengths input:checked').closest('label')).match(/\d+/)[0])
    const headers=all('#times label')
    const footers=all('#totals td')
    const rows=headers.map((th,i)=>{
      const start=word(th.querySelector('b'))
      const end=word(th.querySelector('.end'))
      const parts=Object.fromEntries(included.map(tr=>[session(tr),Number(tr.querySelectorAll('.value')[i].firstChild.textContent)]))
      const total=Number(footers[i].querySelector('strong').firstChild.textContent)
      return {start,end,parts,total}
    })
    const best=word(document.querySelector('#best')).match(/\d\d:\d\d/g)??[]
    const badges=rows.filter((_,i)=>width(footers[i].querySelector('.flag'))>0).map(r=>r.start)
    const prompt=/choose at least one/i.test(word(document.querySelector('#best')))
    const selected=word(document.querySelector('#times input:checked').closest('label').querySelector('b'))
    // A browser history traversal can restore a checkbox while the old swatch is still painted.
    // Read the contradiction before trying to match marks by included session.
    if(!draw)return {duration,names,rows,best,badges,prompt,selected,drawing:null}
    const bars=all('.bar')
    const columns=bars.map((bar,i)=>{
      const segments=Object.fromEntries([...bar.children].map(piece=>{
        const color=el=>getComputedStyle(el).backgroundColor
        const match=included.filter(el=>color(el.querySelector('.box'))===color(piece))
        if(match.length!==1)throw Error('Check session color')
        return [session(match[0]),width(piece)]
      }))
      return {time:rows[i].start,length:Object.values(segments).reduce((a,b)=>a+b,0),
        offset:middle(bar)-middle(headers[i]),segments}
    })
    const scale=width(bars[0])/45
    return {duration,names,rows,best,badges,prompt,selected,drawing:names.length?{columns,scale}:null}
  },draw)
}

export function book(page){
  return {...tickets(page),hit:choices(page).hit,failure:page.locator('#message')}
}

export async function patterns(page){
  return page.evaluate(()=>{
    const all=css=>Array.from(document.querySelectorAll(css))
    const word=el=>el.innerText.trim()
    const height=el=>el.getBoundingClientRect().height
    const middle=el=>{const r=el.getBoundingClientRect();return (r.left+r.right)/2}
    const session=tr=>word(tr.querySelector('.info strong'))
    const included=all('#sessions tr').filter(tr=>tr.querySelector('input').checked)
    const names=included.map(session)
    const duration=Number(word(document.querySelector('#durations input:checked + span')).match(/\d+/)[0])
    const headers=all('.time')
    const plots=all('.plot')
    const rows=headers.map((th,i)=>{
      const start=word(th.querySelector('strong'))
      const end=word(th.querySelector('.finish'))
      const parts=Object.fromEntries(included.map(tr=>[session(tr),Number(tr.querySelectorAll('td')[i].firstChild.textContent)]))
      const total=Number(plots[i].querySelector('.number')?.firstChild.textContent)
      return {start,end,parts,total}
    })
    const best=rows.filter((_,i)=>height(plots[i].querySelector('.tip'))>0&&plots[i].querySelector('.low')?.getClientRects().length).map(r=>r.start)
    const prompt=/pick at least one/i.test(word(document.querySelector('.section-title')))
    const selected=word(document.querySelector('.time input:checked').closest('label').querySelector('strong'))
    const columns=plots.map((bar,i)=>{
      const segments=Object.fromEntries([...bar.querySelectorAll('.stack span')].map(piece=>{
        const marker=document.querySelector('.swatch.'+piece.className)
        return [session(marker.closest('tr')),height(piece)]
      }))
      return {time:rows[i].start,length:Object.values(segments).reduce((a,b)=>a+b,0),
        offset:middle(bar)-middle(headers[i]),segments}
    })
    const scale=height(document.querySelector('.track'))/Math.max(...all('.scale span').map(el=>Number(word(el))))
    return {duration,names,rows,best,prompt,selected,drawing:names.length?{columns,scale}:null}
  })
}

export function programme(page){
  return {...choices(page),include:tickets(page).include,failure:page.locator('#message')}
}
