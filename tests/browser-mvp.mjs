import assert from 'node:assert/strict'
import {replayBrowser} from './replay-browser.mjs'

// Specification order. Pin one exercise-specific event on the authored seed,
// so two equally wrong replays cannot pass by agreeing with each other.
// Each locale pins the event title, clean result and optional cue for resuming.
const cases=[
  {task:'departure',tick:10,
    fi:['Vasen katve jäi tarkistamatta','Turvallinen liikkeellelähtö','Tarkista vielä, että kaistalla on tilaa'],
    sv:['Vänster döda vinkel kontrollerades inte','Säker start från vägkanten','Kontrollera en gång till att det finns utrymme'],
    en:['Left blind spot unchecked','Safe departure from the kerb','Check once more that there is room in the lane']},
  {task:'empty',tick:192,
    fi:['Sivukatujen tarkistus jäi kesken','Risteyksen ylitys onnistui','Molemmat suunnat tarkistettu'],
    sv:['Sidogatorna kontrollerades inte åt båda hållen','Korsningen passerades säkert','Båda hållen kontrollerade'],
    en:['Side-street checks incomplete','Junction crossed safely','Both sides checked']},
  {task:'right',tick:217,
    fi:['Risteävä auto joutui jarruttamaan','Tilaa oikealta tulevalle','Viimeinen auto ohitti ajolinjasi'],
    sv:['Korsande trafik måste bromsa','Du gav bilen från höger utrymme','Den sista bilen har passerat ditt körfält'],
    en:['Crossing traffic had to brake','You gave the car from the right room','The last car has passed your lane']},
  {task:'yield',tick:199,
    fi:['Törmäys risteyksessä','Risteyksen ylitys onnistui'],
    sv:['Kollision i korsningen','Korsningen passerades säkert'],
    en:['Collision in the junction','Junction crossed safely']},
  {task:'stop',tick:184,
    fi:['Pysäytysviiva ylittyi pysähtymättä','Risteyksen ylitys onnistui','Viimeinen auto ohitti ajolinjasi'],
    sv:['Stopplinjen passerades utan stopp','Korsningen passerades säkert','Den sista bilen har passerat ditt körfält'],
    en:['Stop line crossed without stopping','Junction crossed safely','The last car has passed your lane']},
  {task:'pedestrian',tick:211,
    fi:['Osuma jalankulkijaan','Turvallinen suojatien ohitus','vastakkaisella jalkakäytävällä'],
    sv:['Kollision med fotgängaren','Säker passage av övergångsstället','på gångbanan på andra sidan'],
    en:['Collision with the pedestrian','Pedestrian crossing passed safely','on the far pavement']},
  {task:'stopped-at-crossing',tick:202,
    fi:['Pysähtynyt auto ohitettiin pysähtymättä','Turvallinen suojatien ohitus','vastakkaisella jalkakäytävällä'],
    sv:['Du körde förbi den stannade bilen utan att stanna','Säker passage av övergångsstället','på gångbanan på andra sidan'],
    en:['You passed the stopped vehicle without stopping','Pedestrian crossing passed safely','on the far pavement']},
  {task:'cycle-turn',tick:238,
    fi:['Osuma pyöräilijään','Turvallinen oikea käännös','Pyöräilijä ylitti'],
    sv:['Kollision med cyklisten','Säker högersväng','Cyklisten har korsat'],
    en:['Collision with the cyclist','Safe right turn','The cyclist has crossed']},
  {task:'left-turn',tick:222,
    fi:['Osuma vastaantulevaan autoon','Turvallinen vasen käännös'],
    sv:['Kollision med en mötande bil','Säker vänstersväng'],
    en:['Collision with an oncoming car','Safe left turn']},
  {task:'roundabout',tick:125,
    fi:['Ympyrässä ajava joutui jarruttamaan','Turvallinen ajo kiertoliittymässä','Auto ohitti liittymäsi'],
    sv:['En bil i cirkulationsplatsen måste bromsa','Säker körning i cirkulationsplatsen','Bilen har passerat din infart'],
    en:['A driver on the roundabout had to brake','Roundabout passed safely','The car has passed your entrance']},
  {task:'narrow-street',tick:177,
    fi:['Osuma pysäköityyn autoon','Turvallinen kohtaaminen'],
    sv:['Kollision med en parkerad bil','Säkert möte'],
    en:['Collision with a parked car','Safe meeting on the narrow street']},
  {task:'school-zone',tick:225,
    fi:['Vauhti lasten lähellä','Turvallinen koulun ohitus'],
    sv:['För hög fart nära barnen','Du passerade skolan tryggt'],
    en:['Too fast near the children','You passed the school safely']},
]

const cues={
  fi:{left:'Ohjaa vasemmalle',right:'Ohjaa oikealle',line:'Keulasta viivaan',van:'pakettiauton etureunaan',slow:'Jarruta (',
    wait:'Pysy omalla puolellasi',mirror:'Tarkista oikea peili',shoulder:'oikean olan yli',exit:'Ensimmäinen liittymä ohitettu',clear:'Autorivi ohitettu'},
  sv:{left:'Styr åt vänster',right:'Styr åt höger',line:'till linjen',van:'skåpbilens framkant',slow:'Bromsa (',
    wait:'Håll dig på din sida',mirror:'Kontrollera höger spegel',shoulder:'höger axel',exit:'passerat den första avfarten',clear:'Du har passerat bilraden'},
  en:{left:'Steer left',right:'Steer right',line:'Your front bumper',van:'front of the van',slow:'Brake (',
    wait:'Stay on your side',mirror:'Check your right mirror',shoulder:'right shoulder',exit:'passed the first exit',clear:'You have cleared the parked cars'},
}

