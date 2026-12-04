import type { LessonLanguage } from './lesson-translations'
import { warningSignCards } from './warning-sign-cards'
import { prohibitionSignCards } from './prohibition-sign-cards'
import { mandatorySignCards } from './mandatory-sign-cards'
import { regulatorySignCards } from './regulatory-sign-cards'
import { directionSignCards } from './direction-sign-cards'
import { serviceSignCards } from './service-sign-cards'
import { supplementaryPlateCards } from './supplementary-plate-cards'
import { trafficControlSignCards } from './traffic-control-sign-cards'
import finnishSignCards from './sign-practice.json'
import { signGroups, type SignId, type TranslatedSignGroup } from './traffic-signs'

export const libraryText = {
  fi: {
    title:'Liikennemerkit', close:'Sulje', group:'Merkkiryhmä', all:'Kaikki merkit', search:'Hae tunnuksella tai nimellä', empty:'Haulla ei löytynyt merkkejä.',
    start:'Harjoittele merkkejä', choose:'Valitse yksi vastaus', question:'Mitä liikennemerkki tarkoittaa?', guide:'Mitä tämä opastusmerkki kertoo?',
    submit:'Tarkista vastaus', next:'Seuraava merkki', result:'Näytä kierroksen tulos', summary:'Kierroksen tulos', again:'Uusi kierros', repeat:'Kertaa väärin vastatut', back:'Palaa merkkiluetteloon',
    progress:(n:number,total:number) => 'Tunnistettu ' + n + '/' + total + ' merkkiä', counter:'Merkki', correct:'Oikein. ', answer:'Oikea vastaus on ', score:'oikein',
    storage:'Edistymistä ei voitu tallentaa tai lukea selaimesta.', credit:'Merkkikuvat: Väylävirasto · CC0.', annex:'liite', source:'Tieliikennelain liite 3',
    groups:signGroups,
  },
  sv: {
    title:'Vägmärken', close:'Stäng', group:'Märkesgrupp', all:'Alla märken', search:'Sök på kod eller namn', empty:'Inga märken matchar sökningen.',
    start:'Öva på märkena', choose:'Välj ett svar', question:'Vad betyder vägmärket?', guide:'Vad visar informationsmärket?',
    submit:'Kontrollera svaret', next:'Nästa märke', result:'Visa resultatet', summary:'Omgångens resultat', again:'Ny omgång', repeat:'Öva igen på missade märken', back:'Tillbaka till märkeslistan',
    progress:(n:number,total:number) => 'Igenkända märken: ' + n + '/' + total, counter:'Märke', correct:'Rätt. ', answer:'Rätt svar är ', score:'rätt',
    storage:'Framstegen kunde inte sparas eller läsas i webbläsaren.', credit:'Märkesbilder: Trafikledsverket · CC0.', annex:'bilaga', source:'Bilaga 3 till vägtrafiklagen',
    groups:{A:'Varningsmärken', B:'Märken som anger förkörsrätt och väjningsplikt', C:'Förbuds- och begränsningsmärken', D:'Påbudsmärken', E:'Regleringsmärken', F:'Informationsmärken', G:'Informationsmärken för serviceanläggningar', H:'Tilläggsskyltar', I:'Övriga märken avsedda för reglering av trafiken'},
  },
  en: {
    title:'Traffic signs', close:'Close', group:'Sign group', all:'All signs', search:'Search by code or name', empty:'No matching signs.',
    start:'Practise these signs', choose:'Choose one answer', question:'What does this traffic sign mean?', guide:'What does this direction sign tell you?',
    submit:'Check answer', next:'Next sign', result:'Show round result', summary:'Round result', again:'New round', repeat:'Retry missed signs', back:'Back to sign list',
    progress:(n:number,total:number) => 'Signs recognised: ' + n + '/' + total, counter:'Sign', correct:'Correct. ', answer:'The correct answer is ', score:'correct',
    storage:'Progress could not be saved or read in this browser.', credit:'Sign images: Finnish Transport Infrastructure Agency · CC0.', annex:'Annex', source:'Road Traffic Act, Annex 3 (in Finnish)',
    groups:{A:'Warning signs', B:'Priority and give-way signs', C:'Prohibitions and restrictions', D:'Mandatory signs', E:'Regulatory signs', F:'Direction signs', G:'Service information signs', H:'Supplementary plates', I:'Other traffic control signs'},
  },
}

const translatedCards = {
  ...warningSignCards,
  ...prohibitionSignCards,
  ...mandatorySignCards,
  ...regulatorySignCards,
  ...directionSignCards,
  ...serviceSignCards,
  ...supplementaryPlateCards,
  ...trafficControlSignCards,
  B1: {
    sv:['En gul kvadrat står på spets med en vit kant runtom.', 'Trafik från de korsande vägarna har väjningsplikt.'],
    en:['A yellow diamond has a white border.', 'Traffic entering from the intersecting roads must give way.'],
  },
  B2: {
    sv:['Ett svart snedstreck går över en gul kvadrat som står på spets.', 'Vägen med förkörsrätt upphör. Kontrollera vem som ska väja i nästa korsning.'],
    en:['A black diagonal stripe crosses a yellow diamond.', 'The priority road ends. Check the priority arrangements at the next junction.'],
  },
  B3: {
    sv:['På en blå kvadrat pekar en vit pil uppåt och en röd pil nedåt.', 'Mötande trafik har märke B4 och ska väja vid det smala avsnittet.'],
    en:['A blue square contains a white arrow pointing up and a red arrow pointing down.', 'Traffic approaching from the other direction faces sign B4 and must give way at the narrow section.'],
  },
  B4: {
    sv:['En röd pil pekar uppåt och en svart pil nedåt i en cirkel med röd kant.', 'Låt mötande fordon passera det smala avsnittet först.'],
    en:['Inside a red-bordered circle, a red arrow points up and a black arrow points down.', 'Let oncoming vehicles pass through the narrow section first.'],
  },
  B5: {
    sv:['En gul triangel med röd kant har spetsen nedåt.', 'Väj för trafiken på den korsande vägen. Anpassa farten efter sikten när du närmar dig.'],
    en:['A yellow triangle with a red border points down.', 'Give way to traffic on the intersecting road. Adjust your approach speed to how far you can see.'],
  },
  B6: {
    sv:['En röd åttahörning har den vita texten STOP.', 'Stanna vid stopplinjen. Om linje saknas, stanna där du kan se trafiken på den korsande vägen.'],
    en:['A red octagon carries the word STOP in white.', 'Stop at the stop line. If there is no line, stop where you can see traffic on the intersecting road.'],
  },
  B7: {
    sv:['En blå kvadrat visar en vit triangel, en cykel och en streckad linje.', 'När du kör ska du väja för cyklister som korsar körbanan på cykelbanans fortsättning.'],
    en:['A blue square shows a white triangle, a bicycle and a broken line.', 'When driving, give way to cyclists crossing the carriageway on the cycle crossing.'],
  },
} satisfies TranslatedSignGroup<keyof typeof signGroups>

export function signStudyCard(id: SignId, language: LessonLanguage) {
  if (language === 'fi') return finnishSignCards[id]
  const [alt, explanation] = translatedCards[id][language]
  return {alt, explanation}
}
