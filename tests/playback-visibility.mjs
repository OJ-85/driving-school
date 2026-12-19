import assert from 'node:assert/strict'

// Hit-test both ends, since a sticky video may cover only the first line.
export async function checkReadable(locator) {
  const box=await locator.evaluate(async el=>{
    await new Promise(requestAnimationFrame)
    const rect=el.getBoundingClientRect()
    const front=y=>el.contains(document.elementFromPoint(rect.left+rect.width/2,y))
    return {top:rect.top,bottom:rect.bottom,visible:front(rect.top+2) && front(rect.bottom-2)}
  })
  assert.ok(box.visible,locator+' obscured at '+box.top+'–'+box.bottom)
}

// Mirrors are painted into the WebGL canvas using coordinates from the DOM.
// Check the label boxes too, since translated text may wrap outside a mirror.
export async function checkPlayback(page,{sideView=false}={}) {
  await page.locator(sideView?'#gaze':'#mirrors').waitFor()
  const errors=await page.evaluate(sideView=>{
    const rect=selector=>document.querySelector(selector).getBoundingClientRect()
    const road=rect('#viewport > canvas'), mirrors=rect('#mirrors')
    const panel=rect('.instrument'), errors=[]
    if(road.height<100 || panel.height<=0 || panel.top<road.bottom-1)
      errors.push('Instruments cover the road or are missing')
    if(sideView && mirrors.width) errors.push('Mirrors visible during a side check')
    if(!sideView && ['left','top','width','height'].some(key=>Math.abs(road[key]-mirrors[key])>1))
      errors.push('Mirror coordinates differ from the recording')
    const overlays=[...document.querySelectorAll(sideView?'.location,#gaze':'.location,.mirror,.mirror span')]
    if(overlays.length!==(sideView?2:7)) errors.push('Missing cockpit labels')
    for(const [index,element] of overlays.entries()){
      const box=element.getBoundingClientRect()
      const name=element.id||element.parentElement.id+' '+element.tagName
      if(!box.width || box.left<road.left-1 || box.right>road.right+1 ||
        box.top<road.top-1 || box.bottom>road.bottom+1) errors.push(name+' outside the road')
      if(box.left<road.left+road.width*.6 && box.right>road.left+road.width*.4 &&
        box.top<road.top+road.height*.6 && box.bottom>road.top+road.height*.35)
        errors.push(name+' covers the road ahead')
      for(const other of overlays.slice(index+1)){
        const b=other.getBoundingClientRect()
        if(Math.min(box.right,b.right)-Math.max(box.left,b.left)>1 &&
           Math.min(box.bottom,b.bottom)-Math.max(box.top,b.top)>1)
          errors.push(name+' overlaps '+(other.id||other.parentElement.id))
      }
    }
    if(document.documentElement.scrollWidth>innerWidth) errors.push('Page scrolls sideways')
    return errors
  },sideView)
  assert.deepEqual(errors,[],JSON.stringify(page.viewportSize())+' '+errors.join(', '))
}
