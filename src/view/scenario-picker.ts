import { areas, skillGoals } from '../learning/assessment'
import { scenario } from '../sim/intersection'
import { startSession } from '../sim/replay'
import { exerciseChoices } from './exercises'
import { assessmentText } from '../content/assessment-translations'
import { milestoneText } from '../content/learner-milestones'
import { guidedTaskText } from '../content/guided-task-translations'
import { lessonArea, type LessonLanguage } from '../content/lesson-translations'
import { trafficActEditions } from '../content/law-reviews'
import { pickerText, topicLabel } from '../content/scenario-picker-text'
import { scenarioConditions } from '../content/scenario-conditions'
import { progressCopy } from './lesson-progress-copy'
import { finlandSections, finlandPack } from '../content/finland-pack'
import { coreTraffic, koivulaIds, type PracticePack } from '../content/practice-packs'
import { failurePacks, isFailurePack, type FailurePackId } from '../content/failure-packs'
import { examResultText, failurePackTitle } from '../content/exam-result-text'

const catalog = exerciseChoices.map(({ id, title, brief, kind }) => ({
  id, title, brief, topic: kind, goals: skillGoals(startSession(id)),
}))

export function createScenarioPicker(exercise: HTMLSelectElement, changeExercise: () => void) {
  const pack = document.getElementById('exercise-pack') as HTMLSelectElement
  const traffic = document.getElementById('traffic-density') as HTMLSelectElement
  let customTraffic: string | undefined
  const failureGroup = document.createElement('optgroup')

  for (const [id, item] of Object.entries(failurePacks)) failureGroup.append(new Option(item.title, id))
  pack.append(failureGroup)
  const source = document.getElementById('pack-source') as HTMLAnchorElement
  const conditionOptions = document.getElementById('condition-options')!
  const condition = document.getElementById('exercise-condition') as HTMLSelectElement
  const topic = document.getElementById('exercise-topic') as HTMLSelectElement
  const area = document.getElementById('exercise-area') as HTMLSelectElement
  const clear = document.getElementById('clear-filters')!
  const count = document.getElementById('filter-count')!
  const next = document.getElementById('next-pack-exercise') as HTMLButtonElement
  const back = document.getElementById('return-exam-feedback') as HTMLButtonElement
  let examPractice: { exercise: string, pack?: FailurePackId } | undefined
  let afterPractice = false
  let afterCleanRun = false
  let preferred: LessonLanguage = 'fi'

  function clearExamReturn() {
    examPractice = undefined
    back.hidden = true
    back.onclick = null
  }

  // A failure pack always offers its next exercise; any other list offers it after a clean run.
  function showNext(show: boolean, clean = afterCleanRun) {
    afterPractice = show
    afterCleanRun = clean
    const option = exercise.options[exercise.selectedIndex + 1]
    next.hidden = !show || !(isFailurePack(pack.value) || clean) || !option
    next.classList.toggle('secondary', !clean)
    if (!next.hidden) {
      next.lang = preferred
      next.textContent = pickerText[preferred].next + ' · ' + option.text
    }
  }
  function showSelection() {
    if (examPractice && (examPractice.pack ? pack.value !== examPractice.pack : exercise.value !== examPractice.exercise)) {
      clearExamReturn()
    }
    // Keep the learner's custom setting when switching out of the core pack.
    traffic.disabled = pack.value === 'koivula'
    if (traffic.disabled) {
      customTraffic ??= traffic.value
      traffic.value = coreTraffic(exercise.value) === 'busy' ? 'busy' : ''
    } else if (customTraffic !== undefined) {
      traffic.value = customTraffic
      customTraffic = undefined
    }
    // Keep the pack and its active filters authoritative for every shortcut.
    const variants = scenarioConditions(exercise.value, preferred)
    if (variants.length) {
      const allowed = new Set(Array.from(exercise.options, option => option.value))
      conditionOptions.lang = preferred
      condition.labels![0].textContent = pickerText[preferred].conditions
      condition.replaceChildren(...variants.filter(item => allowed.has(item.id)).map(item => new Option(item.label, item.id)))
      condition.value = exercise.value
    } else condition.replaceChildren()
    conditionOptions.hidden = condition.length < 2
    const section = finlandSections.get(exercise.value)
    source.hidden = pack.value !== 'finland' || !section
    if (section) {
      const act = trafficActEditions[preferred]
      source.lang = preferred
      source.hreflang = act.language
      source.href = act.url + '#sec_' + section
      source.textContent = preferred === 'fi' ? 'Sääntö tieliikenteessä · Tieliikennelaki ' + section + ' §'
        : act.title + (preferred === 'sv' ? ', ' + section + ' §' : ', section ' + section)
    }
  }

  function render(preferredId: string) {
    const inFinland = pack.value === 'finland'
    const language = preferred
    const copy = pickerText[language]
    back.lang = language
    back.textContent = examResultText[language].back
    pack.labels![0].lang = pack.lang = preferred
    pack.labels![0].textContent = pickerText[preferred].pack
    pack.options[0].text = pickerText[preferred].all
    for (const id of ['koivula','finland'] as const) {
      pack.querySelector<HTMLOptionElement>('option[value="' + id + '"]')!.text = milestoneText[preferred][id]
    }
    failureGroup.lang = preferred
    failureGroup.label = examResultText[preferred].packGroup
    failureGroup.querySelectorAll('option').forEach(option => {
      if (isFailurePack(option.value)) option.text = failurePackTitle(option.value,preferred)
    })
    for (const [select, label] of [[exercise,copy.choose], [topic,copy.topic], [area,copy.area]] as const) {
      select.lang = select.labels![0].lang = language
      select.labels![0].textContent = label
    }
    const filters = document.getElementById('exercise-filters')!
    filters.lang = count.lang = language
    filters.querySelector('summary')!.textContent = copy.filters
    clear.textContent = copy.clear
    const speed = document.getElementById('entry-speed') as HTMLSelectElement
    speed.labels![0].lang = language
    speed.labels![0].textContent = progressCopy[language].speed
    traffic.lang = traffic.labels![0].lang = language
    traffic.labels![0].textContent = copy.density
    for (const option of Array.from(traffic.options)) option.text = copy.traffic[option.value as keyof typeof copy.traffic]
    const failure = isFailurePack(pack.value) ? failurePacks[pack.value] : undefined
    const order = pack.value === 'koivula' ? koivulaIds : failure?.exercises
    const choices = order ? order.map(id => catalog.find(item => item.id === id)!)
      : inFinland ? catalog.filter(item => finlandSections.has(item.id)) : catalog
    const previousTopic = topic.value
    const topics = [...new Set(choices.map(item => item.topic))].sort((a, b) => topicLabel(a,language).localeCompare(topicLabel(b,language), language))
    topic.replaceChildren(new Option(copy.topics, ''), ...topics.map(value => new Option(topicLabel(value,language), value)))
    if (topics.includes(previousTopic)) topic.value = previousTopic
    const byTopic = choices.filter(item => !topic.value || item.topic === topic.value)
    const previousArea = area.value
    const available = areas.filter(name => byTopic.some(item => Object.hasOwn(item.goals, name)))
    area.replaceChildren(new Option(copy.areas, ''), ...available.map(name => new Option(assessmentText[language].areas[name], name)))
    if (available.some(name => name === previousArea)) area.value = previousArea

    const matches = byTopic.filter(item => !area.value || Object.hasOwn(item.goals, area.value))
    if (inFinland) {
      const byId = new Map(matches.map(item => [item.id, item]))
      exercise.replaceChildren(...finlandPack.flatMap(({title, sections}) => {
        const group = document.createElement('optgroup')
        group.label = title === 'Talvi' ? milestoneText[language].winter : lessonArea({area:title}, language)
        for (const id of Object.keys(sections)) {
          const item = byId.get(id)
          if (item) group.append(new Option(guidedTaskText(item, language).title, id))
        }
        return group.childElementCount ? [group] : []
      }))
    } else if (order || topic.value) exercise.replaceChildren(...matches.map(item => new Option(guidedTaskText(item, language).title, item.id)))
    else {
      // The full list groups exercises by topic, in the order each topic first appears.
      const groups = new Map<string, HTMLOptGroupElement>()
      for (const item of matches) {
        let group = groups.get(item.topic)
        if (!group) {
          group = document.createElement('optgroup')
          group.label = topicLabel(item.topic, language)
          groups.set(item.topic, group)
        }
        group.append(new Option(guidedTaskText(item, language).title, item.id))
      }
      exercise.replaceChildren(...groups.values())
    }
    if (matches.some(item => item.id === preferredId)) exercise.value = preferredId
    showSelection()
    showNext(afterPractice)
    const filtered = !!(topic.value || area.value)
    clear.hidden = !filtered
    count.textContent = filtered || pack.value ? copy.count(matches.length, choices.length) : ''
  }

  function applyFilters() {
    const previous = exercise.value
    render(previous)
    if (previous !== exercise.value) changeExercise()
  }
  topic.addEventListener('change', applyFilters)
  pack.addEventListener('change', () => {
    clearExamReturn()
    topic.value = area.value = ''
    render(pack.value === 'koivula' ? koivulaIds[0] : exercise.value)
    changeExercise()
  })
  area.addEventListener('change', applyFilters)
  clear.addEventListener('click', () => {
    topic.value = area.value = ''
    applyFilters()
    topic.focus()
  })
  exercise.addEventListener('change', () => { showSelection(); changeExercise() })
  condition.addEventListener('change', () => {
    if (conditionOptions.hidden || !condition.value || condition.value === exercise.value) return
    exercise.value = condition.value
    showSelection()
    changeExercise()
  })
  next.addEventListener('click', () => {
    if (next.hidden) return
    exercise.selectedIndex++
    showSelection()
    changeExercise()
    exercise.focus()
  })
  render(scenario.id)

  return {
    showNext,
    clearExamReturn,
    linkExam(open: () => void, pack?: FailurePackId) {
      examPractice = {exercise: exercise.value, pack}
      back.onclick = open
      back.hidden = false
    },

    setLanguage(language: LessonLanguage) {
      preferred = language
      render(exercise.value)
    },
    openPack(collection: FailurePackId | PracticePack, id: string) {
      pack.value = collection
      topic.value = area.value = ''
      render(id)
    },
    // History and theory shortcuts supply their own traffic before reveal().
    setTraffic(value: string) {
      if (pack.value === 'koivula') pack.value = ''
      customTraffic = undefined
      traffic.value = value
    },
    reveal(id: string) {
      const item = catalog.find(entry => entry.id === id)
      if (!item) return
      if ((pack.value === 'finland' && !finlandSections.has(id)) ||
        (pack.value === 'koivula' && !koivulaIds.includes(id)) ||
        (isFailurePack(pack.value) && !failurePacks[pack.value].exercises.includes(id))) pack.value = ''
      if (topic.value !== item.topic) topic.value = ''
      if (area.value && !Object.hasOwn(item.goals, area.value)) area.value = ''
      render(id)
    },
  }
}
