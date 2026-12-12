import { eventsFor } from '../learning/assessment'
import type { Recording, Session } from '../sim/replay'
import { motorwayBoardLimit } from '../content/motorway-road'
import { debugNetwork, type MapShape, type Point } from './debug-network'
import { debugTraffic } from './debug-traffic'
import './developer-view.css'

const el = (id: string) => document.getElementById(id)!
const colors = { road: '#445560', pavement: '#637471', cycleway: '#936955', rail:'#aab5b4', island: '#192f2d', mark: '#b2bd9b', obstacle: '#d3b687', route: '#95bcf5' }
interface Bounds { x: number, z: number, width: number, height: number }
function networkBounds(shapes: MapShape[]): Bounds {
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity
  for (const shape of shapes) for (const {x,z} of shape.points) {
    const r = shape.width / 2
    left = Math.min(left, x-r); right = Math.max(right, x+r)
    top = Math.min(top, z-r); bottom = Math.max(bottom, z+r)
  }
  return {x:(left+right)/2, z:(top+bottom)/2, width:right-left+6, height:bottom-top+6}
}
function setText(node: HTMLElement, value: string) {
  if (node.textContent !== value) node.textContent = value
}

export function createDeveloperView(redraw: () => void) {
  const panel = el('developer-view'), toggle = el('developer-toggle')
  const canvas = el('developer-map') as HTMLCanvasElement
  const ctx = canvas.getContext('2d')!
  const zoom = el('developer-extent') as HTMLSelectElement
  const clock = el('developer-frame'), trafficList = el('developer-traffic'), log = el('developer-events')
  const livePositions = new Map<number, Point>()
  let mapId: string | undefined
  let shapes: MapShape[] = []
  let bounds: Bounds
  function open(yes: boolean) {
    panel.hidden = !yes
    toggle.setAttribute('aria-pressed', String(yes))
    redraw()
  }
  toggle.hidden = false
  toggle.onclick = () => open(panel.hidden)
  zoom.onchange = redraw
  new ResizeObserver(redraw).observe(canvas)
  open(true)

  function draw(s: Session, record: Recording, eventPosition: (tick: number) => Point | undefined) {
    if (panel.hidden || !canvas.clientWidth || !canvas.clientHeight) return
    const boardLimit = s.world === 'motorway' ? motorwayBoardLimit(s) : null
    const layout = record.scenarioId + '/' + record.version + '/' + (boardLimit ?? '')
    if (mapId !== layout) {
      mapId = layout
      shapes = debugNetwork(s,record.version)
      bounds = networkBounds(shapes)
    }
    const w = canvas.clientWidth, h = canvas.clientHeight
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    if (canvas.width !== Math.round(w*ratio) || canvas.height !== Math.round(h*ratio)) {
      canvas.width = Math.round(w*ratio); canvas.height = Math.round(h*ratio)
    }
    ctx.setTransform(canvas.width/w, 0, 0, canvas.height/h, 0, 0)
    ctx.clearRect(0,0,w,h)
    const overview = zoom.value === 'network'
    const center = overview ? bounds : s
    const scale = overview ? Math.min((w-32)/bounds.width, (h-32)/bounds.height) : Math.min(w,h)/82
    const screen = (p: Point) => ({x: w/2 + (p.x-center.x)*scale, y: h/2 + (p.z-center.z)*scale})
    function path(points: Point[]) {
      ctx.beginPath()
      points.forEach((p,i) => { const {x,y} = screen(p); if (i) ctx.lineTo(x,y); else ctx.moveTo(x,y) })
    }
    for (const shape of shapes) {
      if (shape.kind === 'speed-limit' || shape.kind === 'meeting-sign' || shape.kind === 'junction-sign') {
        const {x,y} = screen(shape.points[0])
        ctx.save()
        const blueSign = shape.kind === 'meeting-sign' && shape.code === 'B3' || shape.kind==='junction-sign' && (shape.code==='B7' || shape.code==='E1')
        ctx.beginPath()
        if (shape.kind === 'junction-sign') {
          if (blueSign) ctx.rect(x-9,y-9,18,18)
          else if (shape.code === 'C18') ctx.arc(x,y,11,0,Math.PI*2)
          else if (shape.code === 'E6' || shape.code === 'E7') ctx.rect(x-12,y-7,24,14)
          else if (shape.code === 'B6') {
            for (let i=0;i<8;i++) {
              const angle=(i+0.5)*Math.PI/4
              ctx.lineTo(x+11*Math.cos(angle),y+11*Math.sin(angle))
            }
          }
          else if (shape.code === 'B5') { ctx.moveTo(x-11,y-7); ctx.lineTo(x+11,y-7); ctx.lineTo(x,y+11) }
          else { ctx.moveTo(x,y-12); ctx.lineTo(x+12,y); ctx.lineTo(x,y+12); ctx.lineTo(x-12,y) }
          ctx.closePath()
        } else if (blueSign) ctx.rect(x-9,y-9,18,18)
        else ctx.arc(x,y,9,0,Math.PI*2)
        ctx.fillStyle = shape.kind==='junction-sign' && shape.code==='B6' ? '#ba332b' : blueSign ? '#17569a' : '#ffe27b'; ctx.fill()
        ctx.lineWidth = 2; ctx.strokeStyle = blueSign ? '#ffffff' : '#aa342a'; ctx.stroke()
        ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
        ctx.fillStyle = blueSign || shape.kind==='junction-sign' && shape.code==='B6' ? '#ffffff' : '#172328'
        ctx.fillText(shape.kind === 'speed-limit' ? String(shape.limit) : shape.code,x,y)
        ctx.restore()
        continue
      }
      path(shape.points)
      if (shape.width) {
        ctx.lineWidth = Math.max(1.5, shape.width*scale)
        ctx.strokeStyle = colors[shape.kind]; ctx.stroke()
      } else {
        ctx.closePath(); ctx.fillStyle = colors[shape.kind]; ctx.fill()
        ctx.strokeStyle = colors[shape.kind]; ctx.lineWidth = 1; ctx.stroke()
      }
    }
    const actors = debugTraffic(s)
    const visible: string[] = []
    ctx.font = 'bold 12px system-ui'
    for (const [i,actor] of actors.entries()) {
      const {x,y} = screen(actor.position)
      if (x < -5 || y < -5 || x > w+5 || y > h+5) continue
      const number = actor.number ?? i+1
      visible.push(number + '. ' + actor.name + ' · ' + actor.action)
      const color = actor.waiting ? '#ffbb72' : '#80e5ce'
      path([actor.position, ...actor.path])
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke()
      const end = actor.path.at(-1), before = actor.path.at(-2) ?? actor.position
      if (end && Math.hypot(end.x-before.x, end.z-before.z)*scale > 2) {
        const tip = screen(end), angle = Math.atan2(end.z-before.z, end.x-before.x)
        ctx.beginPath()
        ctx.moveTo(tip.x-6*Math.cos(angle-0.55), tip.y-6*Math.sin(angle-0.55))
        ctx.lineTo(tip.x, tip.y)
        ctx.lineTo(tip.x-6*Math.cos(angle+0.55), tip.y-6*Math.sin(angle+0.55)); ctx.stroke()
      }
      ctx.fillStyle = color
      ctx.beginPath(); ctx.arc(x,y,4,0,Math.PI*2); ctx.fill()
      ctx.fillText(String(number),x+6,y-5)
    }
    const p = screen(s)
    ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(s.heading)
    ctx.fillStyle = '#ffdf6a'; ctx.beginPath()
    ctx.moveTo(0,-8); ctx.lineTo(5,6); ctx.lineTo(0,4); ctx.lineTo(-5,6); ctx.closePath(); ctx.fill(); ctx.restore()
    const events = eventsFor(s)
    const groups = new Map<number, number[]>()
    events.forEach((e,i) => {
      const numbers = groups.get(e.tick) ?? []
      numbers.push(i+1); groups.set(e.tick,numbers)
    })
    for (const [tick,numbers] of groups) {
      const recorded=s.world==='free-drive' && s.events[numbers[0]-1]
      const position = eventPosition(tick) ?? (recorded && 'position' in recorded ? recorded.position : undefined)
      if (!position) continue
      const {x,y} = screen(position)
      ctx.strokeStyle = '#ff8dab'; ctx.lineWidth = 2
      ctx.strokeRect(x-7,y-7,14,14)
      ctx.fillStyle = '#ffb2c7'; ctx.fillText('E' + numbers.join('/'),x+10,y+13)
    }
    const metres = 10 ** Math.floor(Math.log10(80/scale))
    ctx.fillStyle = '#e6efee'; ctx.fillRect(12,h-12,metres*scale,2)
    ctx.fillText(metres + ' m',12,h-19)
    setText(clock, record.scenarioId + ' · siemen ' + record.seed + ' · askel ' + s.tick)
    setText(trafficList, visible.join('\n') || 'Ei liikkujia kartta-alueella.')
    setText(log, events.map((e,i) => 'E' + (i+1) + ' · ' + e.tick + ' · ' + e.title).join('\n') || 'Ei kirjattuja sääntötapahtumia.')
  }
  return {
    get visible() { return !panel.hidden },
    reset() { livePositions.clear() },
    capture(s: Session) {
      if (eventsFor(s).some(e => e.tick === s.tick)) livePositions.set(s.tick, {x:s.x, z:s.z})
    },
    draw(s: Session, record: Recording, lookup = (tick: number): Point | undefined => livePositions.get(tick)) {
      draw(s, record, lookup)
    },
  }
}
