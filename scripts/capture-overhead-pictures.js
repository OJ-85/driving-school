// Run with playwright-cli against npm run dev. Use the same reconstructed states and camera as replay.
async root => {
  const clips = [
    ['suojatie-pakettiauto-1',139,241],
    ['lehmustie-oikea-1',155,334],
    ['lehmustie-vasen-1',232,465],
    ['puistoympyra-tulo',110,233],
    ['ratatie-vaunut',562,765],
    ['pihlajakatu-kavennus',274,470],
    ['koivukatu-ambulanssi',176,260],
    ['asemakatu-vetoketju',275,573],
    ['pihlajapiha-askel',815,947],
  ]
  const ctx=await root.context().browser().newContext({viewport:{width:800,height:600},deviceScaleFactor:1})
  try {
    const page=await ctx.newPage()
    const url=await root.evaluate(()=>new URL('/theory-capture',location.href).href)
    await page.route(url, route=>route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><style>body{margin:0}canvas{display:block;width:800px;height:600px}</style><canvas></canvas><div id="mirrors" hidden></div><div id="gaze" hidden></div>'}))
    await page.goto(url)
    await page.evaluate(async ()=>{
      const {createStreet}=await import('/src/view/street.ts')
      const {hazardClips,clipFrames}=await import('/src/learning/hazard-clips.ts')
      const {prepareCollisions}=await import('/src/sim/collisions.ts')
      await prepareCollisions()
      const render=createStreet(document.querySelector('canvas'),()=>false)
      window.captureClip=id=>{
        const clip=hazardClips.find(entry=>entry.id===id)
        const frames=clipFrames(clip)
        window.paintFrame=tick=>{
          const state=frames[tick-clip.start]
          if(!state || state.tick!==tick) throw Error('Missing frame '+id+' '+tick)
          render(state,'above','paused',clip.version)
        }
      }
    })
    for(const [id,...ticks] of clips){
      // Keep the full approach for long vehicles and oncoming traffic. Bring smaller road users closer.
      const close=['suojatie-pakettiauto-1','lehmustie-oikea-1','pihlajapiha-askel'].includes(id)
      const width=close ? 1440 : 800, height=close ? 1080 : 600
      await page.setViewportSize({width,height})
      await page.locator('canvas').evaluate((node,{width,height})=>{
        node.style.width=width+'px'
        node.style.height=height+'px'
      },{width,height})
      await page.evaluate(id=>window.captureClip(id),id)
      for(const tick of ticks){
        await page.evaluate(tick=>window.paintFrame(tick),tick)
        await page.waitForLoadState('networkidle')
        await page.evaluate(tick=>window.paintFrame(tick),tick)
        const clip={x:(width-800)/2,y:(height-600)/2,width:800,height:600}
        await page.screenshot({clip,path:'test-results/kuva-ylhaalta-'+id+'-'+tick+'.png'})
      }
    }
    return clips.length*2
  } finally {await ctx.close()}
}
