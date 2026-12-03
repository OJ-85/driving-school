import { areas, skillGoals } from '../learning/assessment'
import { scenario } from '../sim/intersection'
import { startSession } from '../sim/replay'
import { exerciseChoices } from './exercises'
import { finlandSections, finlandPack } from '../content/finland-pack'
import { failurePacks, isFailurePack, type FailurePackId } from '../content/failure-packs'

const catalog = exerciseChoices.map(({ id, title, kind }) => ({
  id, title, topic: kind, goals: skillGoals(startSession(id)),
}))

export function createScenarioPicker(exercise: HTMLSelectElement, changeExercise: () => void) {
  const pack = document.getElementById('exercise-pack') as HTMLSelectElement
  const failureGroup = document.createElement('optgroup')
  failureGroup.label = 'Koeajon hylkäyssyyt'
  for (const [id, item] of Object.entries(failurePacks)) failureGroup.append(new Option(item.title, id))
  pack.append(failureGroup)
  const source = document.getElementById('pack-source') as HTMLAnchorElement
  const topic = document.getElementById('exercise-topic') as HTMLSelectElement
  const area = document.getElementById('exercise-area') as HTMLSelectElement
  const clear = document.getElementById('clear-filters')!
  const count = document.getElementById('filter-count')!
  const next = document.getElementById('next-pack-exercise') as HTMLButtonElement
  let afterPractice = false
  function showNext(show: boolean) {
    afterPractice = show
    const option = exercise.options[exercise.selectedIndex + 1]
    next.hidden = !show || !isFailurePack(pack.value) || !option
    if (!next.hidden) next.textContent = 'Seuraava harjoitus · ' + option.text
  }
  function showSource() {
    const section = finlandSections.get(exercise.value)
    source.hidden = pack.value !== 'finland' || !section
    if (section) {
      source.href = 'https://www.finlex.fi/fi/lainsaadanto/2018/729#sec_' + section
      source.textContent = 'Sääntö tieliikenteessä · Tieliikennelaki ' + section + ' §'
    }
  }

  function render(preferredId: string) {
    const inPack = pack.value === 'finland'
    const failure = isFailurePack(pack.value) ? failurePacks[pack.value] : undefined
    const choices = failure ? failure.exercises.map(id => catalog.find(item => item.id === id)!)
      : inPack ? catalog.filter(item => finlandSections.has(item.id)) : catalog
    const previousTopic = topic.value
    const topics = [...new Set(choices.map(item => item.topic))].sort((a, b) => a.localeCompare(b, 'fi'))
    topic.replaceChildren(new Option('Kaikki aiheet', ''), ...topics.map(value => new Option(value, value)))
    if (topics.includes(previousTopic)) topic.value = previousTopic
    const byTopic = choices.filter(item => !topic.value || item.topic === topic.value)
    const previousArea = area.value
    const available = areas.filter(name => byTopic.some(item => Object.hasOwn(item.goals, name)))
    area.replaceChildren(new Option('Kaikki osa-alueet', ''), ...available.map(name => new Option(name, name)))
    if (available.some(name => name === previousArea)) area.value = previousArea

    const matches = byTopic.filter(item => !area.value || Object.hasOwn(item.goals, area.value))
    if (inPack) {
      const byId = new Map(matches.map(item => [item.id, item]))
      exercise.replaceChildren(...finlandPack.flatMap(({title, sections}) => {
        const group = document.createElement('optgroup')
        group.label = title
        for (const id of Object.keys(sections)) {
          const item = byId.get(id)
          if (item) group.append(new Option(item.title, id))
        }
        return group.childElementCount ? [group] : []
      }))
    } else exercise.replaceChildren(...matches.map(item => new Option(item.title, item.id)))
    if (matches.some(item => item.id === preferredId)) exercise.value = preferredId
    showSource()
    showNext(afterPractice)
    const filtered = !!(topic.value || area.value)
    clear.hidden = !filtered
    count.textContent = filtered || pack.value ? 'Näytetään ' + matches.length + '/' + choices.length + ' harjoitusta.' : ''
  }

  function applyFilters() {
    const previous = exercise.value
    render(previous)
    if (previous !== exercise.value) changeExercise()
  }
  topic.addEventListener('change', applyFilters)
  pack.addEventListener('change', () => {
    topic.value = area.value = ''
    render(exercise.value)
    changeExercise()
  })
  area.addEventListener('change', applyFilters)
  clear.addEventListener('click', () => {
    topic.value = area.value = ''
    applyFilters()
    topic.focus()
  })
  exercise.addEventListener('change', () => { showSource(); changeExercise() })
  next.addEventListener('click', () => {
    if (next.hidden) return
    exercise.selectedIndex++
    showSource()
    changeExercise()
    exercise.focus()
  })
  render(scenario.id)

  return {
    showNext,
    openPack(collection: FailurePackId | 'finland', id: string) {
      pack.value = collection
      topic.value = area.value = ''
      render(id)
    },
    reveal(id: string) {
      const item = catalog.find(entry => entry.id === id)
      if (!item) return
      if ((pack.value === 'finland' && !finlandSections.has(id)) ||
        (isFailurePack(pack.value) && !failurePacks[pack.value].exercises.includes(id))) pack.value = ''
      if (topic.value !== item.topic) topic.value = ''
      if (area.value && !Object.hasOwn(item.goals, area.value)) area.value = ''
      render(id)
    },
  }
}
