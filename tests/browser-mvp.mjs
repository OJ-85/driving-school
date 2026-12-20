import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

// Specification order. Pin one exercise-specific event on the authored seed,
// so two equally wrong replays cannot pass by agreeing with each other.
const cases=[
  ['departure','Vasen katve jäi tarkistamatta',10,'Turvallinen liikkeellelähtö','Tarkista vielä, että kaistalla on tilaa'],
  ['empty','Sivukatujen tarkistus jäi kesken',192,'Risteyksen ylitys onnistui','Molemmat suunnat tarkistettu'],
  ['right','Risteävä auto joutui jarruttamaan',217,'Tilaa oikealta tulevalle','Viimeinen auto ohitti ajolinjasi'],
  ['yield','Törmäys risteyksessä',199,'Risteyksen ylitys onnistui'],
  ['stop','Pysäytysviiva ylittyi pysähtymättä',184,'Risteyksen ylitys onnistui','Viimeinen auto ohitti ajolinjasi'],
  ['pedestrian','Osuma jalankulkijaan',211,'Turvallinen suojatien ohitus','vastakkaisella jalkakäytävällä'],
  ['stopped-at-crossing','Pysähtynyt auto ohitettiin pysähtymättä',202,'Turvallinen suojatien ohitus','vastakkaisella jalkakäytävällä'],
  ['cycle-turn','Osuma pyöräilijään',238,'Turvallinen oikea käännös','Pyöräilijä ylitti'],
  ['left-turn','Osuma vastaantulevaan autoon',222,'Turvallinen vasen käännös'],
  ['roundabout','Ympyrässä ajava joutui jarruttamaan',125,'Turvallinen ajo kiertoliittymässä','Auto ohitti liittymäsi'],
  ['narrow-street','Osuma pysäköityyn autoon',177,'Turvallinen kohtaaminen'],
  ['school-zone','Vauhti lasten lähellä',225,'Turvallinen koulun ohitus'],
]

// Runs in the page. Only the clock, keyboard and visible dashboard are used.
function drive({task,correct,resume}) {
  const el=id=>document.getElementById(id)
  const held=new Set()
  function key(code,on) {
    if(held.has(code)===on) return
    if(on) held.add(code)
    else held.delete(code)
    window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,bubbles:true}))
  }
  window.advance()
  const gl=document.querySelector('canvas').getContext('webgl2')
  const crossing=task==='pedestrian' || task==='stopped-at-crossing'
  const turn=task==='cycle-turn' || task==='left-turn'
  let go=false,braking=false,signalled=false,returnChecked=false
  for(let t=0;t<2400 && el('review').hidden;t++) {
    const cue=el('description').textContent
    const speed=Number(el('speed').textContent)
    if(correct || turn) {
      key('KeyA',cue.startsWith('Ohjaa vasemmalle'))
      key('KeyD',cue.startsWith('Ohjaa oikealle'))
    }
    if(!correct) {
      // Stay in the lane through turns to reach the actual conflict.
      key('ArrowUp',!turn || speed<(task==='cycle-turn'?18:25))
    } else {
      const tip=el('bend-speed')
      let cap=tip.hidden ? Number(el('speed-limit').textContent)-2 : Number(tip.textContent.match(/(\d+) km\/h/)?.[1])
      if(resume && cue.includes(resume)) go=true
      if(task==='stop') braking ||= cue.includes('Keulasta viivaan') && /\b2 m\b/.test(cue)
      else if(task==='stopped-at-crossing') braking ||= cue.includes('pakettiauton etureunaan') && /\b5 m\b/.test(cue)
      else braking=true

      if(task==='yield' || task==='left-turn') {
        // Fixed-seed gaps in continuing cross traffic and the oncoming lane.
        go=t>=30
      }
      if(crossing || task==='yield') {
        key('ArrowLeft',t<10)
        key('ArrowRight',t>=10 && t<20)
      } else {
        key('ArrowLeft',cue.includes('←'))
        key('ArrowRight',!cue.includes('←') && cue.includes('→'))
      }
      if(task==='departure' || task==='left-turn') {
        key('Digit1',t===5)
        key('KeyQ',t===10)
        key('KeyZ',t===(task==='departure'?23:2))
      } else if(task==='cycle-turn') {
        key('Digit3',t===5)
        key('KeyE',t===10)
        key('KeyX',t===16)
      } else if(task==='narrow-street') {
        const clear=!cue.startsWith('Pysy omalla puolellasi')
        key('Digit1',t===0)
        key('KeyQ',t===1)
        key('KeyZ',clear && !go)
        go=clear
        const mirror=cue.includes('Tarkista oikea peili')
        key('Digit3',mirror && !returnChecked)
        key('KeyE',mirror && returnChecked)
        returnChecked ||= mirror
      } else if(task==='school-zone') {
        go ||= speed<=17
        cap=16
      }
      if(task==='roundabout' || task==='narrow-street') {
        const signal=cue.includes(task==='roundabout'?'Ensimmäinen liittymä ohitettu':'Autorivi ohitettu')
        key('KeyX',signal && !signalled)
        signalled ||= signal
      }
      key('ArrowDown',!go && braking)
      key('ArrowUp',go && speed<cap)
    }
    window.advance()
    // Drain queued frames periodically on slower GPUs.
    if(t%24===23) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
  }
  for(const code of held) key(code,false)
  if(gl.isContextLost()) throw Error('WebGL context lost')
  if(el('review').hidden) throw Error('Unfinished drive: '+el('description').textContent)
}

export async function verifyExercises(page,base) {
  const {by,click,text,ready,savedReplay}=await replayBrowser(page)
  async function attempt(task,correct,resume) {
    await page.goto(base+'?seed=fixed')
    await ready()
    await click('solo-mode')
    await by('exercise').selectOption('koivula-'+task)
    if(task==='yield') await by('traffic-density').selectOption('busy')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(drive,{task,correct,resume})
    const title=await text('feedback-title')
    await click('review')
    await page.evaluate(()=>window.advance())
    await by('replay-tools').waitFor()
    return title
  }
  async function seekMistake(mistake) {
    const jump=by('rule-events').getByRole('button',{name:new RegExp(mistake)})
    assert.equal(await jump.count(),1,await text('rule-events'))
    await jump.evaluate(button=>{button.click(); window.advance()})
    return Number(await by('timeline').inputValue())
  }
  const samples=[],failures=[]
  for(const [task,mistake,tick,expected,resume] of cases) {
    try {
      await attempt(task,false)
      const liveTick=await seekMistake(mistake)
      assert.equal(liveTick,tick)
      await savedReplay()
      const savedTick=await seekMistake(mistake)
      assert.equal(savedTick,liveTick)
      const result=await attempt(task,true,resume)
      assert.equal(result,expected)
      assert.equal(await text('rule-events'),'')
      const sample={id:'koivula-'+task,mistake,liveTick,savedTick,result}
      samples.push(sample)
      console.log(JSON.stringify(sample))
    } catch(error) {
      console.error(task,error)
      failures.push(task)
    }
  }
  assert.deepEqual(failures,[])
  return samples
}
