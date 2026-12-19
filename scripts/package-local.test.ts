import {createHash} from 'node:crypto'
import {mkdtempSync,mkdirSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {unzipSync} from 'fflate'
import {afterEach,beforeEach,expect,it} from 'vitest'
import {packageSite,readLocalPackage,readPinnedPackage} from './package-local'

let dir:string
beforeEach(()=>{
  dir=mkdtempSync(join(tmpdir(),'ajovuoro-site-'))
  mkdirSync(join(dir,'assets'))
})
afterEach(()=>rmSync(dir,{recursive:true,force:true}))

function site(entry='./assets/drive.js') {
  const sources:Record<string,string>={
    'index.html':'<script type="module" src="'+entry+'"></script>',
    'opettaja.html':'<link rel="icon" href="./ajovuoro.svg">',
    'assets/drive.js':'export const name="Ajovuoro"',
    'assets/road.webp':'image',
    'ajovuoro.svg':'icon','ajovuoro-192.png':'small','ajovuoro-512.png':'large',
    'manifest.webmanifest':'{}','offline-version.json':'"build1"',
  }
  const offline:Record<string,string>={}
  for(const [name,data] of Object.entries(sources)) {
    writeFileSync(join(dir,name),data)
    offline[name]='sha256-'+createHash('sha256').update(data).digest('base64')
  }
  const worker='const build = '+JSON.stringify({version:'build1',offline})+'\n// install'
  writeFileSync(join(dir,'game-cache.js'),worker)
  return {...sources,'game-cache.js':worker}
}

it('ships the verified game and teacher pages at the archive root and omits unrelated files',()=>{
  const expected=site()
  writeFileSync(join(dir,'notes.txt'),'private')
  writeFileSync(join(dir,'assets','old.js'),'obsolete')
  const {zip,checksum,count}=packageSite(dir)
  expect(count).toBe(Object.keys(expected).length)
  const files=unzipSync(zip)
  expect(Object.fromEntries(Object.entries(files).map(([name,data])=>[name,Buffer.from(data).toString()]))).toEqual(expected)
  expect(checksum).toEqual(createHash('sha256').update(zip).digest('hex'))
  expect(packageSite(dir).checksum).toBe(checksum)
})

it('rejects a mixed build and a build that only works at the domain root',()=>{
  site()
  writeFileSync(join(dir,'assets','drive.js'),'different revision')
  expect(()=>packageSite(dir)).toThrow('Build changed: assets/drive.js')
  site('/assets/drive.js')
  expect(()=>packageSite(dir)).toThrow('relative URLs')
})

it('checks the archive matching the current build, rejecting missing and damaged copies',()=>{
  site()
  const {filename,checksum,zip}=packageSite(dir)
  const path=join(dir,filename)
  writeFileSync(join(dir,'ajovuoro-0000000000000000.zip'),zip)
  expect(()=>readLocalPackage(dir,dir)).toThrow('Missing')
  writeFileSync(path,zip)
  const release=readLocalPackage(dir,dir)
  expect(release.checksum).toEqual(checksum)
  expect(release.files).toEqual(unzipSync(zip))
  site('./assets/new-version.js')
  expect(()=>readLocalPackage(dir,dir)).toThrow('Missing')
  expect(readPinnedPackage(dir,checksum).files).toEqual(release.files)
  expect(()=>readPinnedPackage(dir,checksum.slice(0,16))).toThrow('full SHA-256')
  expect(()=>readPinnedPackage(dir,checksum.slice(0,16)+'0'.repeat(48))).toThrow('mismatch')
  site()
  writeFileSync(path,zip.subarray(0,zip.length-1))
  expect(()=>readLocalPackage(dir,dir)).toThrow('ZIP checksum mismatch')
})
