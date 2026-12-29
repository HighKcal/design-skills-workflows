// No screen coordinates in a design. A snapshot stores only the twelve swatches.
// Inspecting another pane or room leaves both the past and the future intact.
function recipe({panels, palette}) {
  const original = panels.map(p => p.color)
  function initial(bench = false) {
    return {steps:[{colors:original, part:0}], at:0, part:0, bench}
  }
  function valid(data) {
    const member = (x,items) => Number.isInteger(x) && x >= 0 && x < items.length
    return data && Array.isArray(data.steps) && member(data.at,data.steps) &&
      data.steps.length <= 101 && member(data.part,panels) && typeof data.bench === 'boolean' &&
      data.steps.every(item => item && member(item.part,panels) &&
        Array.isArray(item.colors) && item.colors.length === panels.length &&
        item.colors.every(color => member(color,palette)))
  }
  function paint(state) {
    return state.steps[state.at].colors
  }
  function update(state,action,value) {
    const {at, part, steps} = state
    switch (action) {
      case 'bench':
        return state.bench === value ? state : {...state, bench:value}
      case 'choose':
        if (!panels[value] || value === part) return state
        return {...state, part:value}
      case 'prev':
      case 'next':
        return {...state, part:(part + panels.length + (action === 'prev' ? -1 : 1)) % panels.length}
      case 'undo':
        return at > 0 ? {...state, at:at-1, part:steps[at].part} : state
      case 'redo':
        return at+1 < steps.length ? {...state, at:at+1, part:steps[at+1].part} : state
      case 'reset':
      case 'apply': {
        const current=paint(state)
        const colors=action === 'reset' ? original : current.map((c,i)=>i === part ? value : c)
        if (current.every((c,i)=>colors[i] === c)) return state
        const next=[...steps.slice(0,at+1),{colors,part}].slice(-101)
        return {...state,steps:next,at:next.length-1}
      }
      default:
        throw Error('Unknown action')
    }
  }
  return {initial, valid, paint, update, original}
}
