import assert from 'node:assert/strict'

// Each live view consumes a zoom event once. A disposed view must leave the
// canvas alone, including after a later visit reuses the same DOM element.
async function zoomHandlers(canvas) {
  return canvas.evaluate(node=>{
    const event=new KeyboardEvent('keydown',{key:'+',cancelable:true})
    let handled=0
    event.preventDefault=()=>{handled++; KeyboardEvent.prototype.preventDefault.call(event)}
    node.dispatchEvent(event)
    return handled
  })
}

async function closeMap(dialog,reopen=false) {
  await dialog.evaluate((node,again)=>new Promise(resolve=>{
    node.addEventListener('close',()=>resolve(),{once:true})
    node.close()
    if(again) document.getElementById('open-'+node.id).click()
  }),reopen)
}

// Require a fresh render on wheel input instead of accepting the last frame
// that happened to be visible before the dialog closed.
async function zoomAndDraw(canvas) {
  const consumed=await canvas.evaluate(node=>{
    delete node.dataset.calls
    return !node.dispatchEvent(new WheelEvent('wheel',{deltaY:-90,cancelable:true}))
  })
  assert.equal(consumed,true)
  await canvas.waitFor()
}

export default async function mapLifetime(page,base) {
  await page.goto(base)
  await page.waitForFunction(()=>!document.documentElement.dataset.startup)
  const by=id=>page.locator('#'+id)
  const open=id=>by('open-'+id).evaluate(node=>node.click())
  const drawn=id=>page.waitForFunction(id=>Number(document.getElementById(id).dataset.calls)>0,id)
  const map=by('kamppi-map'),toggle=by('kamppi-view'),city=by('kamppi-3d')
  await open('kamppi-map')
  await toggle.waitFor()
  // Start loading, switch to the street map and ask for 3D again while
  // both requests are still waiting for the same dynamic imports.
  await toggle.evaluate(node=>{node.click();node.click();node.click()})
  await drawn('kamppi-3d')
  const switches=await zoomHandlers(city)
  await closeMap(map,true)
  assert.ok(await by('kamppi-drawing').isVisible())
  await toggle.click()
  await zoomAndDraw(city)
  await drawn('kamppi-3d')
  await closeMap(map)
  const closed=await zoomHandlers(city)
  assert.ok(await city.evaluate(node=>node.dispatchEvent(new WheelEvent('wheel',{deltaY:90,cancelable:true}))))
  const area=by('helsinki-view'),harbour=by('helsinki-3d')
  // Start a second visit while the street network is being imported.
  await area.evaluate(dialog=>{
    const button=document.getElementById('open-helsinki-view')
    button.click()
    dialog.close()
    button.click()
  })
  await drawn('helsinki-3d')
  assert.equal(await zoomHandlers(harbour),1)
  // Change the area twice while the first change is still loading. Only the last one may draw.
  await by('helsinki-area').evaluate(node=>{
    for(const id of ['keha-i','lansisatama']) { node.value=id; node.dispatchEvent(new Event('change')) }
  })
  await page.locator('#helsinki-street:not([disabled])').waitFor()
  await drawn('helsinki-3d')
  assert.equal(await by('helsinki-street').inputValue(),'Tyynenmerenkatu')
  assert.equal(await zoomHandlers(harbour),1)
  await by('helsinki-street').selectOption('Lauttasaaren silta')
  await closeMap(area,true)
  const reopened=await harbour.isVisible()
  await zoomAndDraw(harbour)
  await drawn('helsinki-3d')
  assert.equal(await by('helsinki-street').inputValue(),'Lauttasaaren silta')
  await closeMap(area)
  await open('helsinki-view')
  await drawn('helsinki-3d')
  const visits=await zoomHandlers(harbour)
  await closeMap(area)
  const result={switches,closed,reopened,visits,afterClose:await zoomHandlers(harbour)}
  assert.deepEqual(result,{switches:1,closed:0,reopened:true,visits:1,afterClose:0},JSON.stringify(result))
  return result
}
