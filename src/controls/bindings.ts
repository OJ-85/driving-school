import type { LessonLanguage } from '../content/lesson-translations'

export const defaultKeys = {
  gas: 'ArrowUp', brake: 'ArrowDown', steerLeft: 'KeyA', steerRight: 'KeyD',
  lookLeft: 'ArrowLeft', lookRight: 'ArrowRight',
  'mirror-left': 'Digit1', 'mirror-center': 'Digit2', 'mirror-right': 'Digit3',
  'shoulder-left': 'KeyQ', 'shoulder-right': 'KeyE',
  signalLeft: 'KeyZ', signalRight: 'KeyX', hazardLights:'KeyB', horn:'KeyT', parkingBrake:'KeyK', frontFog:'KeyG', rearFog:'KeyJ', demister:'KeyU', wipers:'KeyV', headlights:'KeyH', spotHazard:'KeyF',
  second: 'Digit9', third: 'Digit0', clutchDown: 'KeyC', clutchLift: 'KeyL', restart: 'KeyI',
  park: 'Digit5', reverse: 'Digit6', neutral: 'Digit7', drive: 'Digit8', pause: 'Escape', retry: 'KeyR',
} as const

export type Action = keyof typeof defaultKeys
export type Bindings = Record<Action, string>
export type KeyLabel = (action: Action, language?: LessonLanguage) => string
export const actions = Object.keys(defaultKeys) as Action[]
export const actionNames: Record<Action, string> = {
  gas: 'Kaasu', brake: 'Jarru', steerLeft: 'Ohjaus vasemmalle', steerRight: 'Ohjaus oikealle',
  lookLeft: 'Katse vasemmalle', lookRight: 'Katse oikealle',
  'mirror-left': 'Vasen sivupeili', 'mirror-center': 'Taustapeili', 'mirror-right': 'Oikea sivupeili',
  'shoulder-left': 'Vasen olkatarkistus', 'shoulder-right': 'Oikea olkatarkistus',
  signalLeft: 'Vasen vilkku', signalRight: 'Oikea vilkku', hazardLights:'Hätävilkut', horn:'Äänimerkki', parkingBrake:'Seisontajarru', frontFog:'Etusumuvalot', rearFog:'Takasumuvalo', demister:'Huurteenpoisto', wipers:'Tuulilasinpyyhkimet', headlights:'Kauko- ja lähivalot', spotHazard:'Ilmoita vaarahavainto',
  second: 'Kakkosvaihde', third: 'Kolmosvaihde', clutchDown: 'Kytkin pohjaan', clutchLift: 'Nosta kytkintä', restart: 'Käynnistä moottori',
  park: 'Pysäköintivaihde P', reverse: 'Peruutusvaihde R', neutral: 'Vapaa N', drive: 'Ajovaihde D / ykkönen', pause: 'Tauko', retry: 'Aloita harjoitus alusta',
}

const specialKeys: Record<string, string> = {
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'Välilyönti', Escape: 'Esc',
}
export const availableKeys = [...Object.keys(specialKeys),
  ...Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ', letter => 'Key' + letter),
  ...Array.from('0123456789', digit => 'Digit' + digit),
  ...Array.from('0123456789', digit => 'Numpad' + digit),
]
export function keyName(code: string, language: LessonLanguage = 'fi') {
  if (code === 'Space' && language !== 'fi') return language === 'sv' ? 'Mellanslag' : 'Space'
  return specialKeys[code] ?? code.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num ')
}
export const defaultLabel: KeyLabel = (action, language) => keyName(defaultKeys[action], language)

export function assignKey(current: Bindings, action: Action, code: string): Bindings {
  if (!availableKeys.includes(code)) return current
  const previousOwner = actions.find(other => current[other] === code)
  const next = { ...current }
  if (previousOwner) next[previousOwner] = current[action]
  next[action] = code
  return next
}

export function readBindings(raw: string | null): Bindings {
  try {
    const saved = JSON.parse(raw ?? 'null')
    if (saved?.version === 1 && saved.keys && typeof saved.keys === 'object') {
      const keys = { ...saved.keys }
      // Older settings may already use a newly assigned key for a different action.
      for (const action of ['headlights','spotHazard','wipers','frontFog','rearFog','hazardLights','horn','parkingBrake','demister','clutchDown','clutchLift','restart','second','third','retry'] as const) {
        if (keys[action] === undefined && Object.values(keys).includes(defaultKeys[action])) {
          const used = new Set(actions.map(a => keys[a] ?? defaultKeys[a]))
          keys[action] = availableKeys.find(code => code.startsWith('Key') && !used.has(code))
        }
      }
      const pairs = actions.map(action => [action, keys[action] ?? defaultKeys[action]] as const)
      const codes = pairs.map(([, code]) => code)
      if (codes.every(code => availableKeys.includes(code)) && new Set(codes).size === actions.length)
        return Object.fromEntries(pairs) as Bindings
    }
  } catch { /* Older or damaged settings fall back to a complete usable layout. */ }
  return { ...defaultKeys }
}
