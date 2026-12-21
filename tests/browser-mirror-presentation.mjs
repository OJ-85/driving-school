import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

// A monitor can see all three offscreen renders while the visible canvas
// still shows the road through the mirror frames. Compare the composited
// pixels with the finished WebGL frame on the same paused animation clock.
export default async function mirrorPresentation(page,base) {
  const {by,click,ready}=await replayBrowser(page)
  await page.goto(base+'?seed=fixed')
  await ready()
  await by('exercise').selectOption('koivula-school-zone')
  await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
  await click('primary')
  const results=[]
  for(const [width,height] of [[1280,800],[390,720],[1024,690]]) {
    await page.setViewportSize({width,height})
    const frames=await page.evaluate(async ()=>{
      const canvas=document.querySelector('.viewport > canvas')
      await new Promise(resolve=>{
        const observer=new ResizeObserver(()=>{observer.disconnect();resolve()})
        observer.observe(canvas)
      })
      window.advance()
      window.advance(6)
      const buffer=document.createElement('canvas')
      const context=buffer.getContext('2d')
      const box=canvas.getBoundingClientRect()
      const scale=canvas.width/box.width
      return [...document.querySelectorAll('#mirrors .mirror')].map(mirror=>{
        const rect=mirror.getBoundingClientRect()
        // Stay clear of borders, text and pixels on the edge of a scaled quad.
        const x=Math.ceil(rect.left+rect.width*.2),y=Math.ceil(rect.top+rect.height*.22)
        const w=buffer.width=Math.floor(rect.width*.6),h=buffer.height=Math.floor(rect.height*.56)
        context.drawImage(canvas,(x-box.left)*scale,(y-box.top)*scale,w*scale,h*scale,0,0,w,h)
        return {id:mirror.id,x,y,w,h,pixels:[...context.getImageData(0,0,w,h).data]}
      })
    })
    assert.equal(frames.length,3)
    const shot=await page.screenshot({scale:'css'})
    const samples=await page.evaluate(async ({data,frames})=>{
      const image=new Image()
      image.src='data:image/png;base64,'+data
      await image.decode()
      const out=document.createElement('canvas')
      out.width=image.width
      out.height=image.height
      const context=out.getContext('2d')
      context.drawImage(image,0,0)
      return frames.map(({id,x,y,w,h,pixels})=>{
        const visible=context.getImageData(x,y,w,h).data
        const error=pixels.reduce((sum,p,i)=>sum+Math.abs(p-visible[i]),0)/(w*h*3)
        return {id,error,colors:new Set(new Uint32Array(visible.buffer)).size}
      })
    },{data:shot.toString('base64'),frames})
    results.push({width,samples})
  }
  for(const {width,samples} of results) for(const {colors,error,id} of samples) {
    assert.ok(colors>4 && error<8,width+' '+id+' '+JSON.stringify(results))
  }
  return results.map(({width,samples})=>({width,error:samples.map(s=>s.error.toFixed(2))}))
}
