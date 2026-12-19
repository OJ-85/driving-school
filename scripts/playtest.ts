import {writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readLocalPackage,readPinnedPackage} from './package-local.ts'
import {packageServer} from './package-server.ts'
import {playtestSheet,type LearnerLinks} from './playtest-sheet.ts'

export function playtestOptions(args:string[]) {
  const port=args.find(arg=>arg.startsWith('--port='))
  const sha=args.find(arg=>arg.startsWith('--sha256='))
  const firstPort=port ? Number(port.slice(7)) : 41900
  const checksum=sha?.slice(9)
  if(args.length!==Number(!!port)+Number(!!sha) || !Number.isInteger(firstPort) ||
    firstPort<1024 || firstPort>65526 || (sha && !/^[a-f0-9]{64}$/.test(checksum!)))
    throw Error('Usage: npm run playtest -- [--port=41900] [--sha256=<64 hex digits>]')
  return {firstPort,checksum}
}

// IndexedDB, localStorage and service workers are scoped to the origin.
// Keep the two activities independent even within one browser profile.
export async function playtestRound(files:Record<string,Uint8Array>,firstPort:number,missing?:Set<string>) {
  const servers:ReturnType<typeof packageServer>[]=[]
  const links:LearnerLinks[]=[]
  const stop=()=>Promise.all(servers.map(site=>site.stop()))
  async function next() {
    const site=packageServer(files,missing)
    // A zero port allows isolated, concurrent automated rehearsals.
    const url=await site.listen(firstPort ? firstPort+servers.length : 0)
    servers.push(site)
    return url
  }
  try {
    for(const id of 'ABCDE') {
      links.push({id,junction:await next()+'?seed=fixed',path:await next()})
    }
    return {links,stop}
  } catch(error) {
    await stop()
    throw error
  }
}

async function serve() {
  const {firstPort,checksum}=playtestOptions(process.argv.slice(2))
  const release=checksum ? readPinnedPackage('output',checksum) : readLocalPackage('dist','output')
  const round=await playtestRound(release.files,firstPort)
  try {
    const sheet=resolve('output','pelitesti-'+release.checksum.slice(0,16)+'-'+firstPort+'.html')
    const command='npm run playtest -- --port='+firstPort+' --sha256='+release.checksum
    writeFileSync(sheet,playtestSheet(round.links,release.checksum,command))
    console.log('Ohjaajan tulostettava lomake ja pelilinkit',pathToFileURL(sheet).href)
    for(const {id,junction,path} of round.links) console.log(id,'· Risteys',junction,'· Tunnit 1–8',path)
    console.log('Lopeta painamalla Ctrl+C. Jatka samaa kierrosta tällä komennolla.\n'+command)
    process.once('SIGINT',()=>void round.stop())
    process.once('SIGTERM',()=>void round.stop())
  } catch(error) {
    await round.stop()
    throw error
  }
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  serve().catch(error=>{
    console.error(error.code==='EADDRINUSE' ? 'Portti '+error.port+' on jo käytössä. Valitse uudelle kierrokselle vapaat portit esimerkiksi komennolla npm run playtest -- --port=42000.' : error.message)
    process.exitCode=1
  })
}
