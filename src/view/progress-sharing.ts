import { snapshotFragment } from '../learning/instructor-snapshot'
import { summarizeProgress } from '../learning/share-progress'
import type { DriveReport } from '../learning/history'

export function createProgressSharing() {
  const field = document.getElementById('share-url') as HTMLInputElement
  const preview = document.getElementById('preview-share') as HTMLAnchorElement
  const result = document.getElementById('share-result')!
  const status = document.getElementById('share-status')!
  let reports: readonly DriveReport[] = []

  document.getElementById('create-share')!.addEventListener('click', () => {
    const snapshot = summarizeProgress(reports, Date.now())
    if (!snapshot) return
    const url = new URL('opettaja.html', location.href)
    url.hash = snapshotFragment(snapshot)
    field.value = preview.href = url.href
    result.hidden = false
    status.textContent = 'Lukulinkki on valmis.'
    field.focus()
    field.select()
  })

  document.getElementById('copy-share')!.addEventListener('click', async () => {
    const link = field.value
    try {
      await navigator.clipboard.writeText(link)
      if (field.value === link) status.textContent = 'Linkki kopioitu.'
    } catch {
      if (field.value !== link) return
      field.focus()
      field.select()
      status.textContent = 'Kopioi valittu linkki selaimen kopiointitoiminnolla.'
    }
  })

  return (rows: readonly DriveReport[]) => {
    reports = rows
    result.hidden = true
    field.value = ''
    preview.removeAttribute('href')
    status.textContent = ''
  }
}
