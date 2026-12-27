// Resolve destinations once, before a journey starts. Replays never use historical views.
import { readFile, realpath, stat } from 'node:fs/promises'
import { basename, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root=fileURLToPath(new URL('../',import.meta.url))
export async function captureRoot(runUrl, args=process.argv.slice(2)) {
  if(!args.includes('--capture')) return undefined
  const dir=resolve(fileURLToPath(runUrl))
  const id=basename(dir)
  if(!/^\d{4,}$/.test(id) || dir!==resolve(root,'runs',id) || await realpath(dir)!==dir)
    throw Error('Expected a web experiment directory')
  const state=JSON.parse(await readFile(resolve(dir,'state.json'),'utf8'))
  if (state.id!==id) throw Error('Unexpected run id')
  if (args.includes('--replay')) {
    const name=args[args.indexOf('--replay')+1]
    if(state.stage!=='closed' || state.decision==='invalid' ||
      !new RegExp('^work/replays/'+id+'-[a-z0-9_-]{8}$').test(name)) throw Error('Use the replay command for a closed comparison')
    const replay=resolve(root,name)
    if (await realpath(replay)!==replay || !(await stat(replay)).isDirectory()) throw Error('Expected a new replay directory')
    return replay
  }
  if(state.stage!=='making') throw Error('Historical views are locked. Use python3 -m research.replay '+id)
  return dir
}
