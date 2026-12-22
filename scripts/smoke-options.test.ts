import {expect,it} from 'vitest'
import {smokeBatch,smokeOptions} from './smoke-options.mjs'
import {browserChecks} from './verify-browsers.mjs'

const files=['tests/browser-pedestrian-guide.mjs','tests/browser-issue-report.js?language=sv']
const configured={executablePath:'custom-chromium.exe',fallbackToEdge:true}

it('runs every default case once across batches, retaining query strings and existing assignments',()=>{
  const suite=[...files,'a.js','b.mjs','c.js?language=en','c.js?language=sv','d.js']
  expect(smokeBatch(suite,undefined)).toEqual(suite)
  const batches=['1/3','2/3','3/3'].map(batch=>smokeBatch(suite,batch))
  expect(batches).toEqual([[files[0],'b.mjs','d.js'],[files[1],'c.js?language=en'],['a.js','c.js?language=sv']])
  expect(batches.flat().sort()).toEqual([...suite].sort())
})

it('can choose a local batch without changing the environment or filtering explicit files',()=>{
  const options={...configured,defaultBatch:'1/3'}
  expect(smokeOptions([],options).batch).toBe('1/3')
  expect(smokeOptions(['--shard=2/3','--browser=edge'],options)).toMatchObject({batch:'2/3',engine:'edge',requested:[]})
  expect(smokeOptions(files,options)).toMatchObject({batch:undefined,requested:files})
  expect(()=>smokeOptions(['--shard=1/3',...files],options)).toThrow('--shard')
  expect(()=>smokeOptions(['--shard=1/3','--shard=2/3'],options)).toThrow('--shard')
})

it('rejects invalid batches instead of silently running zero scripts',()=>{
  for (const value of ['','1','a/2','0/2','2/0','3/2','1/3','1/2/3']) {
    const {batch}=smokeOptions(['--shard='+value],{defaultBatch:'1/2'})
    expect(()=>smokeBatch(files,batch)).toThrow('--shard')
  }
})

it.each([['edge','msedge','Edge'],['chrome','chrome','Chrome']])('selects installed %s with native graphics even with a custom Chromium path',(engine,channel,label)=>{
  expect(smokeOptions([files[0],'--browser='+engine,files[1]],configured)).toEqual({
    engine,requested:files,label,resume:false,launch:{channel,args:['--enable-gpu']},
  })
})

it('preserves the default renderer and custom Chromium override, including on Windows',()=>{
  const defaults=smokeOptions([],configured)
  expect(defaults).toEqual(smokeOptions(['--browser=chromium'],configured))
  expect(defaults.requested).toEqual([])
  expect(defaults.launch?.executablePath).toBe(configured.executablePath)
  expect(defaults.launch?.channel).toBeUndefined()
  expect(defaults.launch?.args).toContain('--use-angle=swiftshader')
  const fallback=smokeOptions(files,{executablePath:'',fallbackToEdge:true})
  expect(fallback.launch?.channel).toBe('msedge')
  expect(fallback.launch?.args).toEqual(defaults.launch?.args)
  expect(smokeOptions(files,{executablePath:''}).launch?.channel).toBeUndefined()
})

it.each(['firefox','webkit'])('leaves %s free of Chromium options',engine=>{
  expect(smokeOptions(['--browser='+engine,...files],configured)).toEqual({engine,label:engine,requested:files,resume:false})
})

it('rejects typos and competing browser flags before opening a preview',()=>{
  for(const flags of [['--browser='],['--browser=safari'],['--browser=edge','--browser=chrome'],['--browser','chrome'],['--unknown']]) {
    expect(()=>smokeOptions(flags)).toThrow('--browser=edge')
  }
})

it.each(['edge','chrome','chromium','firefox','webkit'])('uses %s for startup, offline and smoke with the selected files',engine=>{
  const flag='--browser='+engine
  const [startup,offline,preview]=browserChecks([files[0],flag,files[1]],true)
  expect(startup).toEqual(['--import','tsx','scripts/verify-local.ts','--startup',flag])
  expect(offline).toEqual(['--import','tsx','scripts/verify-local.ts','--release',flag])
  expect(preview).toEqual(['scripts/browser-smoke.mjs',flag,...files])
})

it('resolves one default browser and passes the shard only to the preview',()=>{
  for(const useEdge of [true,false]){
    const commands=browserChecks(['--shard=2/3'],useEdge)
    for(const command of commands)expect(command).toContain(useEdge?'--browser=edge':'--browser=chromium')
    expect(commands.filter(command=>command.includes('--shard=2/3'))).toEqual([commands[2]])
  }
  const requested=smokeOptions(['--browser=chromium'],{executablePath:'',fallbackToEdge:true})
  expect(requested.launch?.channel).toBeUndefined()
  expect(requested.label).toBe('chromium')
})

it('rejects contradictory arguments before running the first ZIP check',()=>{
  expect(()=>browserChecks(['--browser=webkit','--browser=chrome'])).toThrow('--browser')
  expect(()=>browserChecks(['--shard=1/2',...files])).toThrow('--shard')
})

it('resumes only the preview and preserves the shard or ordered list of scripts',()=>{
  const [startup,offline,preview]=browserChecks(['--resume','--shard=2/3'],true)
  expect(startup).not.toContain('--resume')
  expect(offline).not.toContain('--resume')
  expect(smokeOptions(preview.slice(1))).toMatchObject({resume:true,batch:'2/3',engine:'edge',requested:[]})
  expect(smokeOptions(['--resume',...files])).toMatchObject({resume:true,requested:files})
  expect(()=>browserChecks(['--resume','--shard=1/2',...files])).toThrow('--shard')
})