// Runs in the page. Only the clock, keyboard and visible dashboard are used.
function drive({task,correct,resume,labels}) {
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
  let go=false,braking=false,signalled=false
  const schoolBrakes=new Set()
  for(let t=0;t<2400 && el('review').hidden;t++) {
    const cue=el('description').textContent
    const speed=Number(el('speed').textContent)
    if(correct || turn) {
      // Reproduce the original collision even when the instructor warns us to wait.
      key('KeyA',!correct && task==='left-turn' ? t>=171 : cue.startsWith(labels.left))
      key('KeyD',!correct && task==='cycle-turn' ? t>=174 : cue.startsWith(labels.right))
    }
    if(!correct) {
      // Stay in the lane through turns to reach the actual conflict.
      key('ArrowUp',!turn || speed<(task==='cycle-turn'?18:25))
    } else {
      const tip=el('bend-speed')
      let cap=tip.hidden ? Number(el('speed-limit').textContent)-2 : Number(tip.textContent.match(/(\d+) km\/h/)?.[1])
      if(resume && cue.includes(resume)) go=true
      if(task==='stop') braking ||= cue.includes(labels.line) && /\b2 m\b/.test(cue)
      else if(task==='stopped-at-crossing') braking ||= cue.includes(labels.van) && /\b5 m\b/.test(cue)
      else braking=true

      if(task==='yield' || task==='left-turn') {
        // Fixed-seed gaps in continuing cross traffic and the oncoming lane.
        go=t>=30
      }
      if(crossing) {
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
        const clear=!cue.startsWith(labels.wait)
        key('Digit1',t===0)
        key('KeyQ',t===1)
        key('KeyZ',clear && !go)
        go=clear
        key('Digit3',cue.includes(labels.mirror))
        key('KeyE',cue.includes(labels.shoulder))
      } else if(task==='school-zone') {
        // Brake separately for the posted limit and the exercise target.
        braking=cue.startsWith(labels.slow)
        if(braking) schoolBrakes.add(cue.includes('20 km/h')?'gate':'sign')
        go=!braking
        cap=cue.includes('20 km/h')?17:26
      }
      if(task==='roundabout' || task==='narrow-street') {
        const signal=task==='roundabout' ? cue.includes('(X)') : cue.includes(labels.clear)
        if(task==='roundabout' && signal && (!cue.includes(labels.exit) || signalled))
          throw Error('Early or repeated exit signal prompt')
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
  if(correct && task==='school-zone' && schoolBrakes.size!==2) throw Error('Missing a school braking prompt')
}

export async function verifyExercises(page,base,language='fi') {
  const {by,click,text,ready,reload,savedReplay}=await replayBrowser(page)
  const ids=cases.map(({task})=>'koivula-'+task)
  const packTitle={fi:'Koivulan 12 perusharjoitusta',sv:'12 grundövningar i Koivula',en:'12 core drives in Koivula'}[language]
  async function progress(completed) {
    await click('open-history')
    await by('koivula-progress-title').waitFor()
    assert.ok((await text('koivula-progress-title')).startsWith(packTitle+' · '+completed+'/12 '))
    assert.ok((await text('finland-progress-title')).includes('0/20'))
    await click('koivula-progress-title')
    assert.equal(await by('continue-koivula').isVisible(),completed<ids.length)
  }
  async function checkLocale() {
    assert.equal(await page.locator('html').getAttribute('lang'),language)
    assert.equal(await page.evaluate(()=>navigator.onLine),false)
  }
  async function attempt(task,correct,resume) {
    await page.goto(base+'?seed=fixed')
    await ready()
    await checkLocale()
    await click('solo-mode')
    const id='koivula-'+task
    if(correct) {
      await progress(ids.indexOf(id))
      await click('continue-koivula')
    } else {
      await by('exercise-pack').selectOption('koivula')
      assert.equal(await by('exercise').inputValue(),ids[0])
      await by('exercise').selectOption(id)
    }
    assert.equal(await by('exercise-pack').inputValue(),'koivula')
    assert.equal(await by('exercise-pack').locator('option:checked').textContent(),packTitle)
    assert.deepEqual(await by('exercise').locator('option').evaluateAll(options=>options.map(o=>o.value)),ids)
    assert.equal(await by('exercise').inputValue(),id)
    assert.equal(await by('traffic-density').inputValue(),task==='yield'?'busy':'')
    await page.waitForFunction(()=>!document.getElementById('primary').disabled,null,{polling:25})
    await click('primary')
    await page.evaluate(drive,{task,correct,resume,labels:cues[language]})
    const title=await text('feedback-title')
    assert.equal(await by('next-pack-exercise').isVisible(),correct && id!==ids.at(-1))
    await page.waitForFunction(()=>document.getElementById('history-save-status').hidden,null,{polling:25})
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
  for(const scenario of cases) {
    const {task,tick}=scenario
    const [mistake,expected,resume]=scenario[language]
    try {
      await attempt(task,false)
      const liveTick=await seekMistake(mistake)
      assert.equal(liveTick,tick)
      await savedReplay()
      await checkLocale()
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
  await reload()
  await checkLocale()
  await progress(ids.length)
  return samples
}
