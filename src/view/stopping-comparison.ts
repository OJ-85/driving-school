import { stoppingDistances } from '../content/braking-surfaces'

const format = new Intl.NumberFormat('fi', { maximumFractionDigits: 1 })
const figure = document.getElementById('stopping-comparison')!
const picker = document.getElementById('comparison-speed') as HTMLSelectElement
const rows = document.getElementById('stopping-distances')!

function draw() {
  const values = stoppingDistances(Number(picker.value))
  const longest = Math.max(...values.map(row => row.total))
  rows.replaceChildren(...values.map(({ label, reaction, braking, total }) => {
    const row = document.createElement('li')
    const name = document.createElement('strong')
    name.textContent = label + ' · ' + format.format(total) + ' m'
    const bar = document.createElement('div')
    bar.className = 'stopping-bar'
    bar.setAttribute('aria-hidden', 'true')
    for (const distance of [reaction, braking]) {
      const segment = document.createElement('span')
      segment.style.width = (100 * distance / longest) + '%'
      bar.append(segment)
    }
    const detail = document.createElement('small')
    detail.textContent = 'Reaktio ' + format.format(reaction) + ' m + jarrutus ' + format.format(braking) + ' m'
    row.append(name, bar, detail)
    return row
  }))
}
picker.addEventListener('change', draw)

export function showStoppingComparison(measuredKmh?: number) {
  figure.hidden = measuredKmh === undefined
  if (measuredKmh === undefined) return
  const measured = new Option('Oma jarrutusnopeus · ' + format.format(measuredKmh) + ' km/h', String(measuredKmh))
  picker.replaceChildren(measured, ...[20, 30, 50, 80, 100, 120].filter(n => n !== measuredKmh)
    .map(n => new Option(n + ' km/h', String(n))))
  picker.selectedIndex = 0
  draw()
}
