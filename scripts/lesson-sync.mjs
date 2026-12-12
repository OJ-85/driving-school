import { createHash, randomBytes } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { pathToFileURL } from 'node:url'
import { lessonCompletionKeys } from '../src/learning/lessons.ts'

import { clipCompletionKeys } from '../src/learning/hazard-catalog.ts'

import { knownTheoryCards, mergeTheoryCard, theoryIds } from '../src/learning/theory-sync.ts'

import { examPageSize, validExamId, validSharedExam } from '../src/learning/exam-sync.ts'

import { drivePageSize, validDriveId, validSharedDrive } from '../src/learning/drive-sync.ts'

import { instructorLinks } from './instructor-links.mjs'
import { createPracticeCounter } from './practice-statistics.mjs'

const prefix = '/api/lesson-sync/'

class RequestError extends Error {
  constructor(status) {
    super()
    this.status = status
  }
}

async function readJson(request, maxBytes = 16 * 1024) {
  if (request.headers['content-type']?.split(';')[0].trim() !== 'application/json') throw new RequestError(415)
  const chunks = []
  let length = 0
  if (Number(request.headers['content-length']) > maxBytes) throw new RequestError(413)
  for await (const chunk of request.iterator({destroyOnReturn:false})) {
    length += chunk.length
    if (length > maxBytes) throw new RequestError(413)
    chunks.push(chunk)
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')) }
  catch { throw new RequestError(400) }
}

const digest = code => createHash('sha256').update(code).digest('hex')

function validMarks(marks, allowed) {
  return Array.isArray(marks) && marks.length <= allowed.size && marks.every(key => allowed.has(key))
}

export function createLessonSyncServer(filename, {practiceStats = false} = {}) {
  const db = new DatabaseSync(filename)
  db.exec(`PRAGMA foreign_keys=ON;
    PRAGMA busy_timeout=5000;
    PRAGMA secure_delete=ON;
    CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY);
    CREATE TABLE IF NOT EXISTS completions (
      account TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      task TEXT NOT NULL, PRIMARY KEY(account, task)
    );
    CREATE TABLE IF NOT EXISTS theory_progress (
      account TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      question TEXT NOT NULL, card TEXT NOT NULL, PRIMARY KEY(account, question)
    );
    CREATE TABLE IF NOT EXISTS exam_history (
      account TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      attempt TEXT NOT NULL, result TEXT NOT NULL, PRIMARY KEY(account,attempt)
    );
    CREATE TABLE IF NOT EXISTS drive_history (
      account TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      drive TEXT NOT NULL, archive TEXT NOT NULL, PRIMARY KEY(account,drive)
    );`)
  const countPractice = practiceStats ? createPracticeCounter(db) : undefined
  const instructors = instructorLinks(db)
  const create = db.prepare('INSERT INTO accounts(id) VALUES (?)')
  const find = db.prepare('SELECT id FROM accounts WHERE id=?')
  const remove = db.prepare('DELETE FROM accounts WHERE id=?')
  const add = db.prepare('INSERT INTO completions(account,task) VALUES (?,?) ON CONFLICT DO NOTHING')
  const list = db.prepare('SELECT task FROM completions WHERE account=? ORDER BY task')
  const listCards = db.prepare('SELECT card FROM theory_progress WHERE account=? ORDER BY question')
  const putCard = db.prepare('INSERT INTO theory_progress VALUES (?,?,?) ON CONFLICT(account,question) DO UPDATE SET card=excluded.card')
  const examPage = db.prepare('SELECT result FROM exam_history WHERE account=? AND attempt>? ORDER BY attempt LIMIT ?')
  const putExam = db.prepare(`INSERT INTO exam_history(account,attempt,result) VALUES (?,?,?)
    ON CONFLICT(account,attempt) DO UPDATE SET result=json_set(exam_history.result,'$.answers',json_extract(excluded.result,'$.answers'))
    WHERE json_type(exam_history.result,'$.answers') IS NULL AND json_type(excluded.result,'$.answers')='array'`)
  const fillExamEvidence = db.prepare(`UPDATE exam_history SET result=json_set(result,'$.evidence',json(?))
    WHERE account=? AND attempt=? AND json_type(result,'$.evidence') IS NULL
      AND json_extract(result,'$.ticks')=? AND json_extract(result,'$.endedAt')=?`)
  const fillExamPractice = db.prepare(`UPDATE exam_history SET result=json_set(result,'$.practiceId',?)
    WHERE account=? AND attempt=? AND json_type(result,'$.practiceId') IS NULL
      AND json_extract(result,'$.ticks')=? AND json_extract(result,'$.endedAt')=?`)
  const driveIds = db.prepare('SELECT drive FROM drive_history WHERE account=? AND drive>? ORDER BY drive LIMIT ?')
  const getDrive = db.prepare('SELECT archive FROM drive_history WHERE account=? AND drive=?')
  const putDrive = db.prepare('INSERT INTO drive_history(account,drive,archive) VALUES (?,?,?) ON CONFLICT DO NOTHING')
  function syncCards(id, incoming) {
    const cards = new Map(listCards.all(id).map(row => {
      const card = JSON.parse(row.card)
      return [card.id,card]
    }))
    for (const card of incoming) {
      const prior = cards.get(card.id), merged = mergeTheoryCard(prior,card)
      if (prior && prior.passed === merged.passed && prior.updated === merged.updated &&
          prior.step === merged.step && prior.dueDay === merged.dueDay) continue
      putCard.run(id,card.id,JSON.stringify(merged))
      cards.set(card.id,merged)
    }
    // Stored cards for questions this build no longer has are not sent back.
    return [...cards.values()].filter(card => theoryIds.has(card.id))
  }
  function account(request) {
    const code = /^Bearer ([A-Za-z0-9_-]{32})$/.exec(request.headers.authorization ?? '')?.[1]
    if (!code) throw new RequestError(401)
    const id = digest(code)
    if (!find.get(id)) throw new RequestError(401)
    return id
  }
  const server = createServer({ requestTimeout: 15000 }, async (request, response) => {
    response.setHeader('Cache-Control', 'no-store')
    response.setHeader('Content-Type', 'application/json')
    response.setHeader('X-Content-Type-Options', 'nosniff')
    try {
      if (countPractice && request.method === 'POST' && request.url === '/api/practice-statistics') {
        if (!countPractice(await readJson(request,512))) throw new RequestError(400)
        response.writeHead(204).end()
      } else if (request.method === 'POST' && request.url === prefix+'accounts') {
        const input = await readJson(request)
        if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).length) throw new RequestError(400)
        const code = randomBytes(24).toString('base64url')
        create.run(digest(code))
        response.writeHead(201).end(JSON.stringify({code}))
      } else if (request.method === 'POST' && [prefix+'merge',prefix+'merge-theory'].includes(request.url)) {
        const withTheory = request.url === prefix+'merge-theory'
        const input = await readJson(request,withTheory ? 256 * 1024 : undefined)
        if (!validMarks(input?.keys, lessonCompletionKeys) ||
            (input.clips !== undefined && !validMarks(input.clips, clipCompletionKeys)) ||
            (withTheory && !knownTheoryCards(input.theory))) throw new RequestError(400)
        let marks, theory
        db.exec('BEGIN IMMEDIATE')
        try {
          const id = account(request)
          for (const key of [...input.keys, ...(input.clips ?? [])]) add.run(id,key)
          marks = list.all(id).map(row => row.task)
          if (withTheory) theory = syncCards(id,knownTheoryCards(input.theory))
          db.exec('COMMIT')
        } catch (error) {
          db.exec('ROLLBACK')
          throw error
        }
        const result = { keys: marks.filter(key => lessonCompletionKeys.has(key)) }
        if (input.clips !== undefined) result.clips = marks.filter(key => clipCompletionKeys.has(key))
        if (withTheory) result.theory = theory
        if (input.examHistory === true) result.examHistory = true
        if (input.examEvidence === true) result.examEvidence = true
        if (input.examPractice === true) result.examPractice = true
        if (input.driveHistory === true) result.driveHistory = true
        response.end(JSON.stringify(result))
      } else if (request.method === 'POST' && [prefix+'exam-history',prefix+'exam-history-evidence'].includes(request.url)) {
        const evidence = request.url === prefix+'exam-history-evidence'
        const input = await readJson(request,256 * 1024)
        const id = account(request)
        if (!input || typeof input !== 'object') throw new RequestError(400)
        const withPractice = evidence && input.withPractice === true
        if (Object.keys(input).length !== (withPractice ? 2 : 1)) throw new RequestError(400)
        if (Array.isArray(input.attempts) && input.attempts.length <= examPageSize && input.attempts.every(validSharedExam)) {
          db.exec('BEGIN IMMEDIATE')
          try {
            for (const attempt of input.attempts) {
              if (!evidence && attempt.evidence !== undefined) throw new RequestError(400)
              if (!withPractice && attempt.practiceId !== undefined) throw new RequestError(400)
              putExam.run(id,attempt.id,JSON.stringify(attempt))
              if (attempt.evidence) fillExamEvidence.run(JSON.stringify(attempt.evidence),id,attempt.id,attempt.ticks,attempt.endedAt)
              if (attempt.practiceId) fillExamPractice.run(attempt.practiceId,id,attempt.id,attempt.ticks,attempt.endedAt)
            }
            db.exec('COMMIT')
          } catch (error) {
            db.exec('ROLLBACK')
            throw error
          }
          response.end('{}')
        } else if (input.after === null || validExamId(input.after)) {
          const rows = examPage.all(id,input.after ?? '',examPageSize+1)
          const attempts = rows.slice(0,examPageSize).map(row => {
            const attempt = JSON.parse(row.result)
            if (!evidence) delete attempt.evidence
            if (!withPractice) delete attempt.practiceId
            return attempt
          })
          response.end(JSON.stringify({attempts,next:rows.length > examPageSize ? attempts.at(-1).id : null}))
        } else throw new RequestError(400)
      } else if (request.method === 'POST' && request.url === prefix+'drive-history') {
        account(request)
        const input = await readJson(request,64 * 1024 * 1024)
        const id = account(request)
        if (!input || typeof input !== 'object') throw new RequestError(400)
        if (Object.keys(input).length === 1 && (input.after === null || validDriveId(input.after))) {
          const rows = driveIds.all(id,input.after ?? '',drivePageSize+1)
          const ids = rows.slice(0,drivePageSize).map(row => row.drive)
          response.end(JSON.stringify({ids,next:rows.length > drivePageSize ? ids.at(-1) : null}))
        } else if (Object.keys(input).length === 1 && validDriveId(input.id)) {
          const row = getDrive.get(id,input.id)
          if (!row) throw new RequestError(404)
          response.end(row.archive)
        } else if (validSharedDrive(input)) {
          putDrive.run(id,input.report.id,JSON.stringify(input))
          response.end('{}')
        } else throw new RequestError(400)
      } else if (request.method === 'POST' && request.url === prefix+'instructor-link') {
        const input = await readJson(request)
        if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).length) throw new RequestError(400)
        const owner = account(request)
        const code = instructors.create(owner,request.headers.authorization.slice(7))
        response.end(JSON.stringify({code}))
      } else if (request.method === 'DELETE' && request.url === prefix+'instructor-link') {
        instructors.revoke(account(request))
        response.writeHead(204).end()
      } else if (request.method === 'GET' && request.url === prefix+'instructor-report') {
        const code = /^Bearer (view_[A-Za-z0-9_-]{43})$/.exec(request.headers.authorization ?? '')?.[1]
        const snapshot = code && instructors.read(code)
        if (snapshot === undefined) throw new RequestError(404)
        response.end(JSON.stringify({snapshot:snapshot || null}))
      } else if (request.method === 'DELETE' && request.url === prefix+'account') {
        remove.run(account(request))
        response.writeHead(204).end()
      } else throw new RequestError(404)
    } catch (error) {
      request.resume()
      response.writeHead(error instanceof RequestError ? error.status : 500).end('{}')
    }
  })
  server.on('close', () => db.close())
  return server
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const filename = process.env.AJOVUORO_SYNC_DB || join(homedir(), '.ajovuoro', 'lesson-sync.sqlite')
  mkdirSync(dirname(filename), { recursive: true, mode: 0o700 })
  const port = Number(process.env.AJOVUORO_SYNC_PORT || 8787)
  const server = createLessonSyncServer(filename, {practiceStats:process.env.AJOVUORO_PRACTICE_STATS === '1'})
  server.listen(port, '127.0.0.1', () => console.log('Lesson sync listening on port', server.address().port))
}
