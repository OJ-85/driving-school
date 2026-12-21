// Deliver the same simulation ticks regardless of how quickly the browser
// renders. Eight ticks fit inside the game's 150 ms catch-up limit.
export async function clipClock(page) {
  await page.addInitScript(()=>{
    let time=0, queue=[]
    window.requestAnimationFrame=fn=>queue.push(fn)
    window.stepClip=ticks=>{
      for(let i=0;i<ticks;i+=8){
        time+=Math.min(8,ticks-i)*1000/60+.000001
        const batch=queue
        queue=[]
        batch.forEach(fn=>fn(time))
      }
    }
  })
  return ticks=>page.evaluate(n=>window.stepClip(n),ticks)
}
