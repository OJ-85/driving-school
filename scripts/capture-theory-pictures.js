// Run with playwright-cli run-code against the simulator. Write source PNGs to test-results/.
async root => {
  const shots = [
    ['koivula-stop',121], ['koivula-yield',115], ['koivula-snowbank-yield',92],
    ['koivula-left-turn',65], ['koivula-roundabout',105], ['koivula-cycle-turn',83],
    ['koivula-narrow-priority',70], ['koivula-narrow-yield',50],
    ['koivula-stopped-at-crossing',185], ['koivula-pedestrian-dusk',185],
    ['koivula-pedestrian-night',204], ['koivula-priority-road',12],
  ]
  const examShots = [
    ['koivula-signals-red',120], ['koivula-signals-amber',110], ['koivula-protected-left',110],
    ['koivula-rain-yield',125], ['koivula-snowbank-yield',145], ['koivula-empty',120,91],
    ['koivula-stop',155], ['koivula-priority-road',100], ['koivula-pedestrian',150],
    ['koivula-pedestrian-fog',90], ['koivula-pedestrian-low-sun',120], ['koivula-pedestrian-snowfall',125],
    ['koivula-pedestrian-cold-start',6], ['koivula-stopped-at-crossing',130], ['koivula-pedestrian-night',150],
    ['koivula-departure',50], ['koivula-lane-change-left',70,46], ['koivula-lane-change-right',110],
    ['koivula-bus-arrival',95], ['koivula-bus-departure',150], ['koivula-rural-right',75],
    ['koivula-rural-left',80], ['koivula-overtaking-meet',100], ['koivula-overtaking-pass',140],
    ['koivula-roundabout-first',82,65], ['koivula-roundabout-third',135,99], ['koivula-cycle-turn',117],
    ['koivula-left-turn',96], ['koivula-parking-square',65], ['koivula-parking-parallel',89],
    // Brake before the pinch point so both arrows on B4 still fit in frame 100.
    ['koivula-narrow-priority',115], ['koivula-narrow-yield',100,68], ['koivula-school-zone',145],
    ['koivula-pedestrian-dusk',92], ['koivula-right',90],
  ]
  const examBatch = await root.evaluate(() => new URL(location.href).searchParams.get('pictureBatch'))
  const language = await root.evaluate(() => ['#sv','#en'].includes(location.hash) ? location.hash.slice(1) : 'fi')
  const railwayBatch = examBatch === 'railway'
  const ctx = await root.context().browser().newContext({viewport:{width:1280,height:840},deviceScaleFactor:1})
  try {
    await ctx.addInitScript(() => {
      let time = 0, pending = []
      window.requestAnimationFrame = fn => pending.push(fn)
      window.advanceCapture = ticks => {
        for (let i=0; i<ticks; i++) {
          time += 1000/60+0.000001
          const callbacks = pending
          pending = []
          callbacks.forEach(fn => fn(time))
        }
      }
    })
    const page = await ctx.newPage()
    async function startDrive(id, assists, entryKmh) {
      // A locale fragment can otherwise leave the previous replay open on same-document navigation.
      await page.goto('about:blank')
      await page.goto(root.url())
      await page.waitForFunction(()=>!document.documentElement.hasAttribute('data-startup'),null,{polling:25})
      await page.locator('#exercise').selectOption(id)
      if(language!=='fi'){
        await page.locator('#open-settings').evaluate(b=>b.click())
        await page.locator('#settings-language').evaluate((select,value)=>{
          select.value=value
          select.dispatchEvent(new Event('change',{bubbles:true}))
        },language)
        await page.locator('#settings form[method="dialog"] button').evaluate(b=>b.click())
      }
      if (entryKmh !== undefined) await page.locator('#entry-speed').selectOption(String(entryKmh))
      if (assists) {
        await page.locator('#assist-abs').setChecked(assists.abs)
        await page.locator('#assist-esc').setChecked(assists.esc)
      }
      await page.addStyleTag({content:'.viewport{width:800px;height:600px;min-height:0;position:relative}'})
      await page.waitForFunction(() => !document.getElementById('primary').disabled,null,{polling:25})
      await page.locator('#primary').evaluate(node => node.click())
      await page.waitForFunction(() => !document.getElementById('cockpit').hidden && document.getElementById('leave').hidden,null,{polling:25})
      await page.evaluate(() => window.advanceCapture(1))
      // The first render requests sign faces. Let them load before stepping the recorded drive.
      await page.waitForFunction(() => document.querySelector('canvas').ariaBusy !== 'true',null,{polling:25})
    }
    async function saveFrame(id,ticks,includeTick = examBatch !== null) {
      if (ticks !== 'stop' && await page.locator('#cockpit').evaluate(node => node.hidden || !document.getElementById('leave').hidden)) throw Error('Drive ended before capture: '+id)
      await page.locator('.viewport').screenshot({timeout:90000,path:'test-results/kuva-'+id+(includeTick ? '-'+ticks : '')+(language==='fi'?'':'-'+language)+'.png'})
    }

    if(examBatch==='braking-speeds' || examBatch==='braking-delay'){
      const readings=[]
      const compareDelay=examBatch==='braking-delay'
      const surfaces=compareDelay ? ['dry','ice'] : ['dry','wet','snow','ice']
      for(const surface of surfaces){
        const setups=compareDelay ? [[50,30],[50,90]] : [[20,60],[50,60]]
        for(const [entry,delayTicks] of setups){
          const id='course-braking-'+surface
          const name=compareDelay ? id+'-delay-'+delayTicks : id+'-'+entry
          await startDrive(id,undefined,entry)
          await page.evaluate(ticks=>window.advanceCapture(ticks),delayTicks)
          async function capture(moment){
            if (await page.locator('#brake-distances').getAttribute('lang') !== language) throw Error('Wrong braking instrument language: '+name)
            if (surface === 'wet' && await page.locator('#wiper-state').innerText() !== {fi:'Pyyhkimet pois',sv:'Torkare av',en:'Wipers off'}[language]) throw Error('Wrong wet-track wiper display: '+name)
            await saveFrame(name,moment)
            const values=await page.locator('#before-brake,#after-brake,#speed').allTextContents()
            readings.push(compareDelay ? [surface,delayTicks,moment,...values] : [surface,entry,moment,...values])
          }
          if(compareDelay || surface === 'dry' || (surface === 'ice' ? entry === 20 : entry === 50)) await capture('coast')
          await page.keyboard.down('ArrowDown')
          await page.evaluate(()=>window.advanceCapture(30))
          await capture('brake')
          await page.evaluate(()=>{
            let ticks=0
            while(document.getElementById('review').hidden && ++ticks<700) window.advanceCapture(1)
          })
          await page.keyboard.up('ArrowDown')
          await page.locator('#review').evaluate(button=>button.click())
          await page.locator('#camera').evaluate(button=>button.click())
          await page.locator('#timeline').evaluate(slider=>{
            slider.value=slider.max
            slider.dispatchEvent(new Event('input'))
            window.advanceCapture(1)
          })
          if(await page.locator('#speed').innerText()!=='0') throw Error('Replay did not reach rest')
          await capture('stop')
        }
      }
      return readings
    }

    const batches = {
      'rutted-bend': [['course-corner-ruts',[7,119,338,443,494,530,600,700,822]]],
      'rutted-bend-fast': [['course-corner-ruts',[238,294,308]]],
      'skid-comparisons': [
        ['course-driver-assists',[4,24,52,81,118],{abs:true,esc:true,suffix:'on'}],
        ['course-driver-assists',[24,52,81],{abs:false,esc:true,suffix:'no-abs'}],
        ['course-driver-assists',[24,52,81],{abs:true,esc:false,suffix:'no-esc'}],
        ['course-avoidance-dry',[160,212,292]],
        ['course-avoidance-ice',[12,160,212,292]],
        ['course-corner-dry',[35,209,293,410]],
        ['course-corner-ice',[209,293]],
      ],
      'scooter-turn': [['koivula-scooter-turn',[5,20,50,140,186,223,250,283,335,456,481]]],
      'night-and-snow': [
        ['metsatie-night-meeting',[54,286,370,545,604,667,862,942]],
        ['koivula-pedestrian-snowfall',[48,113,184,257,398,576,747]],
      ],
      signposted: [
        ['koivula-signposted-koskela',[620,1240,2280,2962,3052,3260]],
        ['koivula-signposted-rantala',[665,2320,2908,2988,3180]],
      ],
      gravel: [['soratie-kelirikko',[7,1130,1603]]],
      'rural-driving': [
        ['harjuntie-ennakoiva',[12,1470,1960,2020]],
        ['koivula-overtaking-pass',[275,325,455,850,980,1020,1431,1470,1570]],
        ['koivula-overtaking-meet',[32,225,250,420]],
        ['peltotie-sudden-stop',[55,300,385,545,750]],
      ],
      'manual-driving': [
        ['course-manual-launch',[4,18,38,64,170,290,415]],
        ['course-manual-gear-changes',[4,110,190,240,290,365,460,590,730]],
        ['course-manual-hill-start',[5,120,260,340,455,630,950]],
      ],
      'handling-lessons': [
        ['course-inspection',[6,28,58,87,117]],
        ['course-start-stop',[13,143,310,490,635]],
        ['course-steering',[175,480,660,810]],
        ['course-reverse',[10,36,65,208,405,572,705]],
      ],
      'braking-course': [
        ['course-braking-dry',[5,60,65]], ['course-braking-wet',[12,60,82]],
        ['course-braking-snow',[17,60,136]], ['course-braking-ice',[18,60,227]],
        ['course-avoidance-snow',[14,124,206,270]],
        ['course-corner-snow',[10,122,335]],
      ],
      'two-lane-roundabout': [['asemanaukio-two-lane',[25,150,360,480,600,850,1050,1150,1240]]],
      parking: [
        ['koivula-stop-passenger',[130,200]],
        ['koivula-park-shopping',[260,396]],
        ['koivula-parking-disc',[330]],
        ['koivula-parking-crosswalk',[302,399]],
        ['koivula-parking-junction',[225,323]],
        ['koivula-parking-angled',[175,306,416]],
        ['koivula-parking-parallel',[5,246,404]],
      ],
      'winter-motorway': [
        ['rantavayla-talvi',[40,620,936,1018,1770,2130,2230]],
      ],
      motorway: [
        ['rantavayla-koivula',[90,220,366,395,560,990,1201,1350,1940,2130]],
        ['rantavayla-kesa-120',[343,700,1136,1320,1450,1790]],
      ],
      lanes: [
        ['koivula-roadworks-controller',[38,164,630,852,958,1420,1730]],
        ['koivula-detour-koskela',[228,625,1098]],
        ['koivula-bus-lane',[258,386,688]],
        ['koivula-zipper',[34,210,387]],
      ],
    }
    // Keep saved question IDs while capturing C37 and C38 before the rim leaves the frame.
    const signTicks = {'koivula-stop-passenger-130':110,'koivula-park-shopping-260':246}
    const routes = examBatch === 'weather' ? batches.gravel
      : examBatch === 'parking-signs' ? batches.parking
        .map(([id,ticks])=>[id,ticks.filter(tick=>signTicks[id+'-'+tick])])
        .filter(([,ticks])=>ticks.length)
      : batches[examBatch]
    if (routes) {
      for (const [id,shots,assists] of routes) {
        await startDrive(id,assists)
        if (examBatch === 'lanes') {
          const limit = await page.locator('#speed-limit').getAttribute('aria-label')
          const label = {fi:'Nopeusrajoitus',sv:'Hastighetsbegränsning',en:'Speed limit'}[language]
          if (!limit?.startsWith(label+' ') || await page.locator('#parking-brake-switch').getAttribute('lang') !== language) {
            throw Error('Wrong cockpit language: '+id)
          }
        }
        await page.evaluate(({id,fastRuts})=>{
          const get=id=>document.getElementById(id), held=new Set()
          const hold=(code,on)=>{
            if(on===held.has(code)) return
            if(on) held.add(code)
            else held.delete(code)
            window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
          }
          let tick=0, signAt=null, exitSignalled=false, sawBrakeLights=false
          const clutch = value => {
            const pedal=get('clutch-pedal')
            pedal.value=String(value)
            pedal.dispatchEvent(new Event('input'))
          }
          const cruise=id==='rantavayla-kesa-120' ? 118 : 83
          // Brake and steer at the same landmarks as the parking lesson drives.
          const parking = {
            'koivula-stop-passenger': {stop:305,gasEnd:185,turn:[60,72],countersteer:[92,98]},
            'koivula-park-shopping': {stop:420,gasEnd:185,turn:[60,72],countersteer:[92,98]},
            'koivula-parking-disc': {stop:420,gasEnd:185,turn:[60,72],countersteer:[92,98]},
            'koivula-parking-crosswalk': {stop:410,gasEnd:145,turn:[60,72],countersteer:[92,96]},
            'koivula-parking-junction': {stop:500,gasEnd:185,turn:[60,72],countersteer:[92,98]},
            'koivula-parking-angled': {stop:442,pulse:12,turn:[201,302]},
            'koivula-parking-parallel': {stop:393,pulse:23,reverse:true,turn:[10,245],countersteer:[245,393]},
          }[id]
          window.driveToPicture=target=>{
            for(;tick<target;tick++){
              const cue=get('description').textContent, speed=Number(get('speed').textContent)
              if(id==='koivula-scooter-turn'){
                hold('KeyX',tick===2)
                hold('Digit3',tick>=4 && tick<11)
                hold('KeyE',tick>=11 && tick<28)
                hold('ArrowRight',tick>=30 && tick<96)
                hold('ArrowDown',tick>=126 && tick<335)
                hold('ArrowUp',tick<126 && speed<21 || tick>=335 && speed<18)
                hold('KeyD',cue.startsWith('Ohjaa oikealle'))
                hold('KeyA',cue.startsWith('Ohjaa vasemmalle'))
              } else if(id==='harjuntie-ennakoiva'){
                const village=cue.includes('Kylätie')
                hold('ArrowUp',speed<(village ? 38 : 52))
                hold('ArrowDown',village && /merkki on (?:[1-9]|[1-3][0-9]) metrin/.test(cue) && speed>39)
              } else if(id==='koivula-overtaking-pass' || id==='koivula-overtaking-meet'){
                const pass=id==='koivula-overtaking-pass'
                hold('ArrowUp',speed<(pass && tick>=280 ? 78 : 46))
                hold('Digit1',pass && tick===288)
                hold('KeyQ',pass && tick===300)
                hold('KeyZ',pass && tick===315)
                hold('Digit3',pass && tick===1430)
                hold('KeyX',pass && tick===1445)
                hold('KeyA',cue.startsWith('Ohjaa vasemmalle'))
                hold('KeyD',cue.startsWith('Ohjaa oikealle'))
              } else if(id==='peltotie-sudden-stop'){
                const braking=cue.includes('jarruvalot palavat')
                if(braking) sawBrakeLights=true
                hold('ArrowDown',braking)
                hold('ArrowUp',!braking && speed<(sawBrakeLights ? 35 : 49))
              } else if(parking){
                const {stop,gasEnd,pulse,reverse,turn,countersteer}=parking
                hold('KeyX',tick===0)
                hold('Digit2',tick===2)
                hold('ArrowLeft',id==='koivula-parking-junction' && tick>=320 && tick<326)
                hold('ArrowDown',tick>=stop || !!reverse && tick===3)
                hold('Digit6',!!reverse && tick===3)
                hold('ArrowUp',gasEnd!==undefined ? tick>=8 && tick<gasEnd : tick>=10 && tick<stop && (tick<75 || tick%60<pulse))
                hold('KeyD',tick>=turn[0] && tick<turn[1])
                hold('KeyA',!!countersteer && tick>=countersteer[0] && tick<countersteer[1])
              } else if(id==='course-manual-launch'){
                if(tick===8 || tick===44) clutch(100)
                if(tick===14 || tick===77) get('manual-first').click()
                if(tick===30) clutch(0)
                if(tick===50) get('manual-neutral').click()
                if(tick===70) get('manual-restart').click()
                if(tick===90) clutch(45)
                hold('ArrowUp',tick>=82 && !/Ruudun keskelle [0-2] m/.test(cue))
                hold('KeyL',tick>=189 && tick<270)
              } else if(id==='course-manual-gear-changes'){
                if(tick===10 || tick===220 || tick===400 || tick===660) clutch(100)
                if(tick===18) get('manual-first').click()
                if(tick===24) clutch(40)
                if(tick===112 || tick===240 || tick===420 || tick===680) clutch(0)
                if(tick===229 || tick===670) get('manual-second').click()
                if(tick===409) get('manual-third').click()
                hold('ArrowUp',tick>=21 && tick<610 && !(tick>=220 && tick<240) && !(tick>=400 && tick<420))
                hold('ArrowDown',tick>=610 && tick<660 && speed>18)
              } else if(id==='course-manual-hill-start'){
                if(tick===28 || tick===155 || tick===300) get('parking-brake-switch').click()
                const endStop=tick>455 && /Ruudun keskelle [0-2] m/.test(cue)
                hold('ArrowDown',tick>=130 && tick<170 || endStop)
                if(endStop) {
                  clutch(100)
                  const brake=get('parking-brake-switch')
                  if(speed===0 && brake.getAttribute('aria-pressed')==='false') brake.click()
                }
                if(tick===201) clutch(100)
                if(tick===210) get('manual-first').click()
                if(tick===238) clutch(25)
                hold('ArrowUp',tick>=223 && !endStop)
                hold('KeyL',tick>=393 && tick<465)
              } else if(id==='course-inspection'){
                if(tick===2 || tick===22) {
                  const height=tick===2 ? 'seat-low' : 'seat-high'
                  document.querySelector('[data-cabin="'+height+'"]').click()
                }
                hold('Digit1',tick>=45 && tick<65)
                hold('Digit2',tick>=75 && tick<95)
                hold('Digit3',tick>=105 && tick<125)
              } else if(id==='course-start-stop' || id==='course-steering'){
                const stop=/Ruudun keskelle [01] m|\b[01] m (?:till rutans mitt|to the centre of the bay)/.test(cue)
                hold('ArrowDown',tick<15 || stop)
                hold('Digit8',tick===8)
                hold('ArrowUp',tick>=15 && !stop && speed<9)
                hold('KeyA',cue.includes('(A)'))
                hold('KeyD',cue.includes('(D)'))
              } else if(id==='course-reverse'){
                const park=/siniseen ruutuun ja valitse|blå rutan och välj P|blue bay and hold the brake/.test(cue)
                hold('Digit2',tick>=4 && tick<22 || tick>=560 && tick<590)
                hold('KeyE',tick>=27 && tick<47 || tick>=390 && tick<415)
                hold('ArrowDown',tick>=50 && tick<70 || park)
                hold('Digit6',tick===55)
                hold('ArrowUp',tick>=70 && !park && speed<6)
              } else if(id.startsWith('course-braking-')){
                hold('ArrowDown',tick>=18)
              } else if(id==='course-driver-assists'){
                hold('ArrowDown',tick>=6 && tick<55)
                hold('KeyD',tick>=6 && tick<55)
                hold('KeyA',tick>=55 && tick<94)
              } else if(id.startsWith('course-avoidance-')){
                hold('KeyD',tick<6)
                const icy = id==='course-avoidance-ice'
                hold('KeyA',icy ? tick>=260 && tick<278 : tick>=210 && tick<224)
              } else if(id==='course-corner-dry' || id==='course-corner-ice' || fastRuts){
                hold('ArrowUp',tick%30<5)
                hold('KeyD',tick>=238 && tick<431 && tick%10<3)
              } else if(id==='course-corner-snow' || id==='course-corner-ruts'){
                hold('ArrowDown',tick<120)
                hold('ArrowUp',tick>=120 && tick%30<5)
                hold('KeyD',tick>=326 && tick<630 && tick%10<6)
              } else if(id==='asemanaukio-two-lane'){
                const exit=!exitSignalled && cue.includes('Seuraava haara on Puistotie')
                hold('Digit3',tick===408)
                hold('KeyE',tick===420)
                hold('KeyX',tick===426 || exit)
                if(exit) exitSignalled=true
                hold('ArrowUp',speed<15)
                hold('KeyA',cue.startsWith('Ohjaa vasemmalle'))
                hold('KeyD',cue.startsWith('Ohjaa oikealle'))
              } else if(id==='metsatie-night-meeting'){
                hold('ArrowUp',speed<(tick<300 ? 43 : 32))
                hold('ArrowDown',tick>=300 && tick<326)
                hold('KeyH',tick===300 || tick===615)
                hold('KeyF',tick===730)
              } else if(id==='koivula-pedestrian-snowfall'){
                hold('ArrowUp',tick<97 || tick>610)
                hold('ArrowDown',tick>=97 && tick<=610)
                hold('KeyJ',tick===140)
              } else if(id==='soratie-kelirikko'){
                hold('ArrowUp',speed<32)
              } else if(id.startsWith('rantavayla-')){
                if(signAt===null && cue.includes('Koivula oikealle')) signAt=tick
                const elapsed=signAt===null ? -1 : tick-signAt
                const ramp=cue.includes('Hidasta Koivulan rampille')
                const reduced=id==='rantavayla-talvi' && (cue.includes('Vaihtuva merkki näyttää') || get('speed-limit').textContent==='80')
                hold('Digit1',tick===342)
                hold('KeyQ',tick===365)
                hold('KeyZ',tick===380)
                hold('Digit3',elapsed===160)
                hold('KeyE',elapsed===185)
                hold('KeyX',elapsed===205)
                hold('ArrowUp',tick>300 && speed<(ramp ? 56 : reduced ? 76 : cruise))
                hold('ArrowDown',ramp ? speed>57 : reduced && speed>77)
                hold('KeyA',cue.startsWith('Ohjaa vasemmalle'))
                hold('KeyD',cue.startsWith('Ohjaa oikealle'))
              } else if(id==='koivula-roadworks-controller'){
                const wait=tick>=405 && cue.startsWith('Ohjaaja näyttää')
                hold('ArrowUp',!wait && speed<28)
                hold('ArrowDown',wait)
                hold('KeyZ',cue.includes('näytä vasenta vilkkua'))
                hold('KeyX',cue.includes('Näytä oikeaa vilkkua'))
                hold('KeyA',cue.startsWith('Ohjaa vasemmalle'))
                hold('KeyD',cue.startsWith('Ohjaa oikealle'))
              } else if(id.startsWith('koivula-signposted-')){
                const left=id==='koivula-signposted-koskela'
                const turnAt=left ? 2978 : 2922
                hold('ArrowDown',tick<41)
                hold('ArrowUp',tick>=41 && tick%52<9)
                hold('ArrowRight',left && tick>=1235 && tick<1247)
                hold(left ? 'KeyZ' : 'KeyX',tick===turnAt-28)
                hold(left ? 'KeyA' : 'KeyD',tick>=turnAt && tick<turnAt+94)
              } else if(id==='koivula-detour-koskela'){
                hold('ArrowDown',tick<18)
                hold('ArrowUp',tick>=18 && tick%52<9)
                hold('KeyX',tick===709)
                hold('KeyD',tick>=737 && tick<836)
              } else {
                hold('Digit1',tick===270)
                hold('KeyQ',tick===285)
                hold('KeyZ',tick===258)
                hold('ArrowUp',tick>=300 && (id!=='koivula-zipper' || speed<24))
                hold('KeyA',tick>=300 && cue.startsWith('Ohjaa vasemmalle'))
                hold('KeyD',tick>=300 && cue.startsWith('Ohjaa oikealle'))
              }
              window.advanceCapture(1)
            }
          }
        },{id,fastRuts:examBatch==='rutted-bend-fast'})
        for(const tick of shots) {
          const signTick = signTicks[id+'-'+tick]
          await page.evaluate(tick=>window.driveToPicture(tick),signTick ?? tick)
          // The driving exercise gives instructions unrelated to the exam.
          const hideCoach = signTick && await page.addStyleTag({content:'#road-caption{display:none}'})
          const name=examBatch==='rutted-bend-fast' ? id+'-fast' : assists ? id+'-'+assists.suffix : id
          await saveFrame(name,tick)
          if (hideCoach) await hideCoach.evaluate(node=>node.remove())
        }
      }
    }
    const routeCount = routes?.reduce((count,[,shots])=>count+shots.length,0) ?? 0
    // Still-image positions are relative to the beginning of each trimmed clip.
    const nightShoulder = ['kuva-piennar','metsatie-1',735-420]
    const school = ['kuva-koulu','koulukatu-1',220]
    const outerLaneShots = [
      ['kuva-ulkokaista-peili','asemanaukio-ulkokaistan-auto',37-10],
      ['kuva-ulkokaista-olkatarkistus','asemanaukio-ulkokaistan-auto',58-10],
      ['kuva-ulkokaista-siirtyma','asemanaukio-ulkokaistan-auto',141-10],
    ]
    const clipShots = new Map([
      ['traffic-decisions', [
        ['kuva-ennakointi-vastakaista','koivukatu-vilkuton',34],
        ['kuva-ennakointi-keula-kaantyy','koivukatu-vilkuton',125],
        ['kuva-ennakointi-kaantyjan-kylki','koivukatu-vilkuton',231],
        ['kuva-pihlajakatu-este-omalla','pihlajakatu-kavennus',31],
        ['kuva-pihlajakatu-keula-nakyy','pihlajakatu-kavennus',170],
        ['kuva-pihlajakatu-vastaantulija-rinnalla','pihlajakatu-kavennus',285],
        ['kuva-lehmustie-ensimmainen-ohittaa','lehmustie-vasen-1',40],
        ['kuva-lehmustie-sivulle','lehmustie-vasen-1',97],
        ['kuva-lehmustie-toinen-lahestyy','lehmustie-vasen-1',185],
        ['kuva-siltatie-pysayta','siltatie-ajolupa',24],
        ['kuva-siltatie-vastaantulija','siltatie-ajolupa',112],
        ['kuva-siltatie-ohjaaja-sivussa','siltatie-ajolupa',178],
        ['kuva-koivukatu-ennen-valonvaihtoa','koivukatu-keltainen',49],
        ['kuva-koivukatu-keltainen-viiva','koivukatu-keltainen',136],
        ['kuva-koivukatu-viivan-taakse','koivukatu-keltainen',306],
      ]],
      ['public-transport', [
        ['kuva-torikatu-ennen-pysakkia','torikatu-pysakille',37],
        ['kuva-torikatu-bussin-pera','torikatu-pysakille',213],
        ['kuva-torikatu-pysakkisyvennys','torikatu-pysakille',329],
        ['kuva-torikatu-pysakilla','torikatu-pysakilta',38],
        ['kuva-torikatu-lahtomerkki','torikatu-pysakilta',92],
        ['kuva-torikatu-kaistalle','torikatu-pysakilta',209],
        ['kuva-torikatu-bussin-jaljessa','torikatu-pysakilta',330],
        ['kuva-lehmustie-kiskojen-suunta','lehmustie-kiskot',19],
        ['kuva-lehmustie-vaunu-lahestyy','lehmustie-kiskot',109],
        ['kuva-lehmustie-vaunu-ajolinjalla','lehmustie-kiskot',202],
        ['kuva-lehmustie-vaunun-pera','lehmustie-kiskot',310],
        ['kuva-ratatie-vasen-nakyma','ratatie-oikealta',24],
        ['kuva-ratatie-oikea-nakyma','ratatie-oikealta',94],
        ['kuva-ratatie-jarrutus','ratatie-oikealta',133],
        ['kuva-ratatie-ennen-kiskoja','ratatie-oikealta',197],
      ]],
      ['crossing-observations', [
        school,
        ['kuva-koulukatu-merkit','koulukatu-1',56],
        ['kuva-koulukatu-lasten-suunta','koulukatu-1',155],
        ['kuva-koulukatu-etaisyys','koulukatu-1',292],
        ['kuva-juokseva-lapsi-reuna','koivukatu-juokseva-lapsi',49],
        ['kuva-juokseva-lapsi-askeleet','koivukatu-juokseva-lapsi',123],
        ['kuva-juokseva-lapsi-ajolinja','koivukatu-juokseva-lapsi',222],
        ['kuva-iltasuojatie-valot','suojatie-ilta-1',41],
        ['kuva-iltasuojatie-jarrutus','suojatie-ilta-1',127],
        ['kuva-iltasuojatie-ylittaja','suojatie-ilta-1',230],
        ['kuva-pakettiauto-nakoeste','suojatie-pakettiauto-1',22],
        ['kuva-pakettiauto-keula','suojatie-pakettiauto-1',105],
        ['kuva-pakettiauto-pysahdys','suojatie-pakettiauto-1',236],
        ['kuva-lehmustie-rinnakkain','lehmustie-oikea-1',140],
        ['kuva-lehmustie-sivuikkuna','lehmustie-oikea-1',174],
        ['kuva-lehmustie-risteava','lehmustie-oikea-1',236],
      ]],
      ['lane-and-surface-risks', [
        ['kuva-oikealta-katve','asemakatu-oikealta-ohi',22],
        ['kuva-oikealta-ohittanut','asemakatu-oikealta-ohi',142],
        ['kuva-oikealta-vaihto','asemakatu-oikealta-ohi',414],
        ...outerLaneShots,
        ['kuva-ura-ennen-jarrua','soratie-uran-lahestyminen',965-943],
        ['kuva-ura-tavoitevauhti','soratie-uran-lahestyminen',1044-943],
        ['kuva-ura-oikeat-renkaat','soratie-uran-lahestyminen',1170-943],
        ['kuva-saderisteys-oikea','koivukatu-sateessa-vasemmalta',92-53],
        ['kuva-saderisteys-vasen','koivukatu-sateessa-vasemmalta',137-53],
        ['kuva-saderisteys-ajolinja','koivukatu-sateessa-vasemmalta',211-53],
      ]],
      ['visibility-crossings', [
        ['kuva-huuru-puhallus','koivukatu-huuruinen-lahto',66-20],
        ['kuva-huuru-liikkeella','koivukatu-huuruinen-lahto',127-20],
        ['kuva-huuru-odotus','koivukatu-huuruinen-lahto',329-20],
        ['kuva-sumu-valot','koivukatu-sumu-ajolinjalla',110-55],
        ['kuva-sumu-ajolinjalla','koivukatu-sumu-ajolinjalla',188-55],
        ['kuva-vastavalo-lahestyminen','koivukatu-vastavalo-keskiviiva',117-100],
        ['kuva-vastavalo-odotus','koivukatu-vastavalo-keskiviiva',233-100],
        ['kuva-vastavalo-keskikohta','koivukatu-vastavalo-keskiviiva',345-100],
      ]],
      ['obstructed-junctions', [
        ['kuva-lumivalli-lahestyminen','koivukatu-lumivallin-ohi',0],
        ['kuva-lumivalli-ensikatse','koivukatu-lumivallin-ohi',220-174],
        ['kuva-lumivalli-kolmio','koivukatu-lumivallin-ohi',170],
        ['kuva-lumivalli-uusi-katse','koivukatu-lumivallin-ohi',362-174],
        ['kuva-lumivalli-sininen-lahella','koivukatu-lumivallin-ohi',249],
        ['kuva-lumivalli-risteava-auto','koivukatu-lumivallin-ohi',309],
        ['kuva-lumivalli-pera-oikealla','koivukatu-lumivallin-ohi',367],
        ['kuva-stop-lahestyminen','koivukatu-stopin-jalkeen',0],
        ['kuva-stop-sininen','koivukatu-stopin-jalkeen',54],
        ['kuva-stop-viivalla','koivukatu-stopin-jalkeen',74],
        ['kuva-stop-oikealta','koivukatu-stopin-jalkeen',410-304],
        ['kuva-stop-oikea-lahestyy','koivukatu-stopin-jalkeen',150],
        ['kuva-stop-seuraava-auto','koivukatu-stopin-jalkeen',194],
        ['kuva-stop-ajolinjalla','koivukatu-stopin-jalkeen',538-304],
        ['kuva-stop-ylitys-ohi','koivukatu-stopin-jalkeen',295],
      ]],
      ['side-observations', [
        ['kuva-tasku-peili','koivukatu-taskusta',24-15],
        ['kuva-tasku-katve','koivukatu-taskusta',49-15],
        ['kuva-tasku-sulkeutuva','koivukatu-taskusta',165-15],
        ['kuva-ovi-varmistus','rata-pyora-ovella',120-112],
        ['kuva-ovi-peili','rata-pyora-ovella',150-112],
        ['kuva-ovi-rinnalla','rata-pyora-ovella',248-112],
        ['kuva-ovi-ohittanut','rata-pyora-ovella',318-112],
        ['kuva-kiihdytyskaista-sivuikkuna','rantavayla-rinnalla',144],
        ['kuva-kiihdytyskaista-jaljessa','rantavayla-rinnalla',545],
        ['kuva-kesaliittyma-peili','rantavayla-sulkeutuva-vali',835-650],
        ['kuva-kesaliittyma-katve','rantavayla-sulkeutuva-vali',884-650],
        ['kuva-kesaliittyma-ajolinja','rantavayla-sulkeutuva-vali',914-650],
      ]],
      ['rural-junctions', [
        ['kuva-harjuntie-vasemmalta','harjuntie-lahikaista',180-80],
        ['kuva-harjuntie-sivutien-suu','harjuntie-lahikaista',242-80],
        ['kuva-harjuntie-oma-kaista','harjuntie-lahikaista',610-80],
        ['kuva-harjuntie-ensimmainen','harjuntie-kauempi-kaista',195-70],
        ['kuva-harjuntie-oikealta','harjuntie-kauempi-kaista',278-70],
        ['kuva-harjuntie-pieni-vali','harjuntie-kauempi-kaista',340-70],
      ]],
      ['seasonal-crossings', [
        ['kuva-sohjo-lahestyminen','koivukatu-sohjoreuna',45-10],
        ['kuva-sohjo-reuna','koivukatu-sohjoreuna',116-10],
        ['kuva-sohjo-pysahdys','koivukatu-sohjoreuna',263-10],
        ['kuva-lehdet-ilta','koivukatu-lehtijarrutus',54-45],
        ['kuva-lehdet-jarrutus','koivukatu-lehtijarrutus',142-45],
        ['kuva-lehdet-ajolinja','koivukatu-lehtijarrutus',217-45],
      ]],
      ['ambulance', [
        ['kuva-koivukatu-ambulanssi-vasen','koivukatu-ambulanssi',192-80],
        ['kuva-koivukatu-ambulanssi-edessa','koivukatu-ambulanssi',247-80],
        ['kuva-koivukatu-ambulanssi-oikea','koivukatu-ambulanssi',293-80],
      ]],
      ['wildlife', [
        ['kuva-metsatie-hirvi-piennar','metsatie-hirvi-1',218-140], ['kuva-metsatie-hirvi-edessa','metsatie-hirvi-1',345-140],
        ['kuva-metsatie-peura-vasen','metsatie-peura',205-168], ['kuva-metsatie-peura-kaista','metsatie-peura',321-168],
        ['kuva-metsatie-poro-tiella','metsatie-poro',260-170], ['kuva-metsatie-poro-vastakaista','metsatie-poro',515-170],
      ]],
      ['railway', [['kuva-ratatie-vaunut','ratatie-vaunut',670-515]]],
      ['shared-streets', [
        ['kuva-pihlajapiha-merkki','pihlajapiha-askel',255-245],
        ['kuva-pihlajapiha-reuna','pihlajapiha-askel',731-245],
        ['kuva-pihlajapiha-ylitys','pihlajapiha-askel',903-245],
        ['kuva-pihlajapiha-vasen','pihlajapiha-askel',1125-245],
        ['kuva-kauppakuja-merkki','kauppakuja-ajolinja',105-93],
        ['kuva-kauppakuja-nopeus','kauppakuja-ajolinja',265-93],
        ['kuva-kauppakuja-edessa','kauppakuja-ajolinja',441-93],
        ['kuva-pyorakuja-rajoitus','pyorakuja-pollarit',110-96],
        ['kuva-pyorakuja-seuranta','pyorakuja-pollarit',338-96],
        ['kuva-pyorakuja-pollarit','pyorakuja-pollarit',529-96],
        ['kuva-pyorakuja-vali','pyorakuja-pollarit',800-96],
      ]],
      ['urban-hazards', [
        ['kuva-asemakatu-auto-rinnalla','asemakatu-ohittava-ambulanssi',62-18],
        ['kuva-asemakatu-oikea-tila','asemakatu-ohittava-ambulanssi',225-18],
        ['kuva-asemakatu-ambulanssi-rinnalla','asemakatu-ohittava-ambulanssi',526-18],
        ['kuva-asemakatu-ambulanssi-edella','asemakatu-ohittava-ambulanssi',648-18],
        ['kuva-asemakatu-yhdistyminen','asemakatu-vetoketju',54-20],
        ['kuva-asemakatu-taaempi','asemakatu-vetoketju',288-20],
        ['kuva-asemakatu-jonovali','asemakatu-vetoketju',600-20],
      ]],
      ['roundabout', [
        ...outerLaneShots,
        ['kuva-puistoympyra-tulo','puistoympyra-tulo',91-65],
        ['kuva-puistoympyra-rinnalla','puistoympyra-tulo',176-65],
        ['kuva-puistoympyra-tilaa','puistoympyra-tulo',270-65],
      ]],
      ['overtaking', [
        ['kuva-ohitus-vastaantulija','peltotie-ohitusvali',125-10],
        ['kuva-ohitus-ajolinja','peltotie-ohitusvali',252-10],
        ['kuva-ohitus-jonossa','peltotie-perakkaiset',194-147],
        ['kuva-ohitus-sivuikkuna','peltotie-perakkaiset',238-147],
        ['kuva-ohitus-seuraava','peltotie-perakkaiset',455-147],
      ]],
      ['attention', [
        ['kuva-peltotie-puhelin-viesti','peltotie-puhelin',178-60],
        ['kuva-peltotie-puhelin-pysahdys','peltotie-puhelin',440-60],
        ['kuva-peltotie-kortti-lukeminen','peltotie-kutsukortti',228-100],
        ['kuva-peltotie-kortti-tarjous','peltotie-kutsukortti',166-100],
        ['kuva-peltotie-vireys-oire','peltotie-vireys',130-8],
        ['kuva-peltotie-vireys-tauko','peltotie-vireys',492-8],
      ]],
      ['night-and-snow',[nightShoulder]],
      [null, [
        school, ['kuva-risteys','koivukatu-1',128],
        nightShoulder,
      ]],
    ])
    clipShots.set('junctions-and-lanes', [
      ...clipShots.get(null).filter(([id]) => id === 'kuva-risteys'),
      ...clipShots.get('lane-and-surface-risks').filter(([,clip]) => clip === 'asemakatu-oikealta-ohi'),
      ...clipShots.get('urban-hazards').filter(([,clip]) => clip === 'asemakatu-vetoketju'),
    ])
    clipShots.set('weather', [
      ...clipShots.get('visibility-crossings'),
      ...clipShots.get('seasonal-crossings'),
      ...clipShots.get('lane-and-surface-risks').filter(([,clip]) => clip === 'soratie-uran-lahestyminen' || clip === 'koivukatu-sateessa-vasemmalta'),
    ])
    const originals = examBatch==='emergency' ? [
      ...clipShots.get('ambulance'),
      ['kuva-koivukatu-ambulanssi-lahestyminen','koivukatu-ambulanssi',0],
      ['kuva-koivukatu-ambulanssi-jarrutus','koivukatu-ambulanssi',44],
      ['kuva-koivukatu-ambulanssi-kaistalle','koivukatu-ambulanssi',143],
      ...clipShots.get('urban-hazards').filter(([,id])=>id==='asemakatu-ohittava-ambulanssi'),
      ['kuva-asemakatu-ambulanssi-sivupeili','asemakatu-ohittava-ambulanssi',141],
      ['kuva-asemakatu-ambulanssi-katve','asemakatu-ohittava-ambulanssi',165],
      ['kuva-asemakatu-ambulanssi-vaihdon-jalkeen','asemakatu-ohittava-ambulanssi',375],
    ] : clipShots.get(examBatch) ?? []
    const approaches = {
      'junction-approaches':['koivula-empty','koivula-lane-change-left'],
      'roundabout-approaches':['koivula-roundabout-first','koivula-roundabout-third'],
      'rural-approaches':['koivula-rural-right','koivula-rural-left'],
    }
    const selected = railwayBatch ? [['koivula-railway-clear',55],['koivula-railway-clear',642,524]]
      : approaches[examBatch] ? examShots.filter(([id])=>approaches[examBatch].includes(id))
      : examBatch === 'narrow-yield' ? examShots.filter(([id]) => id === 'koivula-narrow-yield')
      : examBatch === 'rural-junctions' ? examShots.filter(([id]) => approaches['rural-approaches'].includes(id))
      : examBatch === 'roundabout' ? [...shots,...examShots].filter(([id]) => id.startsWith('koivula-roundabout'))
      : examBatch === 'overtaking' ? examShots.filter(([id]) => id.startsWith('koivula-overtaking-'))
      : examBatch === 'junctions-and-lanes' ? [...shots,...examShots].filter(([id]) => [
        'koivula-stop','koivula-yield','koivula-snowbank-yield','koivula-priority-road','koivula-empty',
        'koivula-right','koivula-departure','koivula-lane-change-left','koivula-lane-change-right',
      ].includes(id))
      : examBatch === 'traffic-decisions' ? [...shots,...examShots].filter(([id]) => [
        'koivula-left-turn','koivula-narrow-priority','koivula-narrow-yield',
        'koivula-signals-red','koivula-signals-amber','koivula-protected-left',
      ].includes(id))
      : examBatch === 'crossing-observations' ? [...shots,...examShots].filter(([id]) => [
        'koivula-school-zone','koivula-stopped-at-crossing','koivula-pedestrian','koivula-pedestrian-dusk',
        'koivula-pedestrian-night','koivula-cycle-turn',
      ].includes(id))
      : examBatch === 'public-transport' ? examShots.filter(([id]) => id === 'koivula-bus-arrival' || id === 'koivula-bus-departure')
      : examBatch === 'weather' ? examShots.filter(([id]) => ['koivula-rain-yield','koivula-pedestrian-fog',
        'koivula-pedestrian-low-sun','koivula-pedestrian-cold-start'].includes(id))
      : examBatch === 'parking' ? examShots.filter(([id]) => id.startsWith('koivula-parking-'))
      : examBatch === 'night-and-snow' ? examShots.filter(([id]) => id === 'koivula-pedestrian-snowfall')
      : examBatch === null ? shots : routes || originals.length ? [] : examShots.slice(Number(examBatch)*10,Number(examBatch)*10+10)
    for (const shot of selected) {
      const [id,ticks,brakeFrom] = shot
      await startDrive(id)
      // These exam views need the signs without prompts from the driving exercise.
      const approach = examShots.includes(shot) && Object.values(approaches).some(ids=>ids.includes(id))
      if (approach || id === 'koivula-narrow-yield' && ticks === 100) {
        await page.addStyleTag({content:'#road-caption{display:none}'})
      }
      await page.keyboard.down('ArrowUp')
      // Keep the original question IDs but capture before B5 reaches the edge.
      const captureTick = id === 'koivula-rural-right' ? 24 : id === 'koivula-rural-left' ? 48 : ticks
      await page.evaluate(ticks => window.advanceCapture(ticks),brakeFrom ?? captureTick)
      await page.keyboard.up('ArrowUp')
      if (brakeFrom !== undefined) {
        await page.keyboard.down('ArrowDown')
        await page.evaluate(ticks => window.advanceCapture(ticks),captureTick-brakeFrom)
        await page.keyboard.up('ArrowDown')
      }
      if (approach) {
        const speed = Number(await page.locator('#speed').textContent())
        const limit = Number(await page.locator('#speed-limit').textContent())
        if (!(speed>0 && speed<=limit)) throw Error('Invalid approach speed: '+id+' '+speed+' / '+limit)
      }
      if (approach && await page.locator('#parking-brake-switch').getAttribute('lang') !== language) {
        throw Error('Wrong cockpit language: '+id)
      }
      if (id === 'koivula-school-zone' && ticks === 145) {
        const speed = await page.locator('#speed').textContent()
        const limit = await page.locator('#speed-limit').textContent()
        if (speed !== '43' || limit !== '30') throw Error('School-zone exam readings changed: '+speed+' / '+limit)
      }
      await saveFrame(id,ticks,!shots.includes(shot))
    }
    if (!originals.length) return routeCount+selected.length
    await page.goto('about:blank')
    await page.goto(root.url())
    await page.waitForFunction(() => !document.documentElement.hasAttribute('data-startup'),null,{polling:25})
    await page.addStyleTag({content:'body.clips-open .viewport{width:800px;height:600px;min-height:0}'})
    if(language!=='fi'){
      await page.locator('#open-settings').evaluate(node=>node.click())
      await page.locator('#settings-language').selectOption(language)
      await page.locator('#settings form[method="dialog"] button').evaluate(node=>node.click())
    }
    await page.locator('#open-clips').evaluate(node => node.click())
    let loadedClip
    for (const [id,clipId,frame] of originals) {
      if(clipId!==loadedClip){
        await page.locator('#clip-select').selectOption(clipId)
        await page.waitForFunction(() => !document.getElementById('clip-start').disabled,null,{polling:25})
        const startLabel={fi:'Käynnistä klippi',sv:'Starta klippet',en:'Start clip'}[language]
        if (await page.locator('#clip-start').innerText() !== startLabel) throw Error('Clip unavailable: '+clipId)
        await page.locator('#clip-start').evaluate(node => node.click())
        await page.locator('#clip-seek').evaluate(node => window.advanceCapture(Number(node.max)+1))
        loadedClip=clipId
      }
      const last = Number(await page.locator('#clip-seek').getAttribute('max'))
      if (frame < 0 || frame > last) throw Error('Missing capture frame: '+id)
      await page.locator('#clip-seek').evaluate((node,frame) => {
        node.value = String(frame)
        node.dispatchEvent(new Event('input'))
        window.advanceCapture(1)
      },frame)
      const clip = await page.locator('.viewport').boundingBox()
      await page.screenshot({path:'test-results/'+id+(language==='fi'?'':'-'+language)+'.png',clip})
    }
    return routeCount+selected.length+originals.length
  } finally { await ctx.close() }
}
