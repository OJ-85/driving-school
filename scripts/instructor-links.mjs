import { createHash, createHmac, randomBytes } from 'node:crypto'
import { examSummary, lessonProgress, summarizeProgress } from '../src/learning/share-progress.ts'
import { snapshotFragment } from '../src/learning/instructor-snapshot.ts'

const digest = value => createHash('sha256').update(value).digest('hex')
const readerCode = (owner,salt) => 'view_'+createHmac('sha256',owner).update('instructor/'+salt).digest('base64url')

export function instructorLinks(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS instructor_links (
    account TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
    salt TEXT NOT NULL, reader TEXT UNIQUE NOT NULL, snapshot TEXT
  );
  CREATE TRIGGER IF NOT EXISTS refresh_instructor_summary AFTER INSERT ON drive_history
  BEGIN UPDATE instructor_links SET snapshot=NULL WHERE account=NEW.account; END;
  CREATE TRIGGER IF NOT EXISTS refresh_instructor_lessons AFTER INSERT ON completions
  BEGIN UPDATE instructor_links SET snapshot=NULL WHERE account=NEW.account; END;
  CREATE TRIGGER IF NOT EXISTS refresh_instructor_exams AFTER INSERT ON exam_history
  BEGIN UPDATE instructor_links SET snapshot=NULL WHERE account=NEW.account; END;`)
  // Rebuild previously cached summaries on the next read: version 1 added recent drives, 2 lessons and the exam.
  if (db.prepare('PRAGMA user_version').get().user_version < 2) {
    db.exec('BEGIN IMMEDIATE; UPDATE instructor_links SET snapshot=NULL; PRAGMA user_version=2; COMMIT;')
  }
  const getOrCreate = db.prepare(`INSERT INTO instructor_links(account,salt,reader) VALUES (?,?,?)
    ON CONFLICT(account) DO UPDATE SET salt=instructor_links.salt RETURNING salt`)
  const remove = db.prepare('DELETE FROM instructor_links WHERE account=?')
  const lookup = db.prepare('SELECT account,snapshot FROM instructor_links WHERE reader=?')
  const reports = db.prepare("SELECT json_extract(archive,'$.report') AS report FROM drive_history WHERE account=?")
  const cache = db.prepare('UPDATE instructor_links SET snapshot=? WHERE reader=?')
  const completed = db.prepare('SELECT task FROM completions WHERE account=?')
  const exams = db.prepare(`SELECT json_extract(result,'$.endedAt') AS endedAt, json_extract(result,'$.kind') AS kind,
    json_extract(result,'$.reason') AS reason FROM exam_history WHERE account=?`)

  return {
    create(account,owner) {
      const salt = randomBytes(24).toString('base64url')
      const link = getOrCreate.get(account,salt,digest(readerCode(owner,salt)))
      return readerCode(owner,link.salt)
    },
    revoke(account) { remove.run(account) },
    read(code) {
      if (!/^view_[A-Za-z0-9_-]{43}$/.test(code)) return
      const hash = digest(code)
      const row = lookup.get(hash)
      if (!row || row.snapshot !== null) return row?.snapshot
      db.exec('BEGIN IMMEDIATE')
      try {
        const link = lookup.get(hash)
        let snapshot = link?.snapshot
        if (snapshot === null) {
          const rows = Array.from(reports.iterate(link.account),row => JSON.parse(row.report))
          const lessons = lessonProgress(new Set(Array.from(completed.iterate(link.account),row => row.task)))
          const exam = examSummary(Array.from(exams.iterate(link.account),row => ({endedAt:row.endedAt,kind:row.kind ?? undefined,reason:row.reason})))
          const summary = summarizeProgress(rows,Date.now(),undefined,{lessons,exam})
          snapshot = summary ? snapshotFragment(summary) : ''
          cache.run(snapshot,hash)
        }
        db.exec('COMMIT')
        return snapshot
      } catch (error) {
        db.exec('ROLLBACK')
        throw error
      }
    },
  }
}
