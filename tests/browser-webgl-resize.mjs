import assert from 'node:assert/strict'

// A successful draw call (even a WebGL readPixels) can coexist with a blank
// screenshot. Sample the composited scene away from captions, borders and HUD.
async function scene(page,canvas,label) {
  await canvas.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  const shot=await canvas.screenshot()
  const sample=await page.evaluate(async data=>{
    const image=new Image()
    image.src='data:image/png;base64,'+data
    await image.decode()
    const out=document.createElement('canvas')
    out.width=80
    out.height=40
    const ctx=out.getContext('2d')
    const {width:w,height:h}=image
    ctx.drawImage(image,w*.2,h*.3,w*.6,h*.4,0,0,out.width,out.height)
    return Array.from(new Uint32Array(ctx.getImageData(0,0,out.width,out.height).data.buffer))
  },shot.toString('base64'))
  assert.ok(new Set(sample).size>100,label+' shows no scene')
  return sample
}

export default async function webglResize(page,base) {
  const field=id=>page.locator('#'+id)
  const click=id=>field(id).click()
  const road=page.locator('.viewport > canvas')
  const compact={width:390,height:720},wide={width:1280,height:900}
  await page.goto(base)
  await field('startup').waitFor({state:'hidden'})
  await click('free-mode')
  await field('free-destination').selectOption('0')
  await click('primary')
  await field('speed').waitFor()
  await page.setViewportSize(compact)
  await page.keyboard.down('ArrowUp')
  await page.waitForFunction(()=>Number(document.getElementById('speed').textContent)>2)
  await page.keyboard.up('ArrowUp')
  await scene(page,road,'Drive')
  await click('free-finish')
  await click('review')
  await field('timeline').waitFor()
  await page.setViewportSize(wide)
  await scene(page,road,'Replay')

  await page.reload()
  await field('startup').waitFor({state:'hidden'})
  await page.evaluate(()=>{Math.random=()=>.41})
  await click('open-theory')
  await field('theory-play').waitFor()
  await scene(page,road,'Practice')
  await page.setViewportSize(compact)
  const before=await scene(page,road,'Narrow practice')
  await click('theory-play')
  await page.waitForTimeout(600)
  const after=await scene(page,road,'Playing practice')
  const changed=after.filter((pixel,i)=>pixel!==before[i]).length
  assert.ok(changed>before.length*.05,'Video did not advance')
  await click('theory-leave')
  await page.setViewportSize(wide)
  if (!await field('tools-menu').evaluate(el=>el.open)) await click('tools-summary')
  await click('open-kamppi-map')
  await click('kamppi-view')
  const map=field('kamppi-3d')
  await page.waitForFunction(()=>Number(document.getElementById('kamppi-3d').dataset.calls)>0)
  for(const size of [compact,wide]) {
    await page.setViewportSize(size)
    await scene(page,map,'Map '+size.width)
    const {width,height}=await map.boundingBox()
    assert.ok(Math.abs(width*.75-height)<1,'Map should keep its 4:3 aspect ratio')
  }
  await click('kamppi-view')
  assert.equal(await map.isVisible(),false)
  await page.keyboard.press('Escape')
  await field('kamppi-map').waitFor({state:'hidden'})
  await click('open-theory-exam')
  await click('te-start')
  await field('te-jump').selectOption('65')
  await click('te-go')
  await field('theory-play').waitFor()
  await scene(page,road,'Exam')
  await click('theory-play')
  await page.setViewportSize(compact)
  await scene(page,road,'Narrow exam')
  return {drive:true,replay:true,practice:true,changed,exam:true,map:true}
}
