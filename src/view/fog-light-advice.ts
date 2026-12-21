import type { LessonLanguage } from '../content/lesson-translations'
import { lawReviewLabel, ruleReviewDates, sectionLabel, trafficActEditions } from '../content/law-reviews'
import { driveHistoryText } from '../content/drive-history-text'
import type { DriveFrame } from '../sim/vehicle'
import type { KeyLabel } from '../controls/bindings'
import { replayTime } from './replay-time'

type Lights = NonNullable<DriveFrame['firstFogUseInClearWeather']>['lights']
const copy = {
  fi:{
    title:'Sumuvalot selkeällä säällä',
    front:'Sammuta etusumuvalot', rear:'Sammuta takasumuvalo', both:'Sammuta etu- ja takasumuvalot',
    used:{front:'Etusumuvalot olivat päällä.',rear:'Takasumuvalo oli päällä.',both:'Etu- ja takasumuvalot olivat päällä.'},
    rule:'Selkeällä säällä pidä sumuvalot pois päältä. Niitä saa käyttää sumussa tai voimakkaassa sateessa. Takasumuvaloa saa käyttää myös, jos ajoviiman nostama lumi, pöly tai loka vaikeuttaa olennaisesti auton näkymistä takaa.',
    note:'Harjoitusvinkki · Ei vaikuta arvosanaan', inspect:'Katso ohjaamosta',
  },
  sv:{
    title:'Dimljus i klart väder',
    front:'Släck de främre dimljusen', rear:'Släck dimbakljuset', both:'Släck dimljusen fram och bak',
    used:{front:'De främre dimljusen var tända.',rear:'Dimbakljuset var tänt.',both:'Dimljusen fram och bak var tända.'},
    rule:'Håll dimljusen släckta i klart väder. De får användas vid dimma eller kraftig nederbörd. Dimbakljuset får också användas om snö, damm eller smuts som virvlar upp från vägen gör det betydligt svårare att se bilen bakifrån.',
    note:'Övningstips · Påverkar inte betyget', inspect:'Visa från förarplatsen',
  },
  en:{
    title:'Fog lights in clear weather',
    front:'Switch off the front fog lights', rear:'Switch off the rear fog light', both:'Switch off the front and rear fog lights',
    used:{front:'The front fog lights were on.',rear:'The rear fog light was on.',both:'The front and rear fog lights were on.'},
    rule:'Keep fog lights off in clear weather. You may use them in fog or heavy precipitation. You may also use the rear fog light if snow, dust or mud stirred up from the road makes the car substantially harder to see from behind.',
    note:'Practice tip · Does not affect your grade', inspect:'View from the driver’s seat',
  },
}

export function fogLightReminder(lights: Lights, language: LessonLanguage, key: KeyLabel) {
  const keys = lights==='both' ? [key('frontFog',language),key('rearFog',language)] :
    [key(lights==='front' ? 'frontFog' : 'rearFog',language)]
  return {title:copy[language].title, tip:copy[language][lights]+' ('+keys.join(', ')+').'}
}

export function showFogLightAdvice(frame: DriveFrame, language: LessonLanguage, fromTick: number | undefined, inspect:(tick:number)=>void) {
  const box = document.getElementById('fog-light-feedback')!
  const use = frame.firstFogUseInClearWeather
  box.replaceChildren()
  box.hidden = !use
  if (!use) return
  const {tick,lights} = use
  const text = copy[language]
  const title = document.createElement('strong')
  title.textContent = text.title
  const detail = document.createElement('p')
  detail.textContent = text.used[lights]+' '+text.rule
  const jump = document.createElement('button')
  jump.type = 'button'
  jump.className = 'secondary'
  const inherited = fromTick && tick<=fromTick ? driveHistoryText[language].inherited+' · ' : ''
  jump.textContent = inherited+text.inspect+' · '+replayTime(tick,language)
  jump.onclick = () => inspect(tick)
  const act = trafficActEditions[language]
  const checked = ruleReviewDates.get('lighting.clearFog')!
  const source = document.createElement('p')
  const link = document.createElement('a')
  link.href = act.url
  link.hreflang = act.language
  link.target = '_blank'
  link.rel = 'noopener'
  link.textContent = act.title+', '+sectionLabel('49 § 4 mom.',language)
  const date = document.createElement('time')
  date.dateTime = checked
  date.textContent = lawReviewLabel(checked,language)
  source.append(link,' · ',date)
  box.append(title,document.createElement('br'),text.note,detail,jump,source)
}
