import type { ReviewBank } from './theory-review'

type Question = ReviewBank['questions'][number]
type Note = {state:'open'|'ok'|'fix', text:string}
const byId = <T extends HTMLElement = HTMLElement>(id:string) => document.getElementById(id) as T
const {questions,images,version,kindNames,references} = JSON.parse(byId('bank').textContent!) as ReviewBank
byId('bank').remove()
const search = byId<HTMLInputElement>('search')
const kind = byId<HTMLSelectElement>('kind')
const source = byId<HTMLSelectElement>('source')
const filter = byId<HTMLSelectElement>('filter')
const decision = byId<HTMLSelectElement>('decision')
const notes = byId<HTMLTextAreaElement>('notes')
const dialog = document.querySelector('dialog')!
const upload = byId<HTMLInputElement>('load')
const previous = byId<HTMLButtonElement>('previous')
const next = byId<HTMLButtonElement>('next')
const names = {fi:'Suomi',sv:'Svenska',en:'English'}
const zoomIn = {fi:'Suurenna kuva',sv:'Förstora bilden',en:'Enlarge image'}
const correct = {fi:'Oikea vastaus',sv:'Rätt svar',en:'Correct answer'}
const index = questions.map(q => [q.id,q.scenario,q.clip,q.reading?.title,...q.versions.flatMap(v =>
  [v.prompt,...v.choices,v.explanation,v.detail,v.source.title,...v.images.map(i => i.description)]
)].join(' ').toLowerCase())
let entries = new Map<string,Note>()
let current = 0
let dirty = false
let revision = 0

function element<K extends keyof HTMLElementTagNameMap>(tag:K, text:string) {
  const node = document.createElement(tag)
  node.textContent = text
  return node
}

function link(source:{title:string,url:string}) {
  const a = element('a',source.title)
  a.href = source.url
  a.target = '_blank'
  a.rel = 'noopener noreferrer'
  return a
}

function column(q:Question, v:Question['versions'][number]) {
  const article = document.createElement('article')
  article.lang = v.language
  const heading = element('div',names[v.language])
  heading.className = 'tag'
  article.append(heading,element('h3',v.prompt))
  for (const {name,label,description} of v.images) {
    const figure = document.createElement('figure')
    const button = document.createElement('button')
    const image = new Image()
    image.alt = description
    image.src = images[name]
    button.setAttribute('aria-label',zoomIn[v.language]+' · '+(label || description))
    button.append(image)
    button.onclick = () => {
      const zoom = dialog.querySelector('img')!
      zoom.src = image.src
      zoom.lang = v.language
      zoom.alt = description
      dialog.showModal()
    }
    if (label) figure.append(element('strong',label))
    figure.append(button,element('figcaption',description))
    article.append(figure)
  }
  if (q.kind === 'risk') article.append(element('p',v.detail))
  const list = document.createElement('ol')
  v.choices.forEach((choice,i) => {
    const item = element('li',choice)
    if (i === q.correct) {
      item.className = 'correct'
      item.append(element('strong','✓ '+correct[v.language]))
    }
    list.append(item)
  })
  article.append(list,element('p',v.explanation))
  if (q.kind === 'text') {
    const goal = element('p',v.detail)
    goal.className = 'muted'
    article.append(goal)
  }
  article.append(link(v.source))
  if (q.reading) {
    const reading = link(q.reading)
    reading.lang = 'fi'
    article.append(reading)
  }
  return article
}

function progress() {
  const states = [...entries.values()].map(entry => entry.state)
  const ok = states.filter(state => state === 'ok').length
  const fix = states.filter(state => state === 'fix').length
  byId('progress').textContent = 'Avoimia '+(questions.length-ok-fix)+' · Korjattavia '+fix+' · Hyväksyttyjä '+ok
}

function sourceMatches(id:string) {
  const keys = references[id]
  switch (source.value) {
    case '': return true
    case 'dated': return !!keys
    case 'missing': return !keys
    default: return keys?.includes(source.value)
  }
}

function matches() {
  const term = search.value.trim().toLowerCase()
  return questions.flatMap((q,i) =>
    (!kind.value || q.kind === kind.value) && (!filter.value || (entries.get(q.id)?.state ?? 'open') === filter.value)
    && sourceMatches(q.id) && index[i].includes(term) ? [i] : [])
}

