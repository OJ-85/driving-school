import { describe,expect,it } from 'vitest'
import { localizedTheoryQuestion, theoryBank, theoryCitation } from '../src/content/theory'
import { clipReviewDates, questionReviewDates } from '../src/content/law-reviews'
import { signalQuestions } from '../src/content/theory-signals'
import { roadworksQuestions } from '../src/content/theory-roadworks'
import { publicTransportQuestions } from '../src/content/theory-public-transport'
import { emergencyQuestions } from '../src/content/theory-emergency'
import { emergencyPictures } from '../src/content/theory-emergency-pictures'
import { junctionQuestions } from '../src/content/theory-junctions'
import { parkingQuestions } from '../src/content/theory-parking'
import { inspectionQuestions } from '../src/content/theory-inspection'
import { ruralQuestions } from '../src/content/theory-rural'
import { urbanLaneQuestions } from '../src/content/theory-urban-lanes'
import { conditionsQuestions } from '../src/content/theory-conditions'
import { obstructedJunctionPictures } from '../src/content/theory-obstructed-junctions'
import { brakingDelayPictures } from '../src/content/theory-braking-delay-pictures'
import { brakingSpeedPictures } from '../src/content/theory-braking-speed-pictures'
import { overheadTrafficPictures } from '../src/content/theory-overhead-pictures'
import { scooterPictures } from '../src/content/theory-scooter-pictures'
import { sideObservationPictures } from '../src/content/theory-side-observations'
import { lanePictures } from '../src/content/theory-lane-pictures'
import { ruralDrivingPictures } from '../src/content/theory-rural-driving-pictures'
import { manualPictures } from '../src/content/theory-manual-pictures'
import { handlingPictures } from '../src/content/theory-handling-pictures'
import { coursePictures } from '../src/content/theory-course-pictures'
import { skidCoursePictures } from '../src/content/theory-skid-course-pictures'
import { motorwayPictures } from '../src/content/theory-motorway-pictures'
import { inspectionPictures } from '../src/content/theory-inspection-pictures'
import { assignedChecks } from '../src/sim/technical-inspection'
import { theoryPictureUrl } from '../src/content/theory-picture-assets'
import reviewRegister from '../src/content/finlex-reviews.json'
import { stoppingDistances, stoppingDistanceSource } from '../src/content/braking-surfaces'
import { hazardClips } from '../src/learning/hazard-clips'
import { newRecording, startSession } from '../src/sim/replay'
import { answers, recommendedTheoryDrive, submitTheory, theoryKinds, theoryRound } from '../src/learning/theory'
import { theoryPassKey } from '../src/learning/theory-review'
import { exerciseChoices } from '../src/view/exercises'

function citedKeys(label:string) {
  // Both 3–5 § and F1–F3 include a source between the printed endpoints.
  const section=label.replace(/\b([A-Z]?)(\d+)–\1(\d+)\b/g,(_,prefix:string,start:string,end:string)=>{
    const length=Number(end)-Number(start)+1
    if(length<2 || length>Object.keys(reviewRegister.provisions).length) throw Error('Invalid range in '+label)
    return Array.from({length},(_,i)=>prefix+(Number(start)+i)).join(', ')
  })
  const sections=section.match(/^([\d ,ja]+)§/)?.[1].match(/\d+/g) ?? []
  const signals=section.match(/liite 2, koh(?:ta|dat) (\d+(?: ja \d+)*)/i)?.[1].match(/\d+/g) ?? []
  const signs=section.match(/\b[A-Z]\d+(?:\.\d+)?\b/g) ?? []
  const wholeAnnex=section.match(/liite (3\.\d+)$/i)?.[1]
  return [...sections,...signals.map(n=>'liite2-'+n),...signs,...(wholeAnnex ? ['liite'+wholeAnnex] : [])]
}

