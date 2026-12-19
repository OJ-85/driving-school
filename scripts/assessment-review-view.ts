import type {ReviewCases} from './assessment-cases'

type Drive=ReviewCases['drives'][number]
type Decision=ReviewCases['decisions'][number]
type Task=Drive|Decision
type Answer={values:string[],compared:boolean,note:string}
const el=(id:string)=>document.getElementById(id)!
const data:ReviewCases=JSON.parse(el('cases').textContent!)
const tasks:Task[]=[...data.drives,...data.decisions]
const picker=el('case') as HTMLSelectElement
const slider=el('slider') as HTMLInputElement
const comment=el('comment') as HTMLTextAreaElement
const form=el('form') as HTMLFormElement
const progress=el('progress') as HTMLProgressElement
const file=el('file') as HTMLInputElement
const hidden=(id:string,value:boolean)=>el(id).toggleAttribute('hidden',value)
const disabled=(id:string,value:boolean)=>el(id).toggleAttribute('disabled',value)
const seconds=(tick:number)=>(tick/data.hz).toLocaleString('fi',{maximumFractionDigits:2})+' s'
const missing='Ei näyttöä'
const choices=(task:Task)=>'frames' in task?['1','2','3','4','5',missing]:['Hyväksytty','Hylätty']
const expected=(task:Task)=>'frames' in task?task.scores.map(s=>s.grade?.toString() ?? missing):[task.reason?'Hylätty':'Hyväksytty']
const title=(task:Task)=>task.id+' · '+('frames' in task?task.title:'Koeajon päätös')
const answers:Answer[]=tasks.map(task=>({values:expected(task).map(()=>''),compared:false,note:''}))
let index=0,dirty=false,zoom=false,animation=0
const differs=(n:number)=>answers[n].compared && expected(tasks[n]).some((grade,i)=>answers[n].values[i]!==grade)

function node<K extends keyof HTMLElementTagNameMap>(tag:K,text:string) {
  const item=document.createElement(tag)
  item.textContent=text
  return item
}
function refresh() {
  const count=answers.filter(a=>a.compared).length
  const mismatches=tasks.filter((_,i)=>differs(i)).length
  progress.max=tasks.length
  progress.value=count
  el('summary').textContent=count+' / '+tasks.length+' vertailtu · '+mismatches+' poikkeavaa tapausta'
  tasks.forEach((task,i)=>{
    const state=differs(i)?'Ero':answers[i].compared?'Sama':answers[i].values.some(Boolean)||answers[i].note?'Kesken':'Avoin'
    picker.options[i].textContent=title(task)+' · '+state
  })
  disabled('prev',index===0)
  disabled('next',index===tasks.length-1)
  disabled('differences',!mismatches)
}

function pause() {
  cancelAnimationFrame(animation)
  animation=0
  el('play').textContent='Toista'
}
function moment(tick:number,label:string) {
  const button=node('button',seconds(tick)+' · '+label)
  button.dataset.tick=String(tick)
  button.onclick=()=>{
    pause()
    seek(tick)
    if(el('events').contains(button)) {
      slider.focus({preventScroll:true})
      el('visual').scrollIntoView({block:'start'})
    }
  }
  return button
}
function roads(task:Drive) {
  const {width,bay,car}=data.geometry
  const half=width/2
  // The paths use metres, with positive z pointing down the page.
  const svg=el('roads')
  svg.replaceChildren()
  function path(d:string,line=false) {
    const item=document.createElementNS('http://www.w3.org/2000/svg','path')
    item.setAttribute('d',d)
    if(line) {
      item.setAttribute('stroke','#fff')
      item.setAttribute('stroke-dasharray','2 1.8')
      item.setAttribute('stroke-width','.13')
    }
    svg.append(item)
  }
  path('M-'+half+' -100h'+width+'v200h-'+width+'Z')
  if(task.world==='street') {
    path('M-100 -'+half+'h200v'+width+'h-200Z')
    path('M0 '+half+'V100M0 -'+half+'V-100M'+half+' 0H100M-'+half+' 0H-100',true)
  } else {
    path('M'+half+' '+bay.nearZ+'h'+bay.width+'V'+bay.farZ+'H'+half+'Z')
    path('M0 -100V100',true)
  }
  const shape=el('vehicle').querySelector('rect')!
  for(const [key,value] of Object.entries({x:-car.x,y:-car.y,width:2*car.x,height:2*car.y})) shape.setAttribute(key,String(value))
}