function navigation(results:number[]) {
  // Keep the editor open when a new decision moves this question outside the filter.
  const at = results.indexOf(current)
  previous.disabled = !results.some(i => i < current)
  next.disabled = !results.some(i => i > current)
  byId('position').textContent = at < 0 && current >= 0 ? 'Haun ulkopuolella · '+results.length+' osumaa'
    : (at+1)+' / '+results.length
}

function show(direction = 0) {
  const results = matches()
  const target = direction > 0 ? results.find(i => i > current)
    : direction < 0 ? results.filter(i => i < current).pop() : results[0]
  current = target ?? -1
  navigation(results)
  byId('review').hidden = current < 0
  byId('empty').hidden = current >= 0
  const q = questions[current]
  if (!q) return
  byId('type').textContent = kindNames[q.kind]
  byId('question').textContent = q.id
  byId('references').textContent = references[q.id]
    ? 'Seuratut viitteet · '+references[q.id].join(', ')
    : 'Lakiviitteen tarkistuspäivä puuttuu rekisteristä.'
  byId('scenario').textContent = q.clip
    ? 'Katso pelin Riskiklipit-valikosta myös tallenne ”'+q.scenario+'” ('+q.clip+'). Tässä näkyy sanallinen kuvaus.'
    : 'Ajoharjoitus · '+q.scenario
  decision.value = entries.get(q.id)?.state ?? 'open'
  notes.value = entries.get(q.id)?.text ?? ''
  byId('languages').replaceChildren(...q.versions.map(v => column(q,v)))
}

function message(text:string,error = false) {
  byId('message').textContent = text
  byId('message').classList.toggle('error',error)
}

function edit() {
  const id = questions[current].id
  if (decision.value === 'open' && !notes.value) entries.delete(id)
  else entries.set(id,{state:decision.value as Note['state'],text:notes.value})
  dirty = true
  revision++
  message('Muutoksia viemättä. Vie merkinnät ennen sulkemista.')
  progress()
  navigation(matches())
}

function exportNotes() {
  const data = JSON.stringify({version,entries:[...entries].map(([id,note]) => ({id,...note}))},null,2)
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([data],{type:'application/json'}))
  a.download = 'teoriatarkastus-'+version.slice(0,12)+'.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href),30000)
  dirty = false
  message('Lataus käynnistetty. Tarkista tiedosto ennen sulkemista.')
}

function readNotes(text:string) {
  const data = JSON.parse(text)
  if (data.version !== version) throw Error()
  if (!Array.isArray(data.entries) || data.entries.length > questions.length) throw Error()
  const ids = new Set(questions.map(q => q.id))
  const parsed = new Map<string,Note>()
  for (const {id,state,text} of data.entries) {
    if (!ids.delete(id) || !['open','ok','fix'].includes(state) || typeof text !== 'string' || text.length > notes.maxLength) throw Error()
    parsed.set(id,{state,text})
  }
  return parsed
}

async function importNotes() {
  const file = upload.files?.[0]
  if (!file) return
  upload.value = ''
  const start = ++revision
  try {
    if (file.size > 24*1024*1024) throw Error()
    const parsed = readNotes(await file.text())
    if (start !== revision || (entries.size || dirty) && !confirm('Korvataanko kaikki nykyiset merkinnät tiedoston merkinnöillä?')) return
    entries = parsed
    dirty = false
    message('Tuotu '+entries.size+' merkintää. Tarkista tiedot ennen hyväksyntää.')
    progress()
    clearFilters()
  } catch {
    message('Virheellinen tiedosto tai eri kysymyspankki. Merkinnät säilyivät.',true)
  }
}

function clearFilters() {
  search.value = kind.value = source.value = filter.value = ''
  show()
}
for (const [type,label] of Object.entries(kindNames)) kind.add(new Option(label,type))
const keys = [...new Set(Object.values(references).flat())]
for (const key of keys.sort(new Intl.Collator('fi',{numeric:true}).compare)) source.add(new Option(key,key))
byId('version').textContent = 'Aineisto '+version.slice(0,12)
previous.onclick = () => show(-1)
next.onclick = () => show(1)
byId('clear').onclick = clearFilters
for (const control of [search,kind,source,filter]) control.oninput = () => show()
decision.onchange = notes.oninput = edit
byId('save').onclick = exportNotes
upload.onchange = importNotes
window.addEventListener('beforeunload',event => {
  if (dirty) {
    event.preventDefault()
    event.returnValue = true
  }
})
progress()
show()
