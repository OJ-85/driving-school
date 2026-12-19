import {once} from 'node:events'
import {createServer} from 'node:http'
import {extname} from 'node:path'

const types:Record<string,string>={
  '.webmanifest':'application/manifest+json','.js':'text/javascript','.css':'text/css',
  '.html':'text/html','.wasm':'application/wasm','.png':'image/png','.svg':'image/svg+xml',
  '.json':'application/json','.mp3':'audio/mpeg','.webp':'image/webp',
}
export const prefix='/driving-school/'

export function packageServer(files:Record<string,Uint8Array>,missing?:Set<string>) {
  // Only serve in-memory ZIP entries. A request outside the deployment prefix
  // reveals a root-relative reference that a normal development server can hide.
  const server=createServer((req,res)=>{
    if(req.method!=='GET' && req.method!=='HEAD') {
      res.writeHead(405,{'Allow':'GET, HEAD'}).end()
      return
    }
    const url=req.url?.split('?')[0] ?? ''
    let name=''
    if(url.startsWith(prefix)) {
      try { name=decodeURIComponent(url.slice(prefix.length)) || 'index.html' }
      catch { res.writeHead(400).end(); return }
    }
    if(!Object.hasOwn(files,name)) {
      if(url!=='/favicon.ico') missing?.add(url)
      res.writeHead(404).end()
      return
    }
    res.writeHead(200,{'Content-Type':types[extname(name)] ?? 'application/octet-stream'})
    res.end(files[name])
  })
  async function stop() {
    if(!server.listening) return
    const closed=once(server,'close')
    server.close()
    server.closeAllConnections()
    await closed
  }
  async function listen(port=0) {
    server.listen(port,'127.0.0.1')
    await once(server,'listening')
    const address=server.address()
    if(!address || typeof address==='string') throw Error('No local port')
    return 'http://127.0.0.1:'+address.port+prefix
  }
  return {server,listen,stop}
}
