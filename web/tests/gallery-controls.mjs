import assert from 'node:assert/strict'

export async function selectCase(page,key){
  const row=page.locator('[data-id="'+key+'"]')
  const toggle=page.locator('#case-menu')
  if(!await row.isVisible())await toggle.click()
  await row.click()
  if(await toggle.isVisible())assert.equal(await toggle.getAttribute('aria-expanded'),'false')
  return row
}
