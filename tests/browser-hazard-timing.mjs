import assert from 'node:assert/strict'
import {checkPlayback} from './playback-visibility.mjs'
import catalog from '../src/content/hazard-clips.json' with {type:'json'}

export default async function timing(page,base) {
  await page.setViewportSize({width:390,height:844})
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
  await page.goto(base)
  await page.waitForFunction(()=>!document.documentElement.hasAttribute('data-startup'),null,{polling:25})
  const field=id=>page.locator('#clip-'+id)
  const click=id=>field(id).evaluate(node=>node.click())
  const advance=ticks=>page.evaluate(n=>window.stepClip(n),ticks)
  const position=async()=>Number(await field('seek').inputValue())
  const labels={
    fi:['Katso hidastettuna (½×)','Keskeytä hidastus','Jatka hidastusta (½×)'],
    sv:['Visa i halv hastighet (½×)','Pausa reprisen','Fortsätt i halv hastighet (½×)'],
    en:['Review at half speed (½×)','Pause review','Resume review (½×)']
  }
  const clip=catalog.find(c=>c.id==='metsatie-1')
  const onset=clip.onset-clip.start, last=clip.deadline-clip.start
  const trials=[
    ['fi',onset-1,'0,02 s ennen aikavälin alkua','Havainto ennen vaaran kehittymistä'],
    ['en',last,'3.80 s from the start of the window','You spotted the hazard in time'],
    ['sv',last+1,'0,02 s efter intervallets slut','Du upptäckte faran för sent'],
    ['fi',null,null,'Havainto jäi tekemättä'],
  ]
  for (const [language,tick,offset,result] of trials) {
    await page.evaluate(({language,id})=>{
      const el=id=>document.getElementById(id)
      const choose=(id,value)=>{
        el(id).value=value
        el(id).dispatchEvent(new Event('change',{bubbles:true}))
      }
      el('open-settings').click()
      choose('settings-language',language)
      document.querySelector('#settings form[method="dialog"] button').click()
      el('open-clips').click()
      choose('clip-select',id)
    },{language,id:clip.id})
    await page.waitForFunction(()=>!document.getElementById('clip-start').disabled,null,{polling:25})
    await click('start')
    // Let the first render establish the clock before consuming any clip frames.
    await click('pause')
    await advance(1)
    await click('pause')
    assert.ok(await field('timing').isHidden())
    assert.ok(await field('review').isHidden())
    // The browser may deliver the settings dialog's queued close after the
    // first cockpit frame. It must not restore the exercise menu underneath.
    await page.locator('#settings').evaluate(dialog=>dialog.dispatchEvent(new Event('close')))
    await checkPlayback(page)
    if (tick!==null) {
      await advance(tick)
      await click('react')
    }
    await advance(550)
    assert.equal(await field('result').innerText(),result)
    assert.equal(await field('marker').isVisible(),tick!==null)
    assert.equal(await field('offset').isVisible(),tick!==null)
    if(tick!==null) {
      assert.ok((await field('offset').innerText()).includes(offset),await field('offset').innerText())
      await click('response')
      assert.equal(Number(await field('seek').inputValue()),tick)
    }
    const max=Number(await field('seek').getAttribute('max'))
    const [left,width,marker]=await page.evaluate(()=>{
      const interval=document.querySelector('#clip-interval').style
      return [interval.left,interval.width,document.querySelector('#clip-marker').style.left].map(parseFloat)
    })
    assert.ok(Math.abs(left-100*onset/max)<.001 && Math.abs(width-100*(last-onset)/max)<.001)
    if(tick!==null) assert.ok(Math.abs(marker-100*tick/max)<.001)
    await click('cue')
    assert.equal(Number(await field('seek').inputValue()),onset)
    await field('deadline').focus()
    await page.keyboard.press('Enter')
    await advance(1)
    assert.equal(Number(await field('seek').inputValue()),last)
    const value=language==='en'?'6.10 s':'6,10 s'
    assert.equal(await field('seek').getAttribute('aria-valuetext'),value)
    assert.ok((await field('window').innerText()).endsWith(value))
    assert.ok(await page.evaluate(()=>{
      const rect=selector=>document.querySelector(selector).getBoundingClientRect()
      const view=rect('.viewport'), button=rect('#clip-deadline')
      return view.top>=0 && view.bottom<=button.top && button.bottom<=innerHeight && document.documentElement.scrollWidth<=innerWidth
    }),'Both cockpit and keyboard-focused control should be visible')
    const [play,pause,resume]=labels[language]
    const review=field('review')
    const progress=await field('progress').innerText()
    const first=Math.min(tick??onset,onset)-60
    const end=Math.min(max,Math.max(tick??last,last)+60)
    assert.equal(await review.innerText(),play)
    await review.focus()
    await page.keyboard.press('Enter')
    assert.equal(await position(),first)
    assert.equal(await review.innerText(),pause)
    await advance(60)
    assert.equal(await position(),first+30)
    await checkPlayback(page)
    assert.ok(await page.locator('#speed').evaluate(speed=>{
      const value=speed.getBoundingClientRect(), unit=speed.nextElementSibling.getBoundingClientRect()
      return unit.left>=value.right && unit.top<value.bottom && unit.bottom>value.top
    }),'Speed and km/h should remain on the same line')
    if (process.env.HAZARD_REVIEW_SHOTS) {
      await page.screenshot({path:'output/hazard-review-'+language+'.png'})
    }
    assert.ok(await field('track').evaluate(track=>{
      const view=document.querySelector('#viewport').getBoundingClientRect()
      return track.getBoundingClientRect().top>=view.bottom+5
    }),'The instrument row must not cover the timing interval or response marker')
    assert.ok(await review.evaluate(button=>{
      const box=button.getBoundingClientRect()
      return box.bottom<=innerHeight && button.contains(document.elementFromPoint(box.left+box.width/2,box.top+2))
    }),'Pause must remain accessible below the recording')
    await page.keyboard.press('Enter')
    await advance(60)
    assert.equal(await position(),first+30)
    assert.equal(await review.innerText(),resume)
    await click('review')
    await advance(20)
    await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
    await advance(60)
    assert.equal(await position(),first+40)
    await click('review')
    await advance(900)
    assert.equal(await position(),end)
    assert.equal(await review.innerText(),play)
    assert.equal(await field('result').innerText(),result)
    assert.equal(await field('progress').innerText(),progress)
    await click('review')
    await click('cue')
    await advance(60)
    assert.equal(await position(),onset)
    await click('review')
    await field('seek').focus()
    await page.keyboard.press('ArrowRight')
    await advance(60)
    assert.equal(await position(),first+1)
    assert.equal(await review.innerText(),play)
    await click('review')
    if(tick===null) {
      await click('start')
      await advance(onset)
      await click('react')
      await advance(550)
      await click('response')
      assert.equal(await position(),onset)
    }
    await click('leave')
  }
  return {trimmed:true,outcomes:trials.length,halfSpeed:true,retryAtFullSpeed:true}
}
