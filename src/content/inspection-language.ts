import type { LessonLanguage } from './lesson-translations'
import { technicalChecks } from './technical-checks'

interface ComponentText {
  name:string
  instruction:string
  inspect:string
  readings:readonly [string,string]
  remedy:string
}

const components = {
  fi:technicalChecks,
  sv:[
    {name:'Däck', instruction:'Kontrollera sidoväggarna på alla fyra däcken.', inspect:'Gå runt bilen och kontrollera däcken',
      readings:['Alla fyra däck har oskadade sidoväggar.','Det finns en tydlig bula på höger framdäcks sidovägg.'],
      remedy:'Låt byta det skadade däcket före körning.'},
    {name:'Strålkastare', instruction:'Slå på halvljuset och jämför ljusbilderna på garageväggen.', inspect:'Slå på halvljuset',
      readings:['Två halvljusbilder syns på väggen.','Bara vänster halvljus lyser på väggen. Höger strålkastare är släckt.'],
      remedy:'Låt reparera det trasiga halvljuset före körning.'},
    {name:'Kylvätska', instruction:'Bilen står plant och motorn är kall. Läs av nivån i behållaren utan att öppna locket.', inspect:'Kontrollera expansionskärlet',
      readings:['Vätskenivån ligger mellan markeringarna MIN och MAX.','Vätskenivån ligger klart under markeringen MIN.'],
      remedy:'Ta reda på varför nivån är låg och korrigera den enligt bilens instruktionsbok före körning.'},
    {name:'Varningslampa för oljetryck', instruction:'Följ den röda oljekannesymbolen när motorn startar.', inspect:'Kontrollera varningslampan vid start',
      readings:['Den röda oljekannan lyser när tändningen slås på och slocknar när motorn har startat.','Den röda oljekannan fortsätter att lysa medan motorn går.'],
      remedy:'Stäng av motorn och utred orsaken till oljetrycksvarningen innan du startar igen.'},
  ],
  en:[
    {name:'Tyres', instruction:'Check the sidewalls of all four tyres.', inspect:'Walk around the car and inspect the tyres',
      readings:['All four tyre sidewalls are undamaged.','There is a visible bulge in the sidewall of the right front tyre.'],
      remedy:'Have the damaged tyre replaced before driving.'},
    {name:'Headlights', instruction:'Switch on the dipped headlights and compare the two beams on the garage wall.', inspect:'Switch on the dipped headlights',
      readings:['Both dipped beams are visible on the wall.','Only the left dipped beam is visible on the wall. The right headlight is out.'],
      remedy:'Have the faulty dipped headlight repaired before driving.'},
    {name:'Coolant', instruction:'The car is on level ground and the engine is cold. Check the level without opening the cap.', inspect:'Look at the expansion tank',
      readings:['The coolant level is between MIN and MAX.','The coolant level is well below MIN.'],
      remedy:'Find the cause of the low level and correct it according to the vehicle handbook before driving.'},
    {name:'Oil pressure warning light', instruction:'Watch the red oil can symbol as the engine starts.', inspect:'Check the warning light at start-up',
      readings:['The red oil can lights up when the ignition is switched on and goes out once the engine starts.','The red oil can stays lit while the engine is running.'],
      remedy:'Switch off the engine and find the cause of the oil pressure warning before restarting.'},
  ],
} as const satisfies Record<LessonLanguage, readonly ComponentText[] & {length:typeof technicalChecks.length}>

export function inspectionPart(topic:number, language:LessonLanguage) {
  return components[language][topic]
}

export const inspectionText = {
  fi:{
    cue:'Valmistele ohjaamo ja tee tekninen tarkastus ennen lähtöä.', decide:'Arvioi tarkastamasi kohde ja viimeistele lähtötarkastus.',
    approve:'Kohde on kunnossa', hold:'Korjattava ennen ajoa', done:'Tekninen tarkastus tehty',
    held:'Päätit korjata ennen ajoa.', approved:'Hyväksyit kohteen ajoon.', sound:'Kohde on kunnossa.', incomplete:'tarkastus jäi kesken.',
    acceptedFault:'vika hyväksyttiin ajoon', rejectedSound:'ehjä kohde arvioitiin vialliseksi',
    observations:'Havainnot ja tarkastuspäätökset', readingLabel:'havainto', heldLabel:'korjattava', approvedLabel:'hyväksytty ajoon',
    missing:(items:string)=>'Ohjaamosta jäi tarkistamatta '+items+'.', source:'Traficom · Ajokoeohje 7.1',
    strength:'Valmistelit ohjaamon ja arvioit auton kunnon havaintojen perusteella.',
    examTitle:'Lähtötarkastus', danger:'Viallinen auto hyväksyttiin ajoon', result:'Tarkastuksen palaute',
  },
  sv:{
    cue:'Gör förarplatsen klar och utför den tekniska kontrollen före start.', decide:'Bedöm det du har kontrollerat och slutför kontrollen före start.',
    approve:'I kördugligt skick', hold:'Måste åtgärdas före körning', done:'Teknisk kontroll klar',
    held:'Du valde att reparera komponenten före körning.', approved:'Du godkände skicket för körning.', sound:'Komponenten är i gott skick.', incomplete:'kontrollen blev ofullständig.',
    acceptedFault:'ett fel godkändes för körning', rejectedSound:'en felfri komponent bedömdes som defekt',
    observations:'Observationer och beslut vid kontrollen', readingLabel:'observation', heldLabel:'måste åtgärdas', approvedLabel:'godkänd för körning',
    missing:(items:string)=>'På förarplatsen återstod att kontrollera följande: '+items+'.', source:'Traficom · Anvisning för körprov 7.1 (på finska)',
    strength:'Du gjorde förarplatsen klar och bedömde bilens skick utifrån dina observationer.',
    examTitle:'Kontroll före körprovet', danger:'En bil med ett fel godkändes för körning', result:'Återkoppling på kontrollen',
  },
  en:{
    cue:'Prepare the cockpit and complete the vehicle inspection before moving off.', decide:'Decide whether the component is fit for use and finish the pre-drive check.',
    approve:'Fit for use', hold:'Repair before driving', done:'Vehicle inspection complete',
    held:'You chose to have the component repaired before driving.', approved:'You approved the component for use.', sound:'The component is in good condition.', incomplete:'inspection incomplete.',
    acceptedFault:'fault approved for driving', rejectedSound:'serviceable component marked as faulty',
    observations:'Observations and inspection decisions', readingLabel:'observation', heldLabel:'repair required', approvedLabel:'approved for use',
    missing:(items:string)=>'Cockpit checks still outstanding: '+items+'.', source:'Traficom · Driving test guidelines 7.1 (in Finnish)',
    strength:'You prepared the cockpit and used your observations to assess the condition of the car.',
    examTitle:'Driving test inspection', danger:'A faulty car was approved for driving', result:'Inspection feedback',
  },
}
