// @ts-check
import {createHash} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,readdirSync,renameSync,statSync,unlinkSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'

/** @param {string[]} inputs */
function fingerprint(inputs) {
  const paths=new Set()
  for (const input of inputs) {
    const path=resolve(input)
    if (!statSync(path).isDirectory()) paths.add(path)
    else for (const entry of readdirSync(path,{recursive:true,withFileTypes:true})) {
      if (entry.isFile() && !entry.name.endsWith('.pyc')) paths.add(join(entry.parentPath,entry.name))
    }
  }
  const hash=createHash('sha256')
  for (const path of [...paths].sort()) {
    const bytes=readFileSync(path)
    hash.update(JSON.stringify([path,bytes.length])).update(bytes)
  }
  return hash.digest('hex')
}

// Keep shards, locales and repeated cases distinct. Only completed cases with
// a closed browser context count. A successful suite always starts fresh next time.
/**
 * @param {string[]} files
 * @param {object} runtime
 * @param {string[]} inputs
 * @param {string} directory
 */
export function smokeProgress(files,runtime,inputs,directory) {
  const key=createHash('sha256').update(JSON.stringify([files,runtime])).digest('hex')
  const path=join(directory,key+'.json')
  const digest=fingerprint(inputs)
  /** @type {Set<number>} */
  const passed=new Set()
  if (existsSync(path)) {
    const text=readFileSync(path,'utf8')
    try {
      const state=JSON.parse(text)
      if (state?.key===key && state.digest===digest && Array.isArray(state.passed)
        && state.passed.length<files.length && new Set(state.passed).size===state.passed.length
        && state.passed.every(/** @param {number} i */ i=>Number.isInteger(i) && i>=0 && i<files.length)) {
        for (const i of state.passed) passed.add(i)
      }
    } catch { /* An incomplete file cannot establish a previous pass. */ }
  }
  mkdirSync(directory,{recursive:true})
  return {
    resumed:passed.size,
    /** @param {number} index */
    has:index=>passed.has(index),
    /** @param {number} index */
    record(index) {
      passed.add(index)
      const temp=path+'.'+process.pid+'.tmp'
      writeFileSync(temp,JSON.stringify({key,digest,passed:[...passed]}))
      renameSync(temp,path)
    },
    finish() {
      if (passed.size===files.length && existsSync(path)) unlinkSync(path)
    },
  }
}
