import {createHash} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {unzipSync,zipSync} from 'fflate'

// Use the same file list and hashes as offline installation. A local dist
// directory can also contain source maps or unrelated files from a prior build.
export function packageSite(directory:string) {
  const worker=readFileSync(join(directory,'game-cache.js'))
  const header=worker.toString('utf8',0,worker.indexOf(10)).trim()
  if(!header.startsWith('const build = ')) throw Error('Missing build manifest')
  const {offline,version}=JSON.parse(header.slice('const build = '.length)) as {offline:Record<string,string>,version:string}
  const files:Record<string,Uint8Array>=Object.create(null)
  const shell=['index.html','opettaja.html','manifest.webmanifest','offline-version.json','ajovuoro.svg','ajovuoro-192.png','ajovuoro-512.png']
  for(const name of shell) if(!Object.hasOwn(offline,name)) throw Error('Missing from release: '+name)
  for(const [name,expected] of Object.entries(offline)) {
    if(!shell.includes(name) && !/^assets\/[^/\\:]+\.(js|css|mp3|svg|webp|wasm)$/.test(name)) throw Error('Unexpected release file: '+name)
    const bytes=readFileSync(join(directory,name))
    if('sha256-'+createHash('sha256').update(bytes).digest('base64')!==expected) throw Error('Build changed: '+name)
    if(name.endsWith('.html') && /\b(?:src|href)=["']\//i.test(bytes.toString())) throw Error('Build with relative URLs for '+name)
    if(name==='offline-version.json' && JSON.parse(bytes.toString())!==version) throw Error('Offline version mismatch')
    files[name]=bytes
  }
  files['game-cache.js']=worker
  // Fixed local DOS timestamp makes identical builds produce identical ZIP files.
  const zip=zipSync(files,{level:6,mtime:new Date(2000,0,1)})
  const checksum=createHash('sha256').update(zip).digest('hex')
  return {zip,checksum,count:Object.keys(files).length,filename:'ajovuoro-'+checksum.slice(0,16)+'.zip'}
}

// The build checksum identifies the matching ZIP even with older copies present.
// Check the full digest before opening the archive, and never extract it to disk.
export function readLocalPackage(directory:string,output:string) {
  return readPinnedPackage(output,packageSite(directory).checksum)
}

// A facilitator can resume the same round even after rebuilding dist.
export function readPinnedPackage(output:string,checksum:string) {
  if(!/^[a-f0-9]{64}$/.test(checksum)) throw Error('Expected the full SHA-256 checksum of the local ZIP')
  const path=join(output,'ajovuoro-'+checksum.slice(0,16)+'.zip')
  if(!existsSync(path)) throw Error('Missing '+path+'. Run npm run release:local first.')
  const bytes=readFileSync(path)
  if(createHash('sha256').update(bytes).digest('hex')!==checksum) throw Error('ZIP checksum mismatch: '+path)
  return {path,files:unzipSync(bytes),checksum}
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const {zip,checksum,count,filename}=packageSite('dist')
  const path='output/'+filename
  mkdirSync('output',{recursive:true})
  writeFileSync(path,zip)
  console.log(path+' · '+count+' files · '+zip.byteLength+' bytes')
  console.log('SHA-256 '+checksum)
}
