// Some authors used a group of toggle buttons, others a radio group.
export function distanceControl(page,id,side,distance){
  const button=id==='theatre2'&&side==='before'
  const name=new RegExp('^'+distance+'\\s*cm$')
  const target=page.getByRole(button?'button':'radio',{name})
  const hit=button?target:page.locator('label').filter({has:target})
  const pressed=async()=>button?(await target.getAttribute('aria-pressed'))==='true':target.isChecked()
  return {target,hit,pressed}
}
