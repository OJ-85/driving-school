import { requireField, text } from './scenario-file'

interface Point { x: number, z: number }
interface RoadNode extends Point { id: string }
interface Street { name: string, width: number, limit: number, nodes: string[], pavementWidth?: number, centerLine?: boolean }
interface NetworkFile { nodes: RoadNode[], streets: Street[] }
interface RoadSegment {
  from: RoadNode
  to: RoadNode
  street: Street
  length: number
  dx: number
  dz: number
}
export interface Lane extends RoadSegment {
  width: number
  start: Point
  end: Point
}
export interface RoadStrip { x: number, z: number, heading: number, width: number, length: number }
export interface RoadGround {
  surfaces:readonly RoadStrip[]
  pavements:readonly RoadStrip[]
  markings:readonly RoadStrip[]
}

export function importRoadNetwork(file: NetworkFile) {
  const nodes = new Map<string, RoadNode>()
  const outgoing = new Map<string, Map<string, Lane>>()
  const segments: RoadSegment[] = []
  for (const node of file.nodes) {
    requireField(text(node.id) && !nodes.has(node.id) && Number.isFinite(node.x) && Number.isFinite(node.z), 'map.nodes')
    nodes.set(node.id, node)
    outgoing.set(node.id, new Map())
  }
  for (const street of file.streets) {
    requireField(text(street.name) && Number.isFinite(street.width) && street.width > 0 &&
      Number.isSafeInteger(street.limit) && street.limit > 0 && street.nodes.length >= 2, 'map.streets')
    requireField(street.pavementWidth === undefined || (Number.isFinite(street.pavementWidth) && street.pavementWidth > 0), street.name + '.pavementWidth')
    requireField(street.centerLine === undefined || typeof street.centerLine === 'boolean', street.name + '.centerLine')
    for (let i = 1; i < street.nodes.length; i++) {
      const first = nodes.get(street.nodes[i-1]), second = nodes.get(street.nodes[i])
      requireField(!!first && !!second && !outgoing.get(first.id)!.has(second.id), street.name + '.nodes')
      const length = Math.hypot(second.x-first.x, second.z-first.z)
      requireField(Number.isFinite(length) && length > 0, street.name + '.length')
      for (const [from,to] of [[first,second],[second,first]]) {
        const dx = (to.x-from.x)/length, dz = (to.z-from.z)/length
        const segment = { from, to, street, length, dx, dz }
        // Right-hand traffic. Shift the lane centre a quarter of the full road width.
        const center = (node: Point) => ({x:node.x - dz*street.width/4, z:node.z + dx*street.width/4})
        outgoing.get(from.id)!.set(to.id, { ...segment, width:street.width/2, start:center(from), end:center(to) })
        if (from === first) segments.push(segment)
      }
    }
  }
  const surfaces: RoadStrip[] = [], markings: RoadStrip[] = []
  const pavements: (RoadStrip & { lane: Lane })[] = []
  for (const {from,to,street,length,dx,dz} of segments) {
    function strip(at: number, lateral: number, width: number, size: number) {
      return { x:from.x + dx*at - dz*lateral, z:from.z + dz*at + dx*lateral,
        heading:Math.atan2(dx, -dz), width, length:size }
    }
    surfaces.push(strip(length/2, 0, street.width, length))
    // At a junction, leave the width of the crossing carriageway open.
    const setback = (node: RoadNode) => Math.max(0, ...Array.from(outgoing.get(node.id)!.values(), lane => {
      const sine = Math.abs(dx*lane.dz - dz*lane.dx)
      return sine > 1e-8 ? lane.street.width/(2*sine) : 0
    }))
    const start = setback(from), end = length - setback(to)
    if (end <= start) continue
    const walkWidth = street.pavementWidth ?? 2.3
    for (const side of [-1,1]) {
      const lane = side > 0 ? outgoing.get(from.id)!.get(to.id)! : outgoing.get(to.id)!.get(from.id)!
      pavements.push({ ...strip((start+end)/2, side*(street.width/2+walkWidth/2), walkWidth, end-start), lane })
    }
    if (street.centerLine === false) continue
    for (let at = start + 5.9; at + 1.4 < end; at += 9) markings.push(strip(at, 0, 0.11, 2.8))
  }
  return { nodes, outgoing, segments, surfaces, pavements, markings }
}

export function containsLanePoint(lane: Lane, p: Point) {
  const x = p.x-lane.start.x, z = p.z-lane.start.z
  const along = x*lane.dx + z*lane.dz
  return along >= 0 && along <= lane.length && Math.abs(z*lane.dx - x*lane.dz) < lane.width / 2
}

export function importJunction(map: NetworkFile & { junction: string, approach: string, lineZ: number }) {
  const network = importRoadNetwork(map)
  return {...network,...junctionAt(network,map)}
}

export function junctionAt(network: ReturnType<typeof importRoadNetwork>, map: {junction:string, approach:string, lineZ:number}) {
  const exits = network.outgoing.get(map.junction)
  const player = network.outgoing.get(map.approach)?.get(map.junction)
  // These four exercises drive north through a right-angle intersection with straight cross traffic.
  requireField(!!player && player.dz === -1 && exits?.size === 4, 'map.approach')
  const arrivals = Array.from(exits.keys(), from => network.outgoing.get(from)!.get(map.junction)!)
  const crossTraffic = arrivals.filter(lane => Math.abs(lane.dx) === 1)
  const through = Array.from(exits.values()).find(lane => lane.dz === -1)
  requireField(crossTraffic.length === 2 && crossTraffic[0].dx === -crossTraffic[1].dx &&
    !!through, 'map.junction')
  const entryZ = player.to.z + Math.max(...crossTraffic.map(lane => lane.street.width / 2))
  requireField(Number.isFinite(map.lineZ) && map.lineZ >= entryZ && map.lineZ < player.from.z, 'map.lineZ')
  return { player, through, entryZ, lineZ:map.lineZ, crossTraffic,
    incoming:new Map(arrivals.map(lane => [lane.from.id, lane])) }
}

export function approachMarkings(control: string, width: number, lineZ: number): Point[][] {
  if (control === 'B6' || control === 'signals') {
    return [[{x:0.05,z:lineZ}, {x:width-0.05,z:lineZ}, {x:width-0.05,z:lineZ-0.4}, {x:0.05,z:lineZ-0.4}]]
  }
  const teeth: Point[][] = []
  if (control === 'B5') {
    for (let x = 0.36; x+0.22 <= width; x += 0.59) {
      teeth.push([{x,z:lineZ}, {x:x-0.22,z:lineZ-0.5}, {x:x+0.22,z:lineZ-0.5}])
    }
  }
  return teeth
}

export function yieldsTo(player: Lane, other: Lane, control: string) {
  // Both lanes point into the junction. The signed angle distinguishes traffic arriving on the right.
  const angle = player.dx*other.dz - player.dz*other.dx
  return player.to.id === other.to.id && angle !== 0 && (control !== 'equal' || angle < 0)
}