function seek(tick:number) {
  const task=tasks[index]
  if(!('frames' in task)) return
  const frame=task.frames[tick]
  slider.valueAsNumber=tick
  el('clock').textContent=seconds(tick)+' / '+seconds(task.frames.length-1)
  slider.setAttribute('aria-valuetext',seconds(tick))
  document.querySelectorAll<HTMLButtonElement>('[data-tick]').forEach(item=>{
    if(Number(item.dataset.tick)===tick) item.setAttribute('aria-current','time')
    else item.removeAttribute('aria-current')
  })
  const readings=el('instruments')
  readings.replaceChildren()
  function read(label:string,value:string) {
    const row=document.createElement('div')
    row.append(node('b',label),value)
    readings.append(row)
  }
  if(frame.cabin) {
    el('cabin').replaceChildren(...frame.cabin.map(text=>node('span',text)))
    read('Katse',frame.gaze)
    return
  }
  const speed=(v:number)=>(3.6*v).toLocaleString('fi',{maximumFractionDigits:1})+' km/h'
  const transform=(pose:{x:number,z:number,heading:number})=>'translate('+pose.x+' '+pose.z+') rotate('+pose.heading*180/Math.PI+')'
  el('map').setAttribute('viewBox',zoom?[frame.x-10,frame.z-10,20,20].join(' '):
    task.world==='street'?'-24 -24 62 62':'-23 4 54 54')
  el('own').setAttribute('transform',transform(frame))
  hidden('indicator',frame.signal!=='left')
  read('Oma auto',speed(frame.speed))
  hidden('other',!frame.traffic)
  if(frame.traffic) {
    const car=frame.traffic
    el('other').setAttribute('transform',transform(car))
    hidden('braking',!car.braking)
    read('Toinen auto',speed(car.speed)+(car.braking?' · Jarruttaa':''))
  }
  el('gap').setAttribute('d',frame.gap && frame.gap.distance<=10 ? frame.gap.path : '')
  if(frame.gap) {
    const m=frame.gap.distance
    read('Autojen väli',m>=1 ? m.toLocaleString('fi',{maximumFractionDigits:1})+' m' :
      (m>0 && m<.01 ? 'alle 1' : Math.round(m*100))+' cm')
  }
  read('Katse',frame.gaze)
  read('Vilkku',frame.signal==='left'?'Vasen':'Pois')
}

function showTask(task:Task) {
  hidden('drive',!('frames' in task))
  el('exam').replaceChildren()
  if('frames' in task) {
    el('brief').textContent=task.brief
    if(task.road) {
      const peak=Math.max(...task.frames.map(f=>f.speed*3.6)).toLocaleString('fi',{maximumFractionDigits:1})
      el('brief').append(node('br',''),node('b',task.road.name+' · Rajoitus '+task.road.limit+' km/h · Suurin nopeus '+peak+' km/h'))
    }
    slider.max=String(task.frames.length-1)
    hidden('map',task.world==='course')
    hidden('zoom',task.world==='course')
    hidden('cabin',task.world!=='course')
    zoom=false
    el('zoom').setAttribute('aria-pressed','false')
    if(task.world!=='course') roads(task)
    el('moments').replaceChildren(...task.observations.map(o=>moment(o.tick,o.label)))
    seek(0)
  } else {
    el('brief').textContent='Kuvitteellinen tulos. Arvioi päätös annettujen arvosanojen ja tilanteen perusteella.'
    for(const [i,grade] of task.grades.entries()) {
      const row=node('div','')
      row.className='row rating'
      row.append(node('span',data.areas[i]),node('b',String(grade)))
      el('exam').append(row)
    }
    el('exam').append(node('p','Välitön vaaratilanne · '+(task.danger?'Kyllä':'Ei')),
      node('p','Vastaanottaja keskeytti ajon · '+(task.interrupted?'Kyllä':'Ei')))
  }
}

function showAssessment() {
  const task=tasks[index],answer=answers[index]
  const labels='frames' in task ? data.areas : ['Koeajon tulos']
  el('ratings').replaceChildren()
  el('events').replaceChildren()
  el('heading').textContent=answer.compared?'Vertailu':'Oma arvio'
  el('help').textContent=answer.compared ? (differs(index)?'Arviot poikkeavat toisistaan.':'Arviot vastaavat toisiaan.') :
    'frames' in task?'Arvioi jokainen osa-alue asteikolla 1–5. Valitse ”Ei näyttöä”, jos ajosta ei voi päätellä osaamista.':'Valitse oma päätöksesi ennen vertailua.'
  for(const [i,label] of labels.entries()) {
    const row=node('div','')
    row.className='rating'
    const select=document.createElement('select')
    const name=node('label',label)
    name.htmlFor=select.id='rating-'+i
    select.required=true
    select.add(new Option('Valitse',''))
    for(const choice of choices(task)) select.add(new Option(choice,choice))
    select.value=answer.values[i]
    select.disabled=answer.compared
    select.onchange=()=>{answer.values[i]=select.value;changed()}
    row.append(name,select)
    if(answer.compared) {
      const game=expected(task)[i],different=answer.values[i]!==game
      const result=node('strong',(different?'Ero':'Sama')+' · '+(game===missing ? 'Peli ei antanut arvosanaa' : 'Pelin arvio '+game))
      if(different) result.className='different'
      if('frames' in task) {
        const {strength,worst}=task.scores[i]
        if(worst) result.append(' · '+seconds(worst.tick)+' '+worst.title)
        else if(strength) result.append(' · '+strength)
      } else if(task.reason) result.append(' · '+task.reason)
      row.append(result)
    }
    el('ratings').append(row)
  }
  if(answer.compared && 'frames' in task) {
    el('events').append(node('h2','Pelin havainnot'))
    if(!task.events.length) el('events').append(node('p','Ei kirjattuja virheitä.'))
    for(const event of task.events) {
      const section=node('section','')
      section.append(moment(event.tick,event.title))
      if(event.measured!==undefined) section.append(moment(event.measured,'Mitattu väli'))
      section.append(node('p',event.severity+' · '+event.area),
        node('p',event.tip),node('small',event.section+(event.lawCheckedOn?' · Tarkistettu '+event.lawCheckedOn:'')))
      el('events').append(section)
    }
  }
  hidden('compare',answer.compared)
  comment.value=answer.note
}

