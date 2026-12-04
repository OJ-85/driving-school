// Run with playwright-cli against the Vite development server. Replay one continuous drive
// so the road geometry, traffic, mirrors and instruments all refer to the same physics tick.
async root => {
  const language = await root.evaluate(() => ['#sv','#en'].includes(location.hash) ? location.hash.slice(1) : 'fi')
  const context = await root.context().browser().newContext({viewport:{width:1280,height:840},deviceScaleFactor:1})
  try {
    const page = await context.newPage()
    await page.goto(root.url())
    if(language !== 'fi'){
      await page.locator('#open-settings').click()
      await page.locator('#settings-language').selectOption(language)
      await page.locator('#settings form[method="dialog"] button').click()
    }
    const shots = await page.evaluate(async () => {
      const {ruralRoad,ruralTour,ruralTraffic,startRuralTour,stepRuralTour} = await import('/src/sim/rural-tour.ts')
      const {newRecording} = await import('/src/sim/replay.ts')
      const {driveReport,packReplay} = await import('/src/learning/history.ts')
      const {saveDrive} = await import('/src/learning/progress.ts')
      const route = ruralTour.scenarios.standard
      const record = newRecording(ruralTour.seed,route.id)
      let state = startRuralTour(record.seed)
      const road = ruralRoad(state), shots = []
      const positions = [[310,'curve-entry'],[710,'right-bend'],[1930,'left-bend'],
        [5275,'village-ahead'],[5341,'village-sign'],[5365,'inside-village'],
        [6808,'village-50'],[6840,'after-50'],[8308,'village-exit'],[8350,'open-road']]
      const meeting = [[55,'meeting-ahead'],[13,'meeting-close'],[-8,'meeting-past']]
      while(state.outcome==='driving'){
        if(state.tick>60000) throw Error('Capture drive failed to reach the village')
        const d=state.distance, look=18, point=road.pose(d+look,ruralTour.spawn.x)
        const relative=(point.x-state.x)*Math.cos(state.heading)+(point.z-state.z)*Math.sin(state.heading)
        const steer=d>8400 ? 1 : Math.atan(2*2.65*relative/(look*look))/.52
        const current=road.sections[road.sectionAt(d+2.2)], ahead=road.sections[road.sectionAt(d+60)]
        const target=Math.min(current.limit,ahead.limit)-3, kmh=state.speed*3.6
        const input={look:0,steer:Math.round(steer*1000)/1000,gas:kmh<target,brake:kmh>target+3}
        state=stepRuralTour(state,input)
        record.inputs.push(input)
        const pos=positions[0]
        if(pos && state.distance>=pos[0]) {shots.push([pos[1],state.tick]);positions.shift()}
        if(meeting.length && state.distance>400){
          const actor=ruralTraffic(state,75).find(car=>car.at-state.distance>=-12)
          if(actor && actor.at-state.distance<=meeting[0][0]) shots.push([meeting.shift()[1],state.tick])
        }
      }
      if(positions.length || meeting.length || state.events.some(event=>event.rule!=='edge')) throw Error('Capture drive ended at '+Math.round(state.distance)+' m with '+JSON.stringify(state.events))
      await saveDrive(driveReport(state,route.id,route.title),packReplay(record))
      return shots
    })
    await page.addStyleTag({content:'.viewport{width:800px;height:600px;min-height:0;position:relative}'})
    await page.locator('#open-history').click()
    await page.locator('#history-replay').click()
    await page.locator('#camera').click()
    for(const [name,tick] of shots){
      await page.locator('#timeline').evaluate((input,tick)=>{
        input.value=String(tick)
        input.dispatchEvent(new Event('input',{bubbles:true}))
        return new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
      },tick)
      const suffix=language==='fi' ? '' : '-'+language
      await page.locator('.viewport').screenshot({path:'test-results/kuva-maantiekierros-'+name+suffix+'.png'})
    }
    return shots
  } finally {await context.close()}
}
