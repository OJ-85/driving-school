import {expect,it,vi} from 'vitest'
import {Mesh,Raycaster,Texture,TextureLoader,Vector3} from 'three'
import {freeLanes,freeLimitSigns,freeRoad,freeStops,freeTurn} from '../src/content/free-driving'
import {driverEye} from '../src/sim/vehicle'
import {freeStreetSigns} from '../src/view/free-street-signs'
import {junctionSign} from '../src/view/junction-sign'
import {postedSign,speedFace} from '../src/view/traffic-sign'

it('shows the connecting street on the right, clear of the post, speed signs and STOP signs on all 24 approaches',()=>{
  const labels:string[]=[]
  const ctx={strokeRect(){},fillRect(){},fillText(name:string){labels.push(name)}}
  vi.stubGlobal('document',{createElement:()=>({getContext:()=>ctx})})
  const loader=vi.spyOn(TextureLoader.prototype,'load').mockReturnValue(new Texture())
  try {
    const signs=freeStreetSigns()
    const names=[...labels]
    const approaches=[...signs.children]
    expect(approaches).toHaveLength(24)
    expect(names).toHaveLength(6)
    for(const {x,z,limit,yaw} of freeLimitSigns) {
      const sign=postedSign(speedFace(limit,.82))
      sign.position.set(x,0,z)
      sign.rotation.y=yaw
      signs.add(sign)
    }
    for(const [lane,stop] of freeStops) {
      const sign=junctionSign('B6',false,stop.signX,lane.width,stop.setback)
      sign.position.set(lane.to.x,0,lane.to.z)
      sign.rotation.y=-Math.atan2(lane.dx,-lane.dz)
      signs.add(sign)
    }
    signs.updateMatrixWorld(true)
    const materials=new Set()
    for(const [index,lane] of freeLanes.entries()) {
      const {to,end,dx,dz}=lane, sign=approaches[index]
      const cross=[...freeRoad.outgoing.get(to.id)!.values()].find(l=>dx*l.dx+dz*l.dz===0)!
      expect(sign.name).toBe(cross.street.name)
      expect((sign.position.z-to.z)*dx-(sign.position.x-to.x)*dz).toBeGreaterThan(7.3)
      for(const destination of [1,2,3]) {
        const turn=freeTurn(index,destination)
        if(turn && turn.street!==lane.street) expect(sign.name).toBe(turn.street.name)
      }
      for(const distance of [24,32]) {
        const eye=driverEye({x:end.x-distance*dx,z:end.z-distance*dz,heading:Math.atan2(dx,-dz)})
        const origin=new Vector3(eye.x,1.38,eye.z)
        for(const offset of [-1.6,0,1.6]) {
          // Avoid the exact shared diagonal of the two triangles at the centre.
          const target=sign.localToWorld(new Vector3(offset,2.73,.14))
          const hit=new Raycaster(origin,target.sub(origin).normalize()).intersectObject(signs)[0]
          expect(hit.object.parent).toBe(sign)
          expect(names[Math.floor((1-hit.uv!.y)*names.length)]).toBe(sign.name)
          materials.add((hit.object as Mesh).material)
        }
      }
    }
    expect(materials.size).toBe(1)
  } finally {loader.mockRestore();vi.unstubAllGlobals()}
})
