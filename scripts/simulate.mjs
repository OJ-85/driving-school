// @ts-check
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { driveScenario, playRecording, scenarioIds } from '../src/sim/headless.ts'

const help = `npm run --silent sim -- list
npm run --silent sim -- run SKENAARIO [--seed N] [--density quiet|busy | --entry-kmh 20|30|50] [--abs on|off] [--esc on|off] [--ticks N] [--control coast|gas|brake | --agent TIEDOSTO] [--save TIEDOSTO]
npm run --silent sim -- replay TIEDOSTO [--tick N]
Ajon ja uusinnan tarkistus: --expect clean|driving|finished|collision|danger|off-route|timeout`

/**
 * @param {string | undefined} value
 * @param {string} option
 */
function integer(value, option, signed = false) {
  if (value === undefined) return undefined
  if (!/^-?\d+$/.test(value) || !Number.isSafeInteger(Number(value)) || (!signed && Number(value) < 0))
    throw new Error('Virheellinen kokonaisluku: --' + option)
  return Number(value)
}

/** @param {string[]} args */
async function main(args) {
  if (args.length === 0 || (args.length === 1 && args[0] === '--help')) {
    console.log(help)
    return
  }
  const [command, ...rest] = args
  if (command === 'list' && rest.length === 0) {
    console.log(JSON.stringify(scenarioIds()))
    return
  }
  if (command !== 'run' && command !== 'replay') throw new Error(help)
  const names = command === 'run' ? ['seed','ticks','density','entry-kmh','abs','esc','control','agent','save','expect'] : ['tick','expect']
  const { values, positionals } = parseArgs({ args: rest, allowPositionals: true,
    options: Object.fromEntries(names.map(name => [name, {type:'string'}])) })
  if (positionals.length !== 1) throw new Error(help)
  const expected = values.expect
  if (expected !== undefined && !['clean','driving','finished','collision','danger','off-route','timeout'].includes(expected)) throw new Error(help)
  const [source] = positionals
  let report
  if (command === 'replay') {
    const data = JSON.parse(await readFile(source, 'utf8'))
    report = await playRecording(data, integer(values.tick, 'tick'))
  } else {
    const seed = integer(values.seed, 'seed', true)
    const ticks = integer(values.ticks, 'ticks') ?? Infinity
    const control = values.control ?? 'coast'
    if (!['gas','brake','coast'].includes(control) || (values.agent !== undefined && values.control !== undefined)) throw new Error(help)
    /** @type {(state: import('../src/sim/replay.ts').Session) => unknown} */
    let decide = () => ({ gas: control === 'gas', brake: control === 'brake' })
    if (values.agent !== undefined) {
      const agent = (await import(pathToFileURL(resolve(values.agent)).href)).default
      if (typeof agent !== 'function') throw new Error('Agenttimoduulin oletusviennin tulee olla funktio.')
      decide = (/** @type {import('../src/sim/replay.ts').Session} */ state) => agent(structuredClone(state))
    }
    const entryKmh = integer(values['entry-kmh'], 'entry-kmh')
    const hasAssists = values.abs !== undefined || values.esc !== undefined
    if ([values.abs,values.esc].some(value => value !== undefined && value !== 'on' && value !== 'off')) throw new Error(help)
    const assists = hasAssists ? {abs:values.abs !== 'off',esc:values.esc !== 'off'} : undefined
    const result = await driveScenario(source, seed, ticks, decide, values.save !== undefined, /** @type {import('../src/sim/replay.ts').Recording['trafficDensity']} */ (values.density), /** @type {import('../src/sim/replay.ts').Recording['entryKmh']} */ (entryKmh), assists)
    report = result.report
    if (values.save !== undefined) await writeFile(values.save, JSON.stringify(result.replay) + '\n')
  }
  console.log(JSON.stringify(report))
  if (expected !== undefined) {
    const matches = expected === 'clean' ? report.outcome === 'finished' && report.assessment.events.length === 0 : report.outcome === expected
    if (!matches) {
      console.error('Odotettu tulos ' + expected + ', saatu ' + report.outcome + ' (' + report.assessment.events.length + ' sääntötapahtumaa).')
      process.exitCode = 1
    }
  }
}

try {
  await main(process.argv.slice(2))
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 2
}
