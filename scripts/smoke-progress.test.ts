import {mkdtempSync,mkdirSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {expect,it,onTestFinished} from 'vitest'
import {smokeProgress} from './smoke-progress.mjs'

const files=['a.js','a.js?language=sv','a.js','b.mjs']
function setup() {
  const root=mkdtempSync(join(tmpdir(),'ajovuoro-smoke-'))
  onTestFinished(()=>rmSync(root,{recursive:true,force:true}))
  const inputs=join(root,'build'), test=join(root,'case.js'), output=join(root,'output')
  mkdirSync(inputs)
  writeFileSync(join(inputs,'index.html'),'v1')
  writeFileSync(test,'test')
  const open=(cases=files,browser='Edge 1')=>smokeProgress(cases,{browser},[inputs,test],output)
  return {open,inputs,test,output}
}

it('retries failures and interruptions while keeping duplicate cases independent',()=>{
  const {open}=setup()
  const run=open()
  run.record(0)
  run.record(3)
  run.finish()
  const retry=open()
  expect(retry.resumed).toBe(2)
  expect(files.map((_,i)=>retry.has(i))).toEqual([true,false,false,true])
  retry.record(1)
  const interrupted=open()
  expect(interrupted.resumed).toBe(3)
  interrupted.record(2)
  expect(open().resumed).toBe(0) // Even if interrupted just before cleanup.
  interrupted.finish()
  expect(open().resumed).toBe(0)
})

it('only resumes matching builds, test content, browsers, languages and order',()=>{
  const {open,inputs,test}=setup()
  open().record(0)
  expect(open([...files].reverse()).resumed).toBe(0)
  expect(open(files.map(file=>file.replace('sv','en'))).resumed).toBe(0)
  expect(open(files,'Edge 2').resumed).toBe(0)
  expect(open().resumed).toBe(1)
  writeFileSync(join(inputs,'index.html'),'v2')
  expect(open().resumed).toBe(0)
  open().record(0)
  writeFileSync(test,'edit')
  expect(open().resumed).toBe(0)
  open().record(0)
  writeFileSync(join(inputs,'new.js'),'')
  expect(open().resumed).toBe(0)
})

it('ignores malformed, incomplete or out-of-range progress',()=>{
  const {open,output}=setup()
  open().record(2)
  const path=join(output,readdirSync(output)[0])
  const state=JSON.parse(readFileSync(path,'utf8'))
  for (const passed of [[0,0],[1,-1],[0,4],['1'],null]) {
    writeFileSync(path,JSON.stringify({...state,passed}))
    expect(open().resumed).toBe(0)
  }
  writeFileSync(path,'{')
  expect(open().resumed).toBe(0)
})
