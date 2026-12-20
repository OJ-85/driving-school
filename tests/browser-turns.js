// Run the actual keyboard controls two simulation ticks at a time, independent of GPU latency.
async page => {
  await page.addInitScript(()=>{
    let time=0,pending=[]
    window.requestAnimationFrame=callback=>pending.push(callback)
    window.turnFrame=(ticks=1)=>{
      time+=ticks*(1000/60+.000001)
      const work=pending
      pending=[]
      work.forEach(callback=>callback(time))
    }
  })
  await page.reload()
  page.setDefaultTimeout(10000)
  const by=id=>page.locator('#'+id)
  const click=locator=>locator.evaluate(node=>{node.click();window.turnFrame()})
  const button=name=>page.getByRole('button',{name,exact:true})
  const review=button('Katso uusinta')
  await by('startup').waitFor({state:'hidden'})
  async function turn(left,wait,cap) {
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click(button(wait ? 'Aloita harjoitus' : 'Yritä uudelleen'))
    await page.getByLabel('Nopeusrajoitus 30 km/h',{exact:true}).waitFor()
    const held=new Set()
    async function hold(key,on) {
      if(on===held.has(key)) return
      if(on) {held.add(key);await page.keyboard.down(key)}
      else {held.delete(key);await page.keyboard.up(key)}
    }
    for(let t=0;t<1200;t+=2) {
      const {done,cue,speed}=await page.evaluate(t=>{
        if(t) window.turnFrame(2)
        const get=id=>document.getElementById(id)
        return {done:!get('review').hidden,cue:get('description').textContent,speed:Number(get('speed').textContent)}
      },t)
      if(done) break
      await hold('ArrowDown',t<wait)
      await hold('ArrowUp',t>=wait && speed<cap)
      await hold('a',left && !wait ? t>=172 : cue.startsWith('Ohjaa vasemmalle'))
      await hold('d',!left && !wait ? t>=174 : cue.startsWith('Ohjaa oikealle'))
      if(wait) {
        await hold(left?'z':'x',t===2)
        await hold(left?'1':'3',t===6)
        await hold(left?'q':'e',t===10)
        if(t===8) await by('gaze').filter({hasText:left?'Vasen sivupeili':'Oikea sivupeili'}).waitFor()
        if(t===12) await by('gaze').filter({hasText:left?'Vasemman olan yli':'Oikean olan yli'}).waitFor()
        if(t===14) await by('indicator').filter({hasText:left?'Vasen':'Oikea'}).waitFor()
      }
    }
    for(const key of held) await hold(key,false)
    await review.waitFor()
  }
  async function clean(left,wait) {
    await page.getByLabel('Valitse harjoitus').selectOption(left?'koivula-left-turn':'koivula-cycle-turn')
    await turn(left,wait,14)
    const expected=left?'Turvallinen vasen käännös':'Turvallinen oikea käännös'
    if(!await page.getByRole('heading',{name:expected}).isVisible())
      throw Error(expected+' '+(await by('feedback').innerText()).replaceAll('\n',' '))
    if(await by('place').innerText()!=='Lehmustie' || await by('speed-limit').textContent()!=='40') throw Error('Wrong exit street or limit')
    await click(review)
    const shoulder=left?'Vasemman olan yli':'Oikean olan yli'
    const option=by('observations').locator('option').filter({hasText:shoulder})
    await by('observations').selectOption(await option.getAttribute('value'))
    await page.evaluate(()=>window.turnFrame())
    await by('gaze').filter({hasText:shoulder}).waitFor()
    await click(button('Palaa palautteeseen'))
  }
  async function conflict(left,name) {
    await turn(left,0,left?25:18)
    await click(review)
    const event=by('rule-events').getByRole('button',{name}).first()
    await click(event)
    const tick=Number(await by('timeline').inputValue())
    if(tick<=0) throw Error('Missing turn conflict')
    return {conflict:await event.innerText(),tick}
  }
  await clean(false,330)
  const cyclist=await conflict(false,/Pyöräilijä joutui jarruttamaan|Osuma pyöräilijään/)
  await click(button('Palaa palautteeseen'))
  await clean(true,30)
  const oncoming=await conflict(true,/(?:Vastaantuleva auto joutui jarruttamaan|Osuma vastaantulevaan autoon).*1\. auto/)
  await click(button('Vaihda ohjaamoon'))
  await page.getByRole('group',{name:'Ohjaamon peilit'}).waitFor()
  return {cyclist,oncoming,cleanTurns:2}
}
