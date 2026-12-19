import { createHash } from 'node:crypto'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { transformWithEsbuild } from 'vite'
import { kindNames, localizedTheoryQuestion, theoryBank, theoryCitation, theoryExplanation } from '../src/content/theory'
import { theoryExamText } from '../src/content/theory-exam-text'
import { theoryPictureFile } from '../src/content/theory-picture-file'
import { hazardClips } from '../src/learning/hazard-catalog'
import register from '../src/content/finlex-reviews.json' with {type:'json'}
import { questionReviewDates } from '../src/content/law-reviews'
import type { LessonLanguage } from '../src/content/lesson-translations'

const directory = 'src/art/theory/'
const files = new Set(await readdir(directory))
const pictures = new Map<string,string>()
function picture(id:string, language:LessonLanguage, description:string, label = '') {
  const name = theoryPictureFile(id,language,file => files.has(file))
  if (!files.has(name)) throw Error('Missing picture '+name)
  pictures.set(name,'')
  return {name,description,label}
}

const questions = theoryBank.map(base => {
  const clip = base.kind === 'risk' && hazardClips.find(entry => entry.id === base.scene.clip)
  if (base.kind === 'risk' && !clip) throw Error('Missing clip '+base.scene.clip)
  const versions = (['fi','sv','en'] as const).map(language => {
    const {question:q, language:actual} = localizedTheoryQuestion(base,language)
    if (actual !== language) throw Error('Missing '+language+' for '+q.id)
    const choices = q.kind === 'picture' ? theoryExamText[language].yesNo : q.choices
    if (!choices[q.correct]) throw Error('Invalid answer for '+q.id)
    const images = q.kind === 'picture'
      ? [picture(q.id,language,q.scene.description,q.comparison?.primaryLabel)] : []
    if (q.kind === 'picture' && q.comparison) {
      const {reference,referenceLabel} = q.comparison
      images.push(picture(reference.id,language,reference.description,referenceLabel))
    }
    const detail = q.kind === 'risk' ? q.scene.description : q.kind === 'text' ? q.driveGoal : ''
    return {language,prompt:q.prompt,choices,detail,images,explanation:theoryExplanation(q,language),source:theoryCitation(q,language)}
  })
  const scenario = base.kind === 'text' ? base.driveId : base.kind === 'picture' ? base.scene.scenarioId : clip && clip.title
  return {id:base.id,kind:base.kind,correct:base.correct,reading:base.reading,scenario,
    clip:base.kind === 'risk' ? base.scene.clip : undefined,versions}
})
if (new Set(questions.map(q => q.id)).size !== questions.length) throw Error('Duplicate question IDs')
for (const name of pictures.keys()) {
  pictures.set(name,'data:image/webp;base64,'+await readFile(directory+name,'base64'))
}

// Bind notes to all reviewed material, including the underlying risk replays.
const content = {questions,kindNames,images:Object.fromEntries(pictures)}
const version = createHash('sha256').update(JSON.stringify(content)).update(JSON.stringify(hazardClips)).digest('hex')
// Navigation metadata stays separate from the material covered by a review.
const references:Record<string,string[]> = {}
for (const [act,source] of [['Tieliikennelaki',register],['Ajoneuvolaki',register.vehiclesAct]] as const) {
  for (const review of source.reviews) {
    for (const [id,keys] of Object.entries(review.questions ?? {})) {
      if (references[id] || !keys.length || questionReviewDates.get(id) !== review.checked) {
        throw Error('Inconsistent Finlex review for '+id)
      }
      references[id] = keys.map((key:string) => act+' · '+key+(/^\d+$/.test(key) ? ' §' : ''))
    }
  }
}
const bank = {...content,version,references}
export type ReviewBank = typeof bank

const script = 'scripts/theory-review-view.ts'
const {code} = await transformWithEsbuild(await readFile(script,'utf8'),script,{format:'iife',target:'es2022'})
const template = await readFile('scripts/theory-review.html','utf8')
const data = JSON.stringify(bank).replaceAll('<','\\u003c')
const html = template.replace('<!-- review -->',() =>
  '<script id="bank" type="application/json">'+data+'</script><script>'+code+'</script>')
await mkdir('output',{recursive:true})
const path = 'output/teoriatarkastus.html'
await writeFile(path,html)
console.log(path,version.slice(0,12),questions.length+' kysymystä, '+pictures.size+' kuvatiedostoa')
