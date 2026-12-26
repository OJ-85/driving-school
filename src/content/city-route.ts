// A route through an imported Helsinki area, built by scripts/build-city-drives.ts. Distances (`at`) run
// in metres along the lane to drive; `right` is metres to the right of that lane's middle.

export const laneWidth=3.2
/** Room between the outermost lane and the kerb. The 3D district draws its streets as wide. */
export const roadMargin=0.5

export interface CityRoute {
  id:string
  area:string
  map:string
  start:number
  finish:number
  length:number
  /** x, z and how far the lane lies to the right of the middle of the carriageway. */
  path:[number,number,number][]
  lanes:{at:number,name:string,sv:string,limit:number,lanes:number,back:number,lane:number,shared?:boolean,arrows?:string[],
    /** The leftmost or rightmost lane is for buses and trams. */
    reserved?:'left'|'right'}[]
  turns:{start:number,end:number,side:'left'|'right',name:string,sv:string}[]
  lights:{id:number,at:number}[]
  crossings:{id:number,at:number,x:number,z:number,heading:number,half:number,signalled:boolean,marked:boolean}[]
  /** Crossings where a pedestrian steps out. */
  walkers:number[]
  junctions:number[]
  surfaces:{half:number,points:[number,number][]}[]
}

const segments=new WeakMap<CityRoute,ReturnType<typeof measure>>()
function measure(route:CityRoute) {
  let at=0
  return route.path.slice(1).map(([ex,ez,eo],i)=>{
    const [x,z,o]=route.path[i],length=Math.hypot(ex-x,ez-z)
    const s={x,z,dx:(ex-x)/length,dz:(ez-z)/length,at,length,offset:o,slope:(eo-o)/length,heading:Math.atan2(ex-x,z-ez)}
    at+=length
    return s
  })
}
export function routeSegments(route:CityRoute) {
  let found=segments.get(route)
  if (!found) segments.set(route,found=measure(route))
  return found
}

export function routePlace(route:CityRoute,at:number,right=0) {
  const all=routeSegments(route)
  const s=all.find(l=>at<l.at+l.length) ?? all[all.length-1],u=at-s.at
  return {x:s.x+s.dx*u-s.dz*right,z:s.z+s.dz*u+s.dx*right,heading:s.heading,offset:s.offset+s.slope*u}
}

/** Nearest place on the route within `reach` metres of a known distance, so a loop cannot jump ahead. */
export function placeOnRoute(route:CityRoute,p:{x:number,z:number},around:number,reach=25) {
  let nearest=Infinity,at=around,right=0,heading=0
  for (const s of routeSegments(route)) {
    if (s.at+s.length<around-reach || s.at>around+reach) continue
    const x=p.x-s.x,z=p.z-s.z,u=Math.min(s.length,Math.max(0,x*s.dx+z*s.dz))
    const gap=(x-u*s.dx)**2+(z-u*s.dz)**2
    if (gap>=nearest) continue
    nearest=gap
    at=s.at+u
    right=z*s.dx-x*s.dz
    heading=s.heading
  }
  return {at,right,heading,distance:Math.sqrt(nearest)}
}

export function laneAt(route:CityRoute,at:number) {
  let found=route.lanes[0]
  for (const lane of route.lanes) if (lane.at<=at) found=lane
  return found
}
/** Metres from the driven lane to the left edge of lane `index`, counted from the left in the direction of travel. */
export function laneEdge(lane:CityRoute['lanes'][number],offset:number,index:number) {
  return -roadWidth(lane)/2+(lane.back+index)*laneWidth-offset
}
export const roadWidth=(lane:CityRoute['lanes'][number])=>(lane.shared ? 1 : lane.lanes+lane.back)*laneWidth

export function inTurn(route:CityRoute,at:number,margin:number) {
  return route.turns.some(t=>at>t.start-margin && at<t.end+margin)
}
export const nearJunction=(route:CityRoute,at:number,margin:number)=>route.junctions.some(j=>Math.abs(j-at)<margin)

export function onStreet(route:CityRoute,p:{x:number,z:number},at:number) {
  // Turning cars sweep a curved lane that straight street sections do not cover.
  if (inTurn(route,at,8) && placeOnRoute(route,p,at).distance<2.7) return true
  return route.surfaces.some(({half,points})=>nearLine(points,p.x,p.z,half))
}

export function nearLine(points:readonly [number,number][],x:number,z:number,reach:number) {
  return points.some(([bx,bz],i)=>{
    if (!i) return false
    const [ax,az]=points[i-1],dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz
    const u=l ? Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l)) : 0
    return (x-ax-u*dx)**2+(z-az-u*dz)**2<=reach*reach
  })
}
