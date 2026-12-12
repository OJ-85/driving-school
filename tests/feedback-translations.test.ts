import { expect, it } from 'vitest'
import { cityRule } from '../src/content/city-feedback'
import { ruralRule } from '../src/content/rural-feedback'
import { residentialRule } from '../src/content/residential-feedback'
import { junctionFeedback } from '../src/content/junction-feedback'
import busStop from '../src/content/bus-stop.json'
import departure from '../src/content/curb-departure.json'
import laneChange from '../src/content/lane-change.json'
import leftTurn from '../src/content/left-turn.json'
import parking from '../src/content/parking.json'
import sharedStreet from '../src/content/shared-street.json'
import roadworks from '../src/content/roadworks.json'
import railway from '../src/content/railway.json'
import crossings from '../src/content/crossings.json'
import narrow from '../src/content/narrow-street.json'
import roundabout from '../src/content/roundabout.json'
import cycleTurn from '../src/content/cycle-turn.json'
import motorway from '../src/content/motorway.json'
import overtaking from '../src/content/overtaking.json'
import ruralEntry from '../src/content/rural-entry.json'
import ruralTour from '../src/content/rural-tour.json'
import signposted from '../src/content/signposted.json'
import detour from '../src/content/detour.json'
import junctionRules from '../src/content/junction-rules.json'

type Text = { title: string, tip: string }
type Translate = (key: string, rule: Text, language: 'sv' | 'en') => Text

// Every rule a drive can report must read in Swedish and English, not fall back to Finnish.
it('translates every feedback rule into Swedish and English', () => {
  const missing: string[] = []
  const check = (label: string, rules: Record<string, unknown>, translate: Translate) => {
    for (const [key, rule] of Object.entries(rules) as [string, Text][]) {
      if (typeof rule?.title !== 'string') continue
      for (const language of ['sv', 'en'] as const) {
        const text = translate(key, rule, language)
        if (text.title === rule.title || text.tip === rule.tip) missing.push(label + '.' + key + ' ' + language)
      }
    }
  }
  const city = (family: Parameters<typeof cityRule>[0]): Translate => (key, rule, language) => cityRule(family, key, rule, language)
  const rural = (family: Parameters<typeof ruralRule>[0]): Translate => (key, rule, language) => ruralRule(family, key, rule, language)
  const residential = (family: Parameters<typeof residentialRule>[0]): Translate => (key, rule, language) => residentialRule(family, key, rule, language)
  check('bus-stop', busStop.rules, city('bus-stop'))
  check('departure', departure.rules, city('departure'))
  check('lane-change', laneChange.rules, city('lane-change'))
  check('left-turn', leftTurn.rules, city('left-turn'))
  check('parking', parking.rules, city('parking'))
  check('shared-street', sharedStreet.rules, city('shared-street'))
  check('roadworks', roadworks.rules, city('roadworks'))
  check('railway', railway.rules, city('railway'))
  check('crossing', crossings.rules, residential('crossing'))
  check('narrow', narrow.rules, residential('narrow'))
  check('ring', roundabout.rules, residential('ring'))
  check('turn', cycleTurn.rules, residential('turn'))
  check('motorway', motorway.rules, rural('motorway'))
  check('overtaking', overtaking.rules, rural('overtaking'))
  check('rural-entry', ruralEntry.rules, rural('rural-entry'))
  check('rural-tour', ruralTour.rules, rural('rural-tour'))
  check('signposted', {...signposted.rules, closed: detour.closedRule}, rural('signposted'))
  check('junction', junctionRules, (key, rule, language) =>
    (junctionFeedback[language].rules as Partial<Record<string, Text>>)[key] ?? cityRule('shared', key, rule, language))
  expect(missing).toEqual([])
})
