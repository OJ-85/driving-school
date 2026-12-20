import {expect,it} from 'vitest'
import {smokeOptions} from './smoke-options.mjs'

const files=['tests/browser-pedestrian-guide.mjs','tests/browser-issue-report.js?language=sv']
const configured={executablePath:'custom-chromium.exe',fallbackToEdge:true}

it.each([['edge','msedge','Edge'],['chrome','chrome','Chrome']])('selects installed %s with native graphics even with a custom Chromium path',(engine,channel,label)=>{
  expect(smokeOptions([files[0],'--browser='+engine,files[1]],configured)).toEqual({
    engine,requested:files,label,launch:{channel,args:['--enable-gpu']},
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
  expect(smokeOptions(['--browser='+engine,...files],configured)).toEqual({engine,label:engine,requested:files})
})

it('rejects typos and competing browser flags before opening a preview',()=>{
  for(const flags of [['--browser='],['--browser=safari'],['--browser=edge','--browser=chrome'],['--browser','chrome'],['--unknown']]) {
    expect(()=>smokeOptions(flags)).toThrow('--browser=edge')
  }
})
