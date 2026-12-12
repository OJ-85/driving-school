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

export { libraryText } from './sign-library-labels'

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
