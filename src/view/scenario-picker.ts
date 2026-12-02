import { areas, skillGoals } from '../learning/assessment'
import { scenario } from '../sim/intersection'
import { startSession } from '../sim/replay'
import { exerciseChoices } from './exercises'

const catalog = exerciseChoices.map(({ id, title, kind }) => ({
  id, title, topic: kind, goals: skillGoals(startSession(id, scenario.seed)),
}))

export function createScenarioPicker(exercise: HTMLSelectElement, changeExercise: () => void) {
  const topic = document.getElementById('exercise-topic') as HTMLSelectElement
  const area = document.getElementById('exercise-area') as HTMLSelectElement
  const clear = document.getElementById('clear-filters')!
  const count = document.getElementById('filter-count')!
  const topics = [...new Set(catalog.map(item => item.topic))].sort((a, b) => a.localeCompare(b, 'fi'))
  topic.replaceChildren(new Option('Kaikki aiheet', ''), ...topics.map(value => new Option(value, value)))

  function render(preferredId: string) {
    const byTopic = catalog.filter(item => !topic.value || item.topic === topic.value)
    const previousArea = area.value
    const available = areas.filter(name => byTopic.some(item => Object.hasOwn(item.goals, name)))
    area.replaceChildren(new Option('Kaikki osa-alueet', ''), ...available.map(name => new Option(name, name)))
    if (available.some(name => name === previousArea)) area.value = previousArea

    const matches = byTopic.filter(item => !area.value || Object.hasOwn(item.goals, area.value))
    exercise.replaceChildren(...matches.map(item => new Option(item.title, item.id)))
    if (matches.some(item => item.id === preferredId)) exercise.value = preferredId
    const filtered = !!(topic.value || area.value)
    clear.hidden = !filtered
    count.textContent = filtered ? 'Näytetään ' + matches.length + '/' + catalog.length + ' harjoitusta.' : ''
  }

  function applyFilters() {
    const previous = exercise.value
    render(previous)
    if (previous !== exercise.value) changeExercise()
  }
  topic.addEventListener('change', applyFilters)
  area.addEventListener('change', applyFilters)
  clear.addEventListener('click', () => {
    topic.value = area.value = ''
    applyFilters()
    topic.focus()
  })
  exercise.addEventListener('change', changeExercise)
  render(scenario.id)

  return {
    reveal(id: string) {
      const item = catalog.find(entry => entry.id === id)
      if (!item) return
      if (topic.value !== item.topic) topic.value = ''
      if (area.value && !Object.hasOwn(item.goals, area.value)) area.value = ''
      render(id)
    },
  }
}
