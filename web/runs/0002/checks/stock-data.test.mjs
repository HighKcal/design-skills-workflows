import assert from 'node:assert/strict'
import test from 'node:test'
import { withBrowser } from '../../../research/browser.mjs'
import { checkList } from './stock-data.mjs'

const id='BR-1111'
const stock=new Map([[id,{name:'Cotton',shade:'Carmine',place:'A2 / Shelf 3',dm:284,available:true}]])
test('accept the local shelf only, reject similar names and missing totals',async()=>{
  await withBrowser('chromium',async browser=>{
    const page=await browser.newPage()
    const render=async({shade='Carmine',shelf='A2 / Shelf 3',total='28.4 m',inline=false}={})=>{
      await page.setContent(`<!DOCTYPE html><html lang="en"><dialog open><header>1 roll ${total}</header>
        <section><h3>A2 / Shelf 3</h3></section>
        <section>${inline?'':'<h3>'+shelf+'</h3>'}<ul><li>
        <span class="roll-id">${id}</span><span class="name">Cotton</span>
        <span class="colour">${shade}</span><span class="quantity">28.4 m</span>
        ${inline?'<span class="location">'+shelf+'</span>':''}
        </li></ul></section></dialog></html>`)
    }
    for(const inline of [false,true]){
      await render({inline})
      await checkList(page,stock,[id])
      for(const error of [{shade:'Dark carmine'},{shelf:'A2 / Shelf 30'},{total:''}]){
        await render({inline,...error})
        const all=(await page.getByRole('dialog').innerText()).toLowerCase()
        assert.ok(['carmine','a2 / shelf 3','28.4 m'].every(term=>all.includes(term)))
        await assert.rejects(()=>checkList(page,stock,[id]),{name:'AssertionError'})
      }
    }
  })
})
