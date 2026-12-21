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
  signalLeft: 'Vasen vilkku', signalRight: 'Oikea vilkku', hazardLights:'Hätävilkut', horn:'Äänimerkki', parkingBrake:'Seisontajarru', frontFog:'Etusumuvalot', rearFog:'Takasumuvalo', demister:'Huurteenpoisto', wipers:'Tuulilasinpyyhkimet', headlights:'Kauko- ja lähivalot', spotHazard:'Ilmoita vaarahavainto tai palauta huomio tiehen',
  second: 'Kakkosvaihde', third: 'Kolmosvaihde', clutchDown: 'Kytkin pohjaan', clutchLift: 'Nosta kytkintä', restart: 'Käynnistä moottori',
  park: 'Pysäköintivaihde P', reverse: 'Peruutusvaihde R', neutral: 'Vapaa N', drive: 'Ajovaihde D / ykkönen', pause: 'Tauko', retry: 'Aloita harjoitus alusta',
}

const specialKeys: Record<string, string> = {
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'Välilyönti', Escape: 'Esc',
  ShiftLeft: 'Vasen Shift', ShiftRight: 'Oikea Shift', ControlLeft: 'Vasen Ctrl', ControlRight: 'Oikea Ctrl',
}
const modifierNames: Record<string, [sv: string, en: string]> = {
  ShiftLeft: ['Vänster Shift', 'Left Shift'], ShiftRight: ['Höger Shift', 'Right Shift'],
  ControlLeft: ['Vänster Ctrl', 'Left Ctrl'], ControlRight: ['Höger Ctrl', 'Right Ctrl'],
}
// US-layout fallbacks; the keyboard's own characters replace them when the browser shares its layout.
const punctuation: Record<string, string> = {
  Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']',
  Minus: '-', Equal: '=', Backslash: '\\', IntlBackslash: '<', Backquote: '`',
}
const layoutNames = new Map<string, string>()
/** Reads the keyboard's own characters for punctuation keys where the browser offers them. */
export async function loadLayoutNames() {
  const keyboard = (navigator as Navigator & { keyboard?: { getLayoutMap?: () => Promise<Map<string, string>> } }).keyboard
  try {
    const map = await keyboard?.getLayoutMap?.()
    if (!map) return false
    for (const code of Object.keys(punctuation)) {
      const name = map.get(code)
      if (name) layoutNames.set(code, name.toUpperCase())
    }
    return true
  } catch { return false }
}
/** Keys that work while unbound: Esc always pauses, and W/S mirror the pedals. */
const fallbackKeys: Record<string, Action> = { Escape: 'pause', KeyW: 'gas', KeyS: 'brake' }
export function fallbackAction(code: string, bound: (code: string) => Action | undefined) {
  const action = fallbackKeys[code]
  return action && !bound(code) ? action : undefined
}
export const availableKeys = [...Object.keys(specialKeys), ...Object.keys(punctuation),
  ...Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ', letter => 'Key' + letter),
  ...Array.from('0123456789', digit => 'Digit' + digit),
  ...Array.from('0123456789', digit => 'Numpad' + digit),
]
export function keyName(code: string, language: LessonLanguage = 'fi') {
  if (code === 'Space' && language !== 'fi') return language === 'sv' ? 'Mellanslag' : 'Space'
  if (modifierNames[code] && language !== 'fi') return modifierNames[code][language === 'sv' ? 0 : 1]
  if (punctuation[code]) return layoutNames.get(code) ?? punctuation[code]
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

/** A second key per action, so W/S and ↑/↓ can both drive the pedals and a player can keep a familiar layout. */
export type Alternates = Partial<Record<Action, string>>
export const defaultAlternates: Alternates = { gas: 'KeyW', brake: 'KeyS' }

/** Drops alternates that are unknown, repeated or already some action's main key. */
export function cleanAlternates(bindings: Bindings, alternates: Alternates): Alternates {
  const primary = new Set(actions.map(action => bindings[action]))
  const used = new Set<string>()
  const next: Alternates = {}
  for (const action of actions) {
    const code = alternates[action]
    if (!code || !availableKeys.includes(code) || primary.has(code) || used.has(code)) continue
    used.add(code)
    next[action] = code
  }
  return next
}

/** Sets or clears ('') an action's second key. A key that is another action's main key is refused;
 *  one that is another action's second key moves here. */
export function assignAlternate(bindings: Bindings, alternates: Alternates, action: Action, code: string): Alternates {
  if (!code) { const next = { ...alternates }; delete next[action]; return next }
  if (!availableKeys.includes(code) || actions.some(other => bindings[other] === code)) return alternates
  const next: Alternates = {}
  for (const other of actions) if (alternates[other] && alternates[other] !== code) next[other] = alternates[other]
  next[action] = code
  return next
}

export function readAlternates(raw: string | null, bindings: Bindings): Alternates {
  try {
    const saved = JSON.parse(raw ?? 'null')
    // Settings saved before second keys existed keep the W/S defaults.
    const alternates = saved?.version === 1 && saved.alternates && typeof saved.alternates === 'object' ? saved.alternates : defaultAlternates
    return cleanAlternates(bindings, alternates)
  } catch { return cleanAlternates(bindings, defaultAlternates) }
}
