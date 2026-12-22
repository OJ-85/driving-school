import { padCheck } from '../controls/cabin-pad'
import type { Action } from '../controls/bindings'
import type { LessonLanguage } from './lesson-translations'

export const padGuideText = {
  fi: {
    title: 'Peliohjain käytössä',
    guide: 'LS ja RS ovat vasen ja oikea sauva. L3 ja R3 tarkoittavat sauvan painamista. Pelkkä nuoli tarkoittaa ristiohjainta. Yhdistelmissä pidä LB pohjassa. Ajo-ohje vaihtuu, kun käytät näppäimistöä tai peliohjainta.',
    manual: 'Vedä oikea sauva alas kytkintä varten. Nosta kytkintä palauttamalla sauvaa hitaasti keskelle. Pidä LB pohjassa ja valitse kakkonen painamalla X tai kolmonen painamalla Y.',
    lift: 'Palauta RS hitaasti keskelle', centre: 'RS keskelle',
  },
  sv: {
    title: 'Spelkontroll ansluten',
    guide: 'LS och RS är vänster och höger spak. L3 och R3 betyder att du trycker in spaken. En ensam pil avser styrkorset. Håll in LB vid kombinationer. Köranvisningen följer tangentbordet eller spelkontrollen när du använder dem.',
    manual: 'Dra höger spak nedåt för att koppla ur. För den långsamt mot mitten för att släppa upp kopplingen. Håll in LB och tryck på X för tvåan eller Y för trean.',
    lift: 'För RS långsamt mot mitten', centre: 'RS till mitten',
  },
  en: {
    title: 'Gamepad connected',
    guide: 'LS and RS are the left and right sticks. L3 and R3 mean pressing a stick in. A single arrow means the D-pad. Hold LB for combinations. Driving prompts follow the keyboard or gamepad as you use them.',
    manual: 'Pull the right stick down to press the clutch. Ease the stick back to centre to lift it. Hold LB and press X for second gear or Y for third.',
    lift: 'Ease RS towards centre', centre: 'RS to centre',
  },
}

// Restarting the whole exercise is a pause menu command on a gamepad.
const shortcuts = {
  gas:'RT', brake:'LT', steerLeft:'LS ←', steerRight:'LS →',
  lookLeft:'RS ←', lookRight:'RS →',
  ...padCheck,
  'shoulder-right':'R3 + →',
  signalLeft:'LB', signalRight:'RB', hazardLights:'Back', horn:'LB + ↓',
  parkingBrake:'LB + B', frontFog:'LB + ←', rearFog:'LB + Back', demister:'LB + →',
  wipers:'LB + ↑', headlights:'L3', spotHazard:'↓',
  second:'LB + X', third:'LB + Y', clutchDown:'RS ↓', restart:'LB + A',
  park:'Y', reverse:'B', neutral:'X', drive:'A', pause:'Start',
} satisfies Record<Exclude<Action,'retry'|'clutchLift'>,string>

export function gamepadLabel(action:Action, language:LessonLanguage) {
  if (action === 'retry') return undefined
  return action === 'clutchLift' ? padGuideText[language].centre : shortcuts[action]
}
