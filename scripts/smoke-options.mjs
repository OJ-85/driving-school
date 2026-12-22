// @ts-check

/** @param {string[]} suite @param {string | undefined} batch */
export function smokeBatch(suite, batch) {
  if (batch === undefined) return suite
  const [index, count] = batch.split('/').map(Number)
  if (!/^[1-9]\d*\/[1-9]\d*$/.test(batch) || index > count || count > suite.length)
    throw Error('Expected --shard or SMOKE_SHARD in the form 1/3, with at least one script per batch')
  return suite.filter((_, i) => i % count === index - 1)
}

/** @param {string[]} args */
export function smokeOptions(args, {
  executablePath = process.env.PLAYWRIGHT_CHROMIUM || undefined,
  fallbackToEdge = false,
  defaultBatch = process.env.SMOKE_SHARD || undefined,
} = {}) {
  const resume=args.includes('--resume')
  if (resume) args=args.filter(arg=>arg!=='--resume')
  const flags=args.filter(arg=>arg.startsWith('--browser='))
  const batches=args.filter(arg=>arg.startsWith('--shard='))
  const engine=flags[0]?.slice('--browser='.length) ?? 'chromium'
  const requested=args.filter(arg=>!arg.startsWith('--browser=') && !arg.startsWith('--shard='))
  if (batches.length > 1 || (batches.length && requested.length))
    throw Error('Choose only one --shard or individual scripts')
  const batch=requested.length ? undefined : batches[0]?.slice('--shard='.length) ?? defaultBatch
  if(flags.length>1 || requested.some(arg=>arg.startsWith('-')) ||
    !['chromium','chrome','edge','firefox','webkit'].includes(engine)) {
    throw Error('Choose one of --browser=chromium, --browser=chrome, --browser=edge, --browser=firefox or --browser=webkit')
  }
  if(engine==='firefox' || engine==='webkit') return {engine,requested,batch,resume,label:engine}
  // An explicit channel must never silently select the configured Chromium binary.
  if(engine==='edge' || engine==='chrome') {
    const channel=engine==='edge'?'msedge':'chrome'
    return {engine,requested,batch,resume,label:engine==='edge'?'Edge':'Chrome',launch:{channel,args:['--enable-gpu']}}
  }
  const useEdge=!flags.length && !executablePath && fallbackToEdge
  return {engine,requested,batch,resume,label:useEdge?'Edge':'chromium',launch:{
    executablePath,channel:useEdge?'msedge':undefined,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],
  }}
}
