// Browser adapter for the pinned Rapier package. A failed top-level WASM import
// permanently rejects the JS module in this tab. Instantiate on each init attempt
// instead, so prepareCollisions can retry without reloading the learner's session.
import wasmURL from '@dimforge/rapier2d-deterministic/rapier_wasm2d_bg.wasm?url'
import * as bindings from '@dimforge/rapier2d-deterministic/rapier_wasm2d_bg.js'
export { Ball, ColliderDesc, Cuboid, World } from '@dimforge/rapier2d-deterministic'

export async function init() {
  // Use the exact manifest URL so the installed offline pack can serve the bytes.
  const response = await fetch(wasmURL)
  if (!response.ok) throw new Error('Rapier download failed (' + response.status + ')')
  const imports = { './rapier_wasm2d_bg.js': bindings }
  const { instance } = WebAssembly.instantiateStreaming && response.headers.get('Content-Type')?.startsWith('application/wasm')
    ? await WebAssembly.instantiateStreaming(response, imports)
    : await WebAssembly.instantiate(await response.arrayBuffer(), imports)
  bindings.__wbg_set_wasm(instance.exports)
}
