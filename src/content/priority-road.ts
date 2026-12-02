import data from './priority-road.json'
import { importRoadNetwork, junctionAt, containsLanePoint } from './road-network'
import { requireField } from './scenario-file'

export function readPriorityRoad(file = data) {
  const network = importRoadNetwork(file)
  const signs: {code:'B1'|'B2'|'B5', x:number, z:number, yaw:number}[] = []
  const approaches = file.approaches.map((entry,i) => {
    const crossing = junctionAt(network,entry)
    const {player,crossTraffic} = crossing
    const code = entry.code
    requireField((code === 'B1' && i === 0 || code === 'B2' && i === 1) &&
      Number.isFinite(entry.signZ) && entry.signZ >= crossing.entryZ && entry.signZ < player.from.z, 'priority-road.approaches')
    signs.push({code,x:player.to.x + player.street.width/2 + 0.6,z:entry.signZ,yaw:0})
    const sideLine = player.street.width/2 + 1.4
    if (code === 'B1') for (const lane of crossTraffic) {
      signs.push({code:'B5',x:player.to.x-lane.dx*sideLine,
        z:player.to.z+lane.dx*(lane.street.width/2+0.6),yaw:-lane.dx*Math.PI/2})
    }
    return {...crossing,code,signZ:entry.signZ,sideLine}
  })
  const [first,last] = approaches
  requireField(approaches.length === 2 && first.through === last.player &&
    containsLanePoint(last.through,{x:last.through.start.x,z:file.finishZ}) && file.finishZ < last.player.to.z, 'priority-road.route')
  const byLane = new Map(approaches.flatMap(a => a.crossTraffic.map(lane => [lane.from.id,a] as const)))
  return {...network,approaches,signs,byLane,crossTraffic:approaches.flatMap(a => a.crossTraffic),finishZ:file.finishZ}
}

export const priorityRoad = readPriorityRoad()