describe('mixed theory practice',() => {
  it('offers at least fifty risk questions with distinct playable recordings',()=>{
    const clips=theoryBank.flatMap(q=>q.kind==='risk' ? [q.scene.clip] : [])
    expect(new Set(clips).size).toBeGreaterThanOrEqual(50)
    for (const id of clips) expect(hazardClips.some(clip=>clip.id===id)).toBe(true)
  })
  it('identifies the provisions, road markings and review dates in translated turn questions',()=>{
    const turns=theoryBank.filter(q=>/^kuva-koivula-(scooter|cycle|left)-turn/.test(q.id) ||
      q.id==='riski-pyoratien-jatke' || q.id==='riski-toinen-vastaantulija')
    expect(turns).toHaveLength(17)
    for(const q of turns) {
      const english=theoryCitation(q,'en'), swedish=theoryCitation(q,'sv')
      expect(english.title).toContain('Legal reference checked 15/12/2026')
      expect(english.title).not.toContain('§')
      expect(swedish.title).toContain('Laghänvisningen kontrollerad')
      expect(swedish.url).toContain('/sv/lagstiftning/')
      if(q.section.includes('M1')) {
        expect(english.title).toContain('road marking M1')
        expect(swedish.title).toContain('vägmarkering M1')
      }
    }
  })
  it('tracks hazard feedback separately from the question about the same recording',()=>{
    const risks=theoryBank.filter(q=>q.kind==='risk')
    for (const q of risks) expect(questionReviewDates.has(q.id),q.id).toBe(true)
    const clips=reviewRegister.reviews.flatMap(review=>Object.keys(review.clips ?? {}))
    expect(clips.sort()).toEqual(hazardClips.map(c=>c.id).sort())
    expect(clipReviewDates.get('lehmustie-oikea-1')).toBe('2026-12-19')
    expect(questionReviewDates.get('riski-pyoratien-jatke')).toBe('2026-12-15')
    expect(citedKeys(hazardClips.find(c=>c.id==='peltotie-vireys')!.section)).toEqual(['17','48'])
    expect(citedKeys(risks.find(q=>q.id==='riski-peltotie-vireys')!.section)).toEqual(['17'])
  })
  it('dates reviewed citations and tracks every provision named on those questions',()=>{
    const seen=new Set<string>()
    for(const [act,register] of [['2018/729',reviewRegister],['2021/82',reviewRegister.vehiclesAct]] as const){
      const tracked=new Set<string>()
      for (const review of register.reviews) {
        expect(new Date(review.checked).toISOString().slice(0,10)).toBe(review.checked)
        expect(review.version).toMatch(/^\d{8}$/)
        for (const refs of Object.values('signGroups' in review ? review.signGroups ?? {} : {})) refs.forEach(key=>tracked.add(key))
        if ('rules' in review && review.rules) {
          for (const refs of Object.values(review.rules)) for (const key of refs) tracked.add(key)
        }
        if ('clips' in review && review.clips) {
          expect(act).toBe('2018/729')
          for (const [id,refs] of Object.entries(review.clips)) {
            const clip=hazardClips.find(c=>c.id===id)!
            expect(clipReviewDates.get(id),id).toBe(review.checked)
            expect(refs,id).toEqual(citedKeys(clip.section))
            for (const key of refs) tracked.add(key)
          }
        }
        for (const [id,refs] of Object.entries(review.questions ?? {})) {
          expect(seen.has(id)).toBe(false)
          seen.add(id)
          const q=theoryBank.find(q=>q.id===id)!
          const citation=theoryCitation(q)
          expect(citation.url).toBe(`https://www.finlex.fi/fi/lainsaadanto/${act}`)
          expect(citation.title).toContain('Lakiviite tarkistettu')
          expect(refs,id).toEqual(citedKeys(q.section))
          for (const key of refs) tracked.add(key)
        }
      }
      expect([...tracked].sort()).toEqual(Object.keys(register.provisions).sort())
      for (const hash of Object.values(register.provisions)) expect(hash).toMatch(/^[a-f0-9]{64}$/)
    }
    for (const q of theoryBank.filter(q=>!seen.has(q.id))) expect(theoryCitation(q).title).not.toContain('Lakiviite tarkistettu')
  })
  it.each([
    ['lahto-pullistuma',0,true], ['lahto-kierros',0,false],
    ['lahto-valokuvio',1,true], ['lahto-valokatkaisin',1,false],
    ['lahto-neste',2,false], ['lahto-kuuma',2,false], ['lahto-vuoto',2,true],
    ['lahto-merkkivalo',3,false], ['lahto-oljynpaine',3,true],
    ['lahto-rengaspaine',0,false],
  ] as const)('opens the corresponding inspection for %s',(id,topic,fault)=>{
    const original=inspectionQuestions.find(q=>q.id===id)!
    for(const lang of ['fi','sv','en'] as const){
      const drive=recommendedTheoryDrive(localizedTheoryQuestion(original,lang).question,lang)
      expect(drive.id).toBe('course-technical-inspection')
      expect(drive.seed).toBeDefined()
      expect(assignedChecks(drive.seed!,false)[0]).toMatchObject({topic,fault})
    }
  })
  it.each([
    ['pysakointi-kaksi-aikaa',[617,630]],
    ['pysakointi-tunninvaihde',[840]],
    ['pysakointi-paattyminen',[600]],
    ['pysakointi-ennen-voimassaoloa',[480,600]],
  ] as const)('keeps the correct parking times for %s in each language',(id,expectedMinutes)=>{
    const original=parkingQuestions.find(q=>q.id===id)!
    for(const language of ['fi','sv','en'] as const){
      const {question}=localizedTheoryQuestion(original,language)
      if(question.kind!=='text') throw Error(id)
      const times=question.choices[question.correct].matchAll(/(\d{1,2})[.:](\d{2})/g)
      expect(Array.from(times,([,hour,minute])=>Number(hour)*60+Number(minute))).toEqual(expectedMinutes)
    }
  })
  it.each([
    ['traffic lights',signalQuestions,18],
    ['roadworks and diversions',roadworksQuestions,16],
    ['public transport and level crossings',publicTransportQuestions,24],
    ['making room for emergency vehicles',emergencyQuestions,8],
    ['junctions, turns, roundabouts and crossings',junctionQuestions,44],
    ['parking and stopping',parkingQuestions,36],
    ['pre-drive and vehicle inspections',inspectionQuestions,26],
    ['rural roads, motorways and driver attention',ruralQuestions,53],
    ['urban lanes, merging and narrow streets',urbanLaneQuestions,24],
    ['braking, grip, visibility and lighting',conditionsQuestions,40],
  ] as const)('keeps the %s question bank at its authored size',(_topic,questions,count) => {
    expect(questions).toHaveLength(count)
  })
  it('preserves grading, citations and practice in every language for all multiple-choice questions',() => {
    const questions=theoryBank.filter(q=>q.kind==='text')
    expect(questions.length).toBeGreaterThanOrEqual(300)
    for (const q of questions) {
      expect(questionReviewDates.has(q.id),q.id).toBe(true)
      expect(localizedTheoryQuestion(q,'fi').question).toBe(q)
      for (const language of ['sv','en'] as const) {
        const view = localizedTheoryQuestion(q,language)
        expect(view.language,q.id).toBe(language)
        expect(view.question).toMatchObject({kind:'text',id:q.id,correct:q.correct,driveId:q.driveId,section:q.section})
        if (view.question.kind !== 'text') throw Error(q.id)
        expect(new Set(view.question.choices).size).toBe(q.choices.length)
        expect(view.question.choices).toHaveLength(q.choices.length)
        expect(view.question.choices.every((choice,i)=>choice!==q.choices[i])).toBe(true)
        expect(recommendedTheoryDrive(view.question,language)).toMatchObject({id:q.driveId,goal:view.question.driveGoal})
        for (const field of ['prompt','explanation','driveGoal'] as const) {
          expect(view.question[field]).not.toBe(q[field])
          expect(view.question[field].length).toBeGreaterThan(10)
        }
        expect(theoryCitation(view.question,language).title).not.toMatch(/liite|kohta| ja /)
      }
    }
  })
  it('preserves grading, sources and driving recommendations for every translated risk question',()=>{
    for(const original of theoryBank){
      if(original.kind!=='risk') continue
      expect(localizedTheoryQuestion(original,'fi').question).toBe(original)
      for(const locale of ['sv','en'] as const){
        const {question,language}=localizedTheoryQuestion(original,locale)
        expect(language,original.id).toBe(locale)
        if(question.kind!=='risk') throw Error(original.id)
        expect(question).toMatchObject({id:original.id,section:original.section,correct:original.correct,scene:{clip:original.scene.clip}})
        expect(recommendedTheoryDrive(question,locale).id).toBe(recommendedTheoryDrive(original).id)
        expect(question.choices).toHaveLength(original.choices.length)
        expect(new Set(question.choices).size).toBe(original.choices.length)
        const source=[original.prompt,original.scene.description,...original.choices,original.explanation]
        for(const [index,text] of [question.prompt,question.scene.description,...question.choices,question.explanation].entries()){
          expect(text.trim().length).toBeGreaterThan(5)
          expect(text).not.toBe(source[index])
        }
        expect(theoryCitation(question,locale).title).not.toMatch(/liite|kohta| ja | sekä /i)
      }
    }
  })
  it('keeps all translated wildlife questions tied to the same picture or source recording',() => {
    const scenarios = ['metsatie-moose','metsatie-deer','metsatie-reindeer']
    const wildlife = theoryBank.filter(q => q.kind !== 'text' && scenarios.includes(recommendedTheoryDrive(q).id))
    expect(wildlife.filter(q => q.kind === 'risk')).toHaveLength(3)
    expect(wildlife.filter(q => q.kind === 'picture')).toHaveLength(6)
    for (const original of wildlife) for (const locale of ['sv','en'] as const) {
      const {question,language} = localizedTheoryQuestion(original,locale)
      expect(language).toBe(locale)
      expect(question).toMatchObject({id:original.id,correct:original.correct,kind:original.kind})
      expect(question.prompt).not.toBe(original.prompt)
      expect(question.explanation).not.toBe(original.explanation)
      expect(recommendedTheoryDrive(question,locale).id).toBe(recommendedTheoryDrive(original).id)
      if (original.kind === 'risk' && question.kind === 'risk') {
        expect(question.scene.clip).toBe(original.scene.clip)
        expect(question.scene.description).not.toBe(original.scene.description)
        expect(question.choices).toHaveLength(original.choices.length)
        for (const [i,choice] of question.choices.entries()) expect(choice).not.toBe(original.choices[i])
      }
    }
  })
  it('opens the pictured component and condition first in a recommended inspection',()=>{
    expect(inspectionPictures).toHaveLength(8)
    const conditions=new Set<string>()
    for(const original of inspectionPictures){
      for(const locale of ['fi','sv','en'] as const){
        const {question,language}=localizedTheoryQuestion(original,locale)
        expect(language).toBe(locale)
        expect(question.correct).toBe(original.correct)
        expect(theoryBank).toContain(original)
        if(question.kind!=='picture') throw Error(original.id)
        const drive=recommendedTheoryDrive(question,locale)
        expect(drive.id).toBe('course-technical-inspection')
        expect(drive.seed).toBeDefined()
        const [first]=assignedChecks(drive.seed!,true)
        const topic=['tyres','lights','coolant','oil'][first.topic]
        expect(original.id).toBe('kuva-inspection-'+topic+'-'+(first.fault?'fault':'sound'))
        conditions.add(original.id)
        const picture=theoryPictureUrl(question.id,locale)
        expect(picture).toBeTruthy()
        if(locale!=='fi'){
          expect(question.prompt).not.toBe(original.prompt)
          expect(question.scene.description).not.toBe(original.scene.description)
          expect(question.explanation).not.toBe(original.explanation)
          expect(picture!==theoryPictureUrl(question.id)).toBe(first.topic===0 || first.topic===3)
        }
        const citation=theoryCitation(question,locale)
        expect(citation.url).toContain(locale==='sv'?'/sv/lagstiftning/2021/82':'/fi/lainsaadanto/2021/82')
        expect(citation.title).toContain(locale==='en'?'section 12':'12 §')
      }
    }
    expect(conditions.size).toBe(8)
  })
  it.each([
    ['ambulance',emergencyPictures,13,4,true],
    ['obstructed junction',obstructedJunctionPictures,15,6,true],
    ['braking delay',brakingDelayPictures,12,8,true],
    ['braking speed',brakingSpeedPictures,21,8,true],
    ['overhead traffic',overheadTrafficPictures,18,9,false],
    ['rural driving',ruralDrivingPictures,22,5,true],
    ['manual transmission',manualPictures,23,2,true],
    ['handling lessons',handlingPictures,21,2,true],
    ['braking course',coursePictures,19,2,true],
    ['skid course',skidCoursePictures,24,8,true],
  ] as const)('shows each %s picture, comparison and practice route in all three languages',(_topic,pictures,count,pairs,hasInstruments)=>{
    expect(pictures).toHaveLength(count)
    expect(pictures.filter(q=>q.comparison)).toHaveLength(pairs)
    for(const original of pictures){
      for(const locale of ['fi','sv','en'] as const){
        const {question,language}=localizedTheoryQuestion(original,locale)
        if(question.kind!=='picture') throw Error(original.id)
        expect(language).toBe(locale)
        expect(theoryBank.find(q=>q.id===original.id)).toBe(original)
        expect(question.correct).toBe(original.correct)
        expect(recommendedTheoryDrive(question,locale)).toMatchObject({
          id:original.scene.scenarioId,entryKmh:original.scene.entryKmh,assists:original.scene.assists,
        })
        expect(theoryPictureUrl(question.id,locale)).toBeTruthy()
        if(locale!=='fi') expect(theoryPictureUrl(question.id,locale) !== theoryPictureUrl(question.id)).toBe(hasInstruments)
        if(question.comparison){
          const ref=pictures.find(q=>q.id===question.comparison!.reference.id)!
          const translated=localizedTheoryQuestion(ref,locale).question
          if(translated.kind!=='picture') throw Error(ref.id)
          expect(question.comparison.reference.description).toBe(translated.scene.description)
        }
      }
    }
  })
  it('preserves speed and both instrument readings in every braking-speed caption',()=>{
    for(const picture of brakingSpeedPictures){
      const readings=/Nopeus on (\d+) km\/h\. Ennen jarrua ([\d,]+) m, jarrun alusta ([\d,]+) m\./.exec(picture.scene.description)
      if(!readings) throw Error(picture.id)
      const [,speed,before,after]=readings
      expect(picture.translations?.sv?.description).toContain(` ${speed} km/h. Före bromsning ${before} m, sedan bromsstart ${after} m.`)
      expect(picture.translations?.en?.description).toContain(` ${speed} km/h. The displays show ${before.replace(',','.')} m before braking and ${after.replace(',','.')} m since brake onset.`)
    }
  })
  it('keeps scooter image pairs, citations and answer keys together in each language',() => {
    expect(scooterPictures).toHaveLength(11)
    expect(scooterPictures.filter(q => q.comparison)).toHaveLength(2)
    for (const original of scooterPictures) {
      expect(localizedTheoryQuestion(original,'fi').question).toBe(original)
      for (const locale of ['sv','en'] as const) {
        const {question,language} = localizedTheoryQuestion(original,locale)
        expect(language).toBe(locale)
        if (question.kind !== 'picture') throw Error(original.id)
        expect(question).toMatchObject({id:original.id,correct:original.correct,scene:{scenarioId:original.scene.scenarioId}})
        expect(question.scene.description).not.toBe(original.scene.description)
        expect(question.prompt).not.toBe(original.prompt)
        expect(question.explanation).not.toBe(original.explanation)
        expect(theoryCitation(question,locale).title).not.toContain(' ja ')
        if (original.comparison) {
          const ref = scooterPictures.find(q => q.id === original.comparison!.reference.id)!
          expect(question.comparison?.reference).toEqual({id:ref.id,description:ref.translations![locale]!.description})
          expect(question.comparison?.primaryLabel).not.toBe(original.comparison.primaryLabel)
          expect(question.comparison?.referenceLabel).not.toBe(original.comparison.referenceLabel)
        } else expect(question.comparison).toBeUndefined()
      }
    }
  })
  const ruralJunctionPictures = theoryBank.filter(q => q.kind === 'picture').filter(q =>
    q.scene.scenarioId === 'koivula-rural-right' || q.scene.scenarioId === 'koivula-rural-left')
  describe.each([
    {group:'side observations',pictures:sideObservationPictures,count:12},
    {group:'rural junctions',pictures:ruralJunctionPictures,count:8},
    {group:'motorway',pictures:motorwayPictures,count:23},
    {group:'turns, narrow streets and traffic control',pictures:theoryBank.filter(q => q.kind === 'picture').filter(q =>
      !q.id.startsWith('kuva-ylhaalta-') && ['koivula-unsignaled-turn','koivula-left-turn','koivula-narrow-street','koivula-narrow-priority',
        'koivula-narrow-yield','koivula-roadworks-controller','koivula-signals-amber','koivula-signals-red','koivula-protected-left'].includes(q.scene.scenarioId)),count:31},
    {group:'shared streets',pictures:theoryBank.filter(q => q.kind === 'picture').filter(q =>
      !q.id.startsWith('kuva-ylhaalta-') && ['koivula-living-street','koivula-pedestrian-street','koivula-bicycle-street'].includes(q.scene.scenarioId)),count:11},
    {group:'signposted routes',pictures:theoryBank.filter(q => q.kind === 'picture').filter(q =>
      q.scene.scenarioId.startsWith('koivula-signposted-')),count:11},
    {group:'weather and seasonal surfaces',pictures:theoryBank.filter(q => q.kind === 'picture').filter(q =>
      !q.id.startsWith('kuva-ylhaalta-') && ['koivula-pedestrian-slush','koivula-pedestrian-leaves','soratie-kelirikko',
        'koivula-rain-yield','koivula-pedestrian-cold-start','koivula-pedestrian-fog','koivula-pedestrian-low-sun'].includes(q.scene.scenarioId)),count:27},
    {group:'school zones and crossings',pictures:theoryBank.filter(q => q.kind === 'picture').filter(q =>
      !q.id.startsWith('kuva-ylhaalta-') && ['koivula-school-zone','koivula-running-child','koivula-stopped-at-crossing',
        'koivula-pedestrian','koivula-pedestrian-dusk','koivula-pedestrian-night','koivula-cycle-turn'].includes(q.scene.scenarioId)),count:26},
    {group:'buses, trams and level crossings',pictures:theoryBank.filter(q => q.kind === 'picture').filter(q =>
      !q.id.startsWith('kuva-ylhaalta-') && ['koivula-bus-arrival','koivula-bus-departure','koivula-tram-crossing',
        'koivula-railway-train','koivula-railway-clear'].includes(q.scene.scenarioId)),count:20},
    {group:'stopping and parking',pictures:theoryBank.filter(q => q.kind === 'picture').filter(q =>
      q.scene.scenarioId.startsWith('koivula-park') || q.scene.scenarioId === 'koivula-stop-passenger'),count:17},
    {group:'night driving and snowfall',pictures:theoryBank.filter(q => q.kind === 'picture').filter(q =>
      q.scene.scenarioId === 'metsatie-night-meeting' || q.scene.scenarioId === 'koivula-pedestrian-snowfall'),count:17},
    {group:'rural driving and overtaking',pictures:theoryBank.filter(q => q.kind === 'picture').filter(q => [
      'harjuntie-ennakoiva','koivula-overtaking-pass','koivula-overtaking-meet','peltotie-sudden-stop',
    ].includes(q.scene.scenarioId)),count:29},
    {group:'roundabouts',pictures:theoryBank.filter(q => q.kind === 'picture').filter(q =>
      (q.scene.scenarioId.startsWith('koivula-roundabout') || q.scene.scenarioId === 'asemanaukio-two-lane')
      && !q.id.startsWith('kuva-ylhaalta-')),count:18},
    {group:'roadworks, detours and lane choice',pictures:lanePictures.filter(q => [
      'koivula-roadworks-controller','koivula-detour-koskela','koivula-bus-lane','koivula-zipper',
    ].includes(q.scene.scenarioId)),count:16},
  ])('$group',({pictures,count}) => {
    it.each(['sv','en'] as const)('uses the matching cockpit frames and feedback in %s',locale => {
      expect(pictures).toHaveLength(count)
      for (const original of pictures) {
        const {question,language} = localizedTheoryQuestion(original,locale)
        expect(language).toBe(locale)
        if (question.kind !== 'picture') throw Error(original.id)
        expect(question.prompt).not.toBe(original.prompt)
        expect(question.scene.description).not.toBe(original.scene.description)
        expect(question.explanation).not.toBe(original.explanation)
        expect(question.correct).toBe(original.correct)
        expect(question.section).toBe(original.section)
        expect(recommendedTheoryDrive(question,locale).id).toBe(original.scene.scenarioId)
        expect(theoryPictureUrl(original.id,locale)).toBeTruthy()
        expect(theoryPictureUrl(original.id,locale)).not.toBe(theoryPictureUrl(original.id))
      }
    })
  })
  it.each(['sv','en'] as const)('provides the entire picture bank in %s',locale => {
    const pictures = theoryBank.filter(q => q.kind === 'picture')
    expect(pictures.length).toBeGreaterThanOrEqual(500)
    for (const original of pictures) {
      const {question,language} = localizedTheoryQuestion(original,locale)
      expect(language,original.id).toBe(locale)
      if (question.kind !== 'picture') throw Error(original.id)
      expect(question.correct).toBe(original.correct)
      expect(question.section).toBe(original.section)
      expect(question.scene.scenarioId).toBe(original.scene.scenarioId)
      expect(recommendedTheoryDrive(question,locale).id).toBe(recommendedTheoryDrive(original).id)
      for (const [source,translated] of [[original.prompt,question.prompt],[original.scene.description,question.scene.description],
        [original.explanation,question.explanation]]) {
        expect(translated.trim().length,original.id).toBeGreaterThan(5)
        expect(translated,original.id).not.toBe(source)
      }
      const frames = [original.id]
      if (original.comparison) {
        const pair = question.comparison
        expect(pair?.reference.id,original.id).toBe(original.comparison.reference.id)
        expect(pair?.reference.description).not.toBe(original.comparison.reference.description)
        const labels = original.translations?.[locale]?.comparison
        expect(labels?.primaryLabel.trim(),original.id).toBeTruthy()
        expect(labels?.referenceLabel.trim(),original.id).toBeTruthy()
        expect(pair?.primaryLabel).toBe(labels?.primaryLabel)
        expect(pair?.referenceLabel).toBe(labels?.referenceLabel)
        frames.push(original.comparison.reference.id)
      }
      for (const id of frames) {
        const url = theoryPictureUrl(id,locale)
        expect(url,id).toBeTruthy()
        // The overhead views and these four component photos contain no dashboard text.
        if (id.startsWith('kuva-ylhaalta-') || /^kuva-inspection-(lights|coolant)-(sound|fault)$/.test(id)) continue
        expect(url,id).not.toBe(theoryPictureUrl(id))
        expect(url,id).not.toBe(theoryPictureUrl(id,locale === 'sv' ? 'en' : 'sv'))
      }
    }
  })
  it('has unique ids, distinct choices, valid answers, explanations and source frames',() => {
    expect(theoryBank.filter(q=>q.kind==='picture').length).toBeGreaterThanOrEqual(500)
    expect(new Set(theoryBank.map(q => q.id)).size).toBe(theoryBank.length)
    expect(new Set(theoryBank.map(q => q.prompt)).size).toBe(theoryBank.length)
    for (const q of theoryBank) {
      expect(q.prompt.length).toBeGreaterThan(10)
      expect(q.explanation.length).toBeGreaterThan(20)
      expect(q.section).toMatch(/(?:\d+ §|liite \d+\.\d+, [A-Z]\d+)/)
      if (q.kind === 'text') expect(q.choices.length).toBeGreaterThanOrEqual(3)
      expect(answers(q)[q.correct]).toBeTruthy()
      expect(new Set(answers(q)).size).toBe(answers(q).length)
      if (q.kind === 'text') continue
      expect(q.scene.description.length).toBeGreaterThan(20)
      if (q.kind === 'picture') expect(theoryPictureUrl(q.id),q.id).toBeTruthy()
      else expect(hazardClips.find(entry => entry.id === q.scene.clip)).toBeDefined()
    }
  })
  it('pairs comparison frames with a distinct picture and its matching accessible description',() => {
    const pictures = theoryBank.filter(q => q.kind === 'picture')
    for (const question of pictures) {
      const pair = question.comparison
      if (!pair) continue
      const reference = pictures.find(q => q.id === pair.reference.id)
      expect(reference,question.id).toBeDefined()
      expect(pair.reference.id).not.toBe(question.id)
      expect(pair.reference.description).toBe(reference?.scene.description)
      expect(pair.primaryLabel.trim()).toBeTruthy()
      expect(pair.referenceLabel.trim()).toBeTruthy()
      expect(pair.referenceLabel).not.toBe(pair.primaryLabel)
    }
  })
  it('cites the applicable act and section for vehicle condition and belt use',() => {
    const citation = (id:string) => theoryCitation(theoryBank.find(question => question.id === id)!)
    expect(citation('lahto-lainattu')).toEqual({title:'Ajoneuvolaki 82/2021, 12 § · Lakiviite tarkistettu 4.12.2026',url:'https://www.finlex.fi/fi/lainsaadanto/2021/82'})
    expect(citation('lahto-vyo')).toEqual({title:'Tieliikennelaki 729/2018, 90 § · Lakiviite tarkistettu 4.12.2026',url:'https://www.finlex.fi/fi/lainsaadanto/2018/729'})
  })
  it.each(['fi','sv','en'] as const)('agrees with the braking exercise on reaction, snow and wet distances in %s',(language) => {
    const at50 = stoppingDistances(50)
    const snow = at50.find(row => row.label === 'Lumi')!, wet = at50.find(row => row.label === 'Märkä asfaltti')!
    const card = (id: string) => localizedTheoryQuestion(conditionsQuestions.find(q => q.id === id)!,language).question
    const reaction = card('reaktio-50'), total = card('pysahdys-lumi-50'), visibility = card('pysahdys-nakema-malli')
    expect(answers(reaction)[reaction.correct]).toMatch(new RegExp(`\\b${Math.round(snow.reaction)}\\b`))
    expect(total.prompt).toContain(Math.round(snow.braking)+' m')
    expect(answers(total)[total.correct]).toMatch(new RegExp(`\\b${Math.round(snow.total)}\\b`))
    expect(visibility.prompt).toContain(Math.round(wet.total)+' m')
    for (const q of [reaction,total,visibility]) expect(q.reading).toEqual(stoppingDistanceSource)
  })
  it('links every question to a selectable drive and every visual question to its original road',() => {
    const choices = new Set(exerciseChoices.map(exercise => exercise.id))
    for (const question of theoryBank) {
      const {id,goal} = recommendedTheoryDrive(question)
      expect(choices.has(id),question.id).toBe(true)
      expect(goal.length).toBeGreaterThan(10)
      if (question.kind === 'picture') expect(id).toBe(question.scene.scenarioId)
      if (question.kind === 'risk') {
        const clip = hazardClips.find(clip => clip.id === question.scene.clip)!
        for (const language of ['fi','sv','en'] as const) {
          const localized = localizedTheoryQuestion(question,language).question
          expect(recommendedTheoryDrive(localized,language)).toMatchObject({id:clip.scenarioId,seed:clip.seed})
        }
      }
    }
  })
  it('preserves the captured traffic variant for every translated picture drive',() => {
    const sources = new Map([
      ['torikatu-pysakilta',['pysakilla','lahtomerkki','kaistalle','bussin-jaljessa'].map(id=>'kuva-torikatu-'+id)],
      ['ratatie-oikealta',['vasen-nakyma','oikea-nakyma','jarrutus','ennen-kiskoja'].map(id=>'kuva-ratatie-'+id)],
    ])
    const variants = new Map([...sources].flatMap(([clip,ids])=>{
      const source = hazardClips.find(entry=>entry.id===clip)!
      return ids.map(id=>[id,source.seed] as const)
    }))
    const pictures = theoryBank.filter(q=>q.kind==='picture')
    expect(pictures.filter(q=>variants.has(q.id))).toHaveLength(8)
    for (const q of pictures) {
      const id = q.scene.scenarioId
      const expected = variants.get(q.id) ?? q.scene.inspectionSeed ?? newRecording(undefined,id).seed
      for (const lang of ['fi','sv','en'] as const) {
        const drive = recommendedTheoryDrive(localizedTheoryQuestion(q,lang).question,lang)
        expect(drive.seed,q.id).toBe(expected)
        if (id === 'koivula-railway-train') {
          expect(startSession(id,drive.seed)).toMatchObject({train:{direction:variants.has(q.id) ? -1 : 1}})
        }
      }
    }
  })

  it('mixes two distinct cards per format and prioritizes unlearned material',() => {
    const pool = theoryBank, passed = new Set(theoryKinds.map(kind => theoryPassKey(pool.find(q => q.kind === kind)!.id)))
    for (const random of [() => 0,() => 0.99]) {
      const round = theoryRound(passed,{pool,random})
      expect(new Set(round.map(item => item.question.id)).size).toBe(6)
      for (const half of [round.slice(0,3),round.slice(3)]) expect(new Set(half.map(item => item.question.kind))).toEqual(new Set(theoryKinds))
      for (const {order,question} of round) {
        expect(passed.has(theoryPassKey(question.id))).toBe(false)
        expect([...order].sort()).toEqual(answers(question).map((_,i) => i))
        if (question.kind === 'picture') expect(order).toEqual([0,1])
      }
    }
  })
  it('can reach every text question through normal mixed rounds',() => {
    const pool = theoryBank.filter(q => q.kind === 'text')
    expect(pool.length).toBeGreaterThanOrEqual(300)
    const passed = new Set<string>()
    for (let i=0; i<Math.ceil(pool.length/2); i++) {
      for (const {question} of theoryRound(passed,{random:() => 0.5})) passed.add(theoryPassKey(question.id))
    }
    expect(pool.every(q => passed.has(theoryPassKey(q.id)))).toBe(true)
  })
  it('accepts a valid answer once and starts an unanswered retry on exactly the missed cards',() => {
    const [item] = theoryRound(new Set())
    expect(submitTheory(item,-1)).toBe(false)
    const wrong = item.order.find(i => i !== item.question.correct)!
    expect(submitTheory(item,wrong)).toBe(true)
    expect(submitTheory(item,item.question.correct)).toBe(false)
    expect(item.answer).toBe(wrong)
    const retry = theoryRound(new Set(),{pool:[item.question]})
    expect(retry).toHaveLength(1)
    expect(retry[0].answer).toBeUndefined()
    expect(submitTheory(retry[0],item.question.correct)).toBe(true)
  })
})
