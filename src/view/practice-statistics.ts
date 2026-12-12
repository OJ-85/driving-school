import type { LessonLanguage } from '../content/lesson-translations'
import { practiceStatisticsKey } from '../controls/storage-keys'
import type { DriveReport } from '../learning/history'
import { practiceStatistic } from '../learning/practice-statistics'

const copy = {
  fi: {
    label: 'Osallistu harjoitustilastoihin',
    help: 'Lähetä tämän selainprofiilin päättyneistä harjoitusajoista harjoituksen tunnus ja tulos. Jos ajo jäi kesken tai siinä oli virhe, mukaan tulee ajankohta kymmenen sekunnin tarkkuudella ja mahdollinen arviointialue. Palvelin laskee suoritukset yhteen. Osallistuminen valitaan kussakin selainprofiilissa erikseen. Voit perua valinnan tästä.',
    unavailable: 'Selain ei voinut tallentaa valintaa.',
  },
  sv: {
    label: 'Delta i övningsstatistiken',
    help: 'Skicka övningens id och resultat när en körövning avslutas i den här webbläsarprofilen. Om övningen avbryts eller ett fel inträffar ingår ett tiosekundersintervall och i förekommande fall ett bedömningsområde. Servern räknar ihop resultaten. Du väljer separat i varje webbläsarprofil om du vill delta. Du kan stänga av detta här.',
    unavailable: 'Webbläsaren kunde inte spara ditt val.',
  },
  en: {
    label: 'Contribute to practice statistics',
    help: 'Send the exercise ID and outcome when a practice drive ends in this browser profile. For a mistake or an unfinished exercise, include a ten-second interval and the assessment area when available. The server adds up the results. You choose whether to participate separately in each browser profile. You can turn this off here.',
    unavailable: 'The browser could not save your choice.',
  },
}

export function setupPracticeStatistics(language: () => LessonLanguage) {
  const panel = document.getElementById('practice-statistics')!
  const checkbox = document.getElementById('share-practice-statistics') as HTMLInputElement
  let saveFailed = false
  function enabled() {
    if (saveFailed) return false
    try { return localStorage.getItem(practiceStatisticsKey) === 'true' } catch { return false }
  }
  function render() {
    panel.lang = language()
    const text = copy[language()]
    checkbox.checked = enabled()
    document.getElementById('statistics-label')!.textContent = text.label
    document.getElementById('statistics-help')!.textContent = text.help
    document.getElementById('statistics-status')!.textContent = saveFailed ? text.unavailable : ''
  }
  checkbox.addEventListener('change', () => {
    try {
      if (checkbox.checked) localStorage.setItem(practiceStatisticsKey, 'true')
      else localStorage.removeItem(practiceStatisticsKey)
      saveFailed = false
    } catch { saveFailed = true }
    render()
  })
  window.addEventListener('storage', event => { if (event.key === practiceStatisticsKey || event.key === null) render() })
  panel.hidden = false
  return {
    render,
    record(report: DriveReport, afterTick: number) {
      if (!enabled()) return
      void fetch('/api/practice-statistics', {
        method:'POST', mode:'same-origin', credentials:'omit', referrerPolicy:'no-referrer', redirect:'error',
        cache:'no-store', headers:{'Content-Type':'application/json'}, body:JSON.stringify(practiceStatistic(report, afterTick)),
      }).catch(() => {})
    },
  }
}
