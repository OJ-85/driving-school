import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {chromium} from 'playwright'
import {preview} from 'vite'
import {readLocalPackage} from './package-local.ts'
import {checkDrive} from './gpu-budget.ts'

const args=process.argv.slice(2)
if(args.some(arg=>!['--browser=chrome','--browser=edge','--headed'].includes(arg)) ||
   args.filter(arg=>arg.startsWith('--browser=')).length>1)
  throw Error('Usage: npm run test:gpu -- [--browser=chrome|edge] [--headed]')
const name=args.find(arg=>arg.startsWith('--browser='))?.split('=')[1] ?? (process.platform==='win32'?'edge':'chrome')
const headless=!args.includes('--headed')
const {checksum}=readLocalPackage('dist','output')
const report={started:new Date().toISOString(),checksum,browser:name,headless,samples:[],issues:[]}
const path='output/gpu-'+name+'-'+checksum.slice(0,16)+'-'+report.started.replace(/[:.]/g,'-')+'.json'
// Use the same self-contained function as the existing Playwright CLI fixture.
const measure=new Function('return ('+readFileSync('tests/browser-moving-performance.js','utf8').trim()+')')()
const server=await preview({base:'./',preview:{host:'127.0.0.1',port:0},logLevel:'error'})
let browser
try {
  const {port}=server.httpServer.address()
  browser=await chromium.launch({channel:name==='edge'?'msedge':'chrome',headless,args:['--enable-gpu']})
  report.version=browser.version()
  const base='http://127.0.0.1:'+port+'/'
  await measure(browser,sample=>{
    report.samples.push(sample)
    console.log(JSON.stringify(sample))
  },base)
} catch(error) {
  report.issues.push(error.message)
} finally {
  await browser?.close()
  await new Promise(resolve=>server.httpServer.close(resolve))
}
report.issues.push(...checkDrive(report.samples,'koivula-rural-tour'))
report.passed=report.issues.length===0
mkdirSync('output',{recursive:true})
writeFileSync(path,JSON.stringify(report,null,2)+'\n')
console.log(path,report.passed?'passed':'failed')
if(!report.passed) {
  console.error(report.issues.join('\n'))
  process.exitCode=1
}