function changed() {
  dirty=true
  el('status').textContent=''
  refresh()
}
function openCase(n:number) {
  pause()
  el('status').textContent=''
  picker.selectedIndex=index=n
  el('title').textContent=title(tasks[n])
  showTask(tasks[n])
  showAssessment()
  refresh()
}
form.onsubmit=event=>{
  event.preventDefault()
  pause()
  answers[index].compared=true
  showAssessment()
  changed()
  el('status').textContent='Oma arvio on lukittu. Voit täydentää perusteluja.'
  el('heading').focus()
}
comment.oninput=()=>{answers[index].note=comment.value;changed()}
picker.onchange=()=>openCase(picker.selectedIndex)
el('next').onclick=()=>openCase(index+1)
el('prev').onclick=()=>openCase(index-1)
el('differences').onclick=()=>{
  for(let offset=1;offset<=tasks.length;offset++) {
    const n=(index+offset)%tasks.length
    if(differs(n)){openCase(n);break}
  }
}
slider.oninput=()=>{pause();seek(slider.valueAsNumber)}
el('zoom').onclick=()=>{
  zoom=!zoom
  el('zoom').setAttribute('aria-pressed',String(zoom))
  seek(slider.valueAsNumber)
}
el('play').onclick=()=>{
  if(animation) return pause()
  const last=Number(slider.max)
  const start=slider.valueAsNumber===last ? 0 : slider.valueAsNumber
  const time=performance.now()
  el('play').textContent='Tauko'
  function render(now:number) {
    const tick=Math.min(last,start+Math.floor(Math.max(0,now-time)*data.hz/1000))
    seek(tick)
    if(tick===last) pause()
    else animation=requestAnimationFrame(render)
  }
  animation=requestAnimationFrame(render)
}

const format='ajovuoro-arviointi-1'
el('save').onclick=()=>{
  const results=tasks.map((task,i)=>{
    const answer=answers[i]
    const game=answer.compared ? expected(task) : undefined
    const labels='frames' in task?data.areas:['Koeajon tulos']
    const differences=game && labels.filter((_,j)=>game[j]!==answer.values[j])
    return {id:task.id,title:title(task),labels,...answer,game,differences}
  })
  const blob=new Blob([JSON.stringify({format,version:data.version,results},null,2)],{type:'application/json'})
  const link=document.createElement('a')
  link.download='arviot-'+data.version.slice(0,12)+'.json'
  link.href=URL.createObjectURL(blob)
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
  dirty=false
  el('status').textContent='Tarkista, että arviotiedosto on latauksissa ennen sulkemista.'
}

el('load').onclick=()=>file.click()
file.onchange=async()=>{
  const selected=file.files?.[0]
  if(!selected) return
  file.value=''
  pause()
  try {
    if(selected.size>512000) throw Error()
    const saved=JSON.parse(await selected.text())
    if(saved?.format!==format || !Array.isArray(saved.results) || saved.results.length!==tasks.length) throw Error()
    if(saved.version!==data.version) {
      el('status').textContent='Arviot on tehty eri aineistoversiolla. Nykyiset arviot säilyivät.'
      return
    }
    // Validate the entire file before replacing anything. Recompute the game
    // side and differences from the embedded material, never from the notes.
    const restored=tasks.map((task,i):Answer=>{
      const row=saved.results[i]
      if(row?.id!==task.id || typeof row.compared!=='boolean' || typeof row.note!=='string' || row.note.length>1600 ||
        !Array.isArray(row.values) || row.values.length!==answers[i].values.length ||
        !row.values.every((v:string)=>choices(task).includes(v) || (!row.compared && v===''))) throw Error()
      return {values:row.values,compared:row.compared,note:row.note}
    })
    if(dirty && !confirm('Korvataanko lataamattomat arviot tiedoston sisällöllä?')) return
    answers.splice(0,answers.length,...restored)
    dirty=false
    openCase(Math.max(0,answers.findIndex(a=>!a.compared)))
    el('status').textContent='Arviot avattu.'
  } catch {
    el('status').textContent='Tarkista arviotiedosto. Nykyiset arviot säilyivät.'
  }
}
addEventListener('beforeunload',event=>{
  if(dirty){event.preventDefault();event.returnValue=true}
})
el('version').textContent=data.version
for(const task of tasks) picker.add(new Option(title(task),task.id))
openCase(0)
