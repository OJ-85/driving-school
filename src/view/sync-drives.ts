import { withAllAreas } from '../learning/save-format'
import { drivePageSize, validDriveId, validSharedDrive } from '../learning/drive-sync'
import { readSavedDrive, savedDriveIds, saveDrive } from '../learning/progress'

export async function syncDrives(send: (resource:string,body:unknown) => Promise<Response>) {
  async function request(body: unknown) {
    const response = await send('drive-history',body)
    if (!response.ok) throw Error()
    return response.json()
  }
  const local = await savedDriveIds(), remote = new Set<string>()
  let after: string | null = null
  do {
    const page = await request({after})
    if (!Array.isArray(page.ids) || page.ids.length > drivePageSize) throw Error()
    for (const id of page.ids) {
      if (!validDriveId(id) || (after !== null && id <= after)) throw Error()
      remote.add(id)
      after = id
    }
    if (page.next !== null && (page.ids.length !== drivePageSize || after !== page.next)) throw Error()
    after = page.next
  } while (after !== null)

  let shared = 0, skipped = 0
  for (const id of remote) {
    if (!local.has(id)) {
      const drive = await request({id})
      if (!validSharedDrive(drive) || drive.report.id !== id) { skipped++; continue }
      await saveDrive({...drive.report,assessment:withAllAreas(drive.report.assessment)},drive.replay)
    }
    shared++
  }
  for (const id of local) {
    if (remote.has(id)) continue
    const drive = await readSavedDrive(id)
    if (!drive) { skipped++; continue }
    const response = await send('drive-history',drive)
    if (response.status === 400 || response.status === 413) { skipped++; continue }
    if (!response.ok) throw Error()
    shared++
  }
  return {shared,skipped}
}
