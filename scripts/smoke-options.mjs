// @ts-check

/** @param {string[]} args */
export function smokeOptions(args, {
  executablePath = process.env.PLAYWRIGHT_CHROMIUM || undefined,
  fallbackToEdge = false,
} = {}) {
  const flags=args.filter(arg=>arg.startsWith('--browser='))
  const engine=flags[0]?.slice('--browser='.length) ?? 'chromium'
  const requested=args.filter(arg=>!arg.startsWith('--browser='))
  if(flags.length>1 || requested.some(arg=>arg.startsWith('-')) ||
    !['chromium','chrome','edge','firefox','webkit'].includes(engine)) {
    throw Error('Choose one of --browser=chromium, --browser=chrome, --browser=edge, --browser=firefox or --browser=webkit')
  }
  if(engine==='firefox' || engine==='webkit') return {engine,requested,label:engine}
  // An explicit channel must never silently select the configured Chromium binary.
  if(engine==='edge' || engine==='chrome') {
    const channel=engine==='edge'?'msedge':'chrome'
    return {engine,requested,label:engine==='edge'?'Edge':'Chrome',launch:{channel,args:['--enable-gpu']}}
  }
  const useEdge=!executablePath && fallbackToEdge
  return {engine,requested,label:useEdge?'Edge':'chromium',launch:{
    executablePath,channel:useEdge?'msedge':undefined,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'],
  }}
}
