// @ts-check
import { spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { smokeOptions } from './smoke-options.mjs'

// Keep the same browser for the two ZIP checks and the production preview.
// Only the preview understands suite shards, individual scripts and query strings.
/** @param {string[]} args */
export function browserChecks(args, defaultEdge=process.platform==='win32' && !process.env.PLAYWRIGHT_CHROMIUM) {
  const {engine}=smokeOptions(args)
  const selection=args.find(arg=>arg.startsWith('--browser=')) ?? '--browser='+(defaultEdge?'edge':engine)
  const zip=['--import','tsx','scripts/verify-local.ts']
  return [
    [...zip,'--startup',selection],
    [...zip,'--release',selection],
    ['scripts/browser-smoke.mjs',selection,...args.filter(arg=>arg!==selection)],
  ]
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  for (const args of browserChecks(process.argv.slice(2))) {
    const result=spawnSync(process.execPath,args,{
      stdio:'inherit',env:{...process.env,AJOVUORO_SMOKE_DIST:'dist'},
    })
    if (result.error) throw result.error
    if (result.status!==0) {
      process.exitCode=result.status ?? 1
      break
    }
  }
}
