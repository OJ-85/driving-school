import { preferenceKeys } from '../controls/storage-keys'
import { captureTravel, neutralControls, sameControl, validProfile, wheelInput, type Devices, type Travel, type WheelProfile } from '../controls/wheel'

const instructions = {
  left: 'Käännä ratti ääriasentoon vasemmalle ja pidä se siinä.',
  right: 'Käännä sama ratti ääriasentoon oikealle ja pidä se siinä.',
  gas: 'Keskitä ratti. Paina vain kaasupoljin pohjaan ja pidä se siinä.',
  brake: 'Vapauta kaasu. Paina vain jarrupoljin pohjaan ja pidä se siinä.',
  preview: 'Vapauta polkimet ja keskitä ratti. Tarkista alla olevat lukemat liikuttamalla kutakin hallintalaitetta.',
}
type Step = keyof typeof instructions

export function createWheelSettings() {
  const panel = document.getElementById('wheel-panel') as HTMLDetailsElement
  const dialog = document.getElementById('settings') as HTMLDialogElement
  const button = (id: string) => document.getElementById(id) as HTMLButtonElement
  const capture = button('wheel-capture'), cancel = button('wheel-cancel'), forget = button('wheel-forget')
  const message = document.getElementById('wheel-message')!, live = document.getElementById('wheel-live')!
  let saved: WheelProfile | undefined
  try {
    const data = JSON.parse(localStorage.getItem(preferenceKeys.wheel) ?? 'null')
    if (validProfile(data)) saved = data
  } catch { /* Use session settings when storage is unavailable. */ }
  let devices: Devices = []
  let step: Step | undefined, neutral: Travel[] = [], left: Travel | undefined, right = 0, gas: Travel | undefined
  let draft: WheelProfile | undefined

  function display(text = '') {
    capture.textContent = step === 'preview' ? 'Ota kalibrointi käyttöön' : step ? 'Tallenna asento' : 'Tallenna keskiasento ja aloita'
    cancel.hidden = !step
    forget.hidden = !saved || !!step
    message.textContent = [text, step ? instructions[step] : saved ? 'Tallennettu ratti: ' + saved.left.device : ''].filter(Boolean).join(' ')
  }
  function finish(text = '') {
    step = undefined
    draft = undefined
    display(text)
  }
  function store(profile?: WheelProfile) {
    saved = profile
    let text = profile ? 'Kalibrointi on käytössä.' : 'Kalibrointi poistettiin.'
    try {
      if (profile) localStorage.setItem(preferenceKeys.wheel, JSON.stringify(profile))
      else localStorage.removeItem(preferenceKeys.wheel)
    } catch { text += ' Muutos koskee tätä istuntoa.' }
    finish(text)
  }
  capture.addEventListener('click', () => {
    if (!step) {
      neutral = neutralControls(devices)
      if (!neutral.some(t => t.kind === 'axis')) {
        display('Rattia ei tunnistettu. Liikuta rattia ja paina sen painiketta. Jos kahdella laitteella on sama nimi, irrota toinen.')
        return
      }
      left = gas = undefined
      step = 'left'
    } else if (step === 'preview') {
      if (draft && wheelInput(draft, devices)) store(draft)
      else display('Liitä kalibroitu laite uudelleen.')
      return
    } else {
      const travel = captureTravel(neutral, devices, t => {
        if (step === 'left') return t.kind === 'axis'
        if (step === 'right') return !!left && sameControl(t, left)
        return !!left && !sameControl(t, left)
      })
      if (!travel) { display('Riittävää liikettä ei havaittu.'); return }
      if (step === 'left') { left = travel; step = 'right' }
      else if (step === 'right' && left) {
        if ((travel.end - left.rest) * (left.end - left.rest) >= 0) { display('Käännä keskikohdan toiselle puolelle.'); return }
        right = travel.end
        step = 'gas'
      } else if (step === 'gas') { gas = travel; step = 'brake' }
      else if (left && gas) {
        const profile: WheelProfile = {version: 1, left, right, gas, brake: travel}
        if (!validProfile(profile)) { display('Kaasu ja jarru tarvitsevat eri liikesuunnat tai eri polkimet.'); return }
        draft = profile
        step = 'preview'
      }
    }
    display()
  })
  cancel.addEventListener('click', () => finish('Kalibrointi peruttiin.'))
  forget.addEventListener('click', () => store())
  dialog.addEventListener('close', () => finish())
  display()

  return (connected: Devices) => {
    devices = connected
    const active = saved && wheelInput(saved, devices)
    if (dialog.open && panel.open) {
      const sample = draft ? wheelInput(draft, devices) : !step ? active : undefined
      const pct = (v: number) => Math.round(v * 100) + ' %'
      const text = sample ? 'Ohjaus ' + pct(sample.steer) + ' · Kaasu ' + pct(sample.gas) + ' · Jarru ' + pct(sample.brake)
        : (draft || (saved && !step)) ? 'Kalibroitua laitetta ei ole kytketty.' : ''
      if (live.textContent !== text) live.textContent = text
    }
    return saved ? {profile: saved, input: active} : undefined
  }
}
