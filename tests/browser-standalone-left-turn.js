async root=>{
  const ctx=await root.context().browser().newContext()
  try {
    await ctx.addInitScript(()=>{
      let time=0,pending=[]
      window.requestAnimationFrame=fn=>pending.push(fn)
      window.advanceTurn=()=>{
        time+=1000/60+0.000001
        const work=pending
        pending=[]
        work.forEach(fn=>fn(time))
      }
    })
    const page=await ctx.newPage()
    const field=id=>page.locator('#'+id)
    const click=id=>field(id).evaluate(node=>node.click())
    await page.goto(root.url())
    await field('startup').waitFor({state:'hidden'})
    async function setLanguage(language) {
      await click('open-settings')
      await field('settings-language').selectOption(language)
      await page.locator('#settings form[method="dialog"] button').evaluate(node=>node.click())
    }
    async function drive(id,wait,language,cap,conflict) {
      const checkLiveCaption=conflict?.tick===194
      await field('exercise').selectOption(id)
      await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
      await click('primary')
      await page.evaluate(()=>window.advanceTurn())
      const advance=(from,to,language)=>page.evaluate(({from,to,wait,language,cap,conflict})=>{
        const get=id=>document.getElementById(id)
        const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
        const [left,right]=language==='en' ? ['Steer left','Steer right'] : ['Styr åt vänster','Styr åt höger']
        let sawArrow=false,steered=false
        for(let t=from;t<to && get('review').hidden;t++) {
          const cue=get('description').textContent
          sawArrow ||= cue.includes('Vänster pilsignal')
          if(t===conflict?.tick && (!cue.includes(conflict.warning) || cue.startsWith(left)))
            throw Error('Expected warning before deliberate mistake at '+t+': '+cue)
          const steer=conflict ? t>=conflict.tick : cue.startsWith(left)
          steered ||= steer
          key('ArrowDown',t<wait)
          key('ArrowUp',t>=wait && Number(get('speed').textContent)<cap)
          key('KeyZ',t===2)
          key('Digit1',t===5)
          key('KeyQ',t===10)
          key('KeyA',steer)
          key('KeyD',cue.startsWith(right))
          window.advanceTurn()
        }
        for(const code of ['ArrowUp','ArrowDown','KeyA','KeyD']) key(code,false)
        return {sawArrow,steered,finished:!get('review').hidden}
      },{from,to,wait,language,cap,conflict})
      let part=await advance(0,checkLiveCaption ? 253 : 1500,language)
      if(checkLiveCaption) {
        const panel=field('instructor-remark')
        const readCaption=async(lang,heading,tip)=>{
          if(await panel.getAttribute('lang')!==lang || await panel.locator('strong').textContent()!==heading ||
            !(await panel.textContent()).includes(tip)) throw Error('Incorrect live caption: '+await panel.textContent())
        }
        await readCaption('en','Instructor · Near miss with an oncoming car · car 1','Clearance was 36 cm at 21 km/h.')
        await setLanguage('sv')
        if(await panel.textContent()) throw Error('The instructor kept speaking during the pause')
        await click('primary')
        await readCaption('sv','Lärare · Nära kollision med en mötande bil · bil 1','Avståndet var 36 cm och hastigheten 21 km/h.')
        const rest=await advance(253,1500,'sv')
        part={...rest,steered:part.steered || rest.steered}
      }
      if(!part.finished || !part.steered) throw Error('Missing turn guidance in '+language)
      return part.sawArrow
    }
    await setLanguage('en')
    await field('exercise').selectOption('koivula-left-turn')
    await field('title').filter({hasText:'Left turn across oncoming traffic'}).waitFor()
    if(await field('environment').textContent()!=='Residential area' || await field('conditions').textContent()!=='Summer · dry road') throw Error('Wrong English scene details')
    await drive('koivula-left-turn',0,'en',21,{tick:194,warning:'Wait for car 1'})
    await setLanguage('en')
    await drive('koivula-left-turn',30,'en',14)
    await field('feedback-body').filter({hasText:'You chose a safe gap'}).waitFor()
    await field('feedback').filter({hasText:'You checked your mirror and blind spot before turning.'}).waitFor()
    await setLanguage('sv')
    await field('feedback-body').filter({hasText:'Du valde en säker lucka'}).waitFor()
    await drive('koivula-left-turn',160,'sv',14,{tick:498,warning:'Vänta tills bil 2'})
    await click('review')
    const second=field('rule-events').getByRole('button',{name:/Kollision med en mötande bil · bil 2/})
    await second.evaluate(node=>node.click())
    const secondCarTick=Number(await field('timeline').inputValue())
    if(secondCarTick!==560) throw Error('Wrong second car event: '+secondCarTick)
    await click('primary')
    const sawArrow=await drive('koivula-protected-left',0,'sv',Infinity,{tick:155,warning:'Vänta tills bil 1'})
    if(!sawArrow) throw Error('Missing Swedish arrow guidance')
    await click('review')
    const event=field('rule-events').getByRole('button',{name:/Stopplinjen passerades vid rött ljus/})
    await event.evaluate(node=>node.click())
    const tick=Number(await field('timeline').inputValue())
    if(!tick || !(await field('timestamp').textContent()).includes('Vänster pilsignal · Rött')) throw Error('Wrong Swedish replay signal')
    await page.reload()
    await field('startup').waitFor({state:'hidden'})
    await setLanguage('en')
    await click('open-history')
    await field('history-replay').waitFor()
    await click('history-replay')
    const saved=field('rule-events').getByRole('button',{name:/Stop line crossed on red/})
    await saved.evaluate(node=>node.click())
    if(Number(await field('timeline').inputValue())!==tick || !(await field('timestamp').textContent()).includes('Left-turn arrow · Red')) throw Error('Saved arrow or event time changed')
    return {liveCaptionLanguages:['en','sv'],liveClearanceCm:36,safeGap:true,secondCarTick,swedishArrow:true,savedEnglishRedTick:tick}
  } finally {await ctx.close()}
}
