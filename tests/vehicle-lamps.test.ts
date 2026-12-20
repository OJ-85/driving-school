import {expect,it} from 'vitest'
import {Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three'
import {bodyTypes,carModel,lampAnchors,updateLearnerLights} from '../src/view/vehicles'
import {moveVehicle,neutral} from '../src/sim/vehicle'
import {startPractice} from '../src/sim/practice'

it.each(bodyTypes)('keeps the lamps visible from either lane on the %s',type=>{
  const head=new MeshBasicMaterial(),tail=new MeshBasicMaterial()
  const car=carModel(0x407b9c,type,head,tail)
  const {front,rear,y}=lampAnchors(type)
  expect(car.brakes.visible || car.left.visible || car.right.visible || car.reverse.visible).toBe(false)
  const visible=(x:number,height:number,z:number,expected:Mesh|MeshBasicMaterial)=>{
    const parts=car.children.filter(m=>m instanceof Mesh && m.visible)
    for(const lane of [-5,0,5]) {
      const eye=new Vector3(lane,1.38,Math.sign(z)*14)
      const ray=new Raycaster(eye,new Vector3(x,height,z).sub(eye).normalize())
      const first=ray.intersectObjects(parts)[0]?.object
      const label=`from ${lane} m to ${x},${height},${z}`
      expect(expected instanceof Mesh ? first===expected : first instanceof Mesh && first.material===expected,label).toBe(true)
    }
  }

  for(const side of [-1,1]) {
    for(const dx of [-.14,0,.14]) for(const dy of [-.05,0,.05]) {
      visible(side*.57+dx,y+dy,front,head)
      visible(side*.57+dx,y+dy,rear,tail)
    }
    for (const edge of [-.11,.11]) visible(side*.57,y+edge,rear,tail)
  }
  updateLearnerLights(car,{brake:1,gear:'R',signal:'off',hazardsSince:35,tick:35})
  for(const side of [-1,1]) {
    for(const dx of [-.05,0,.05]) for(const dy of [-.05,0,.05]) {
      visible(side*.57+dx,y+dy,rear,car.brakes)
      visible(side*.28+dx,y+.06+dy,rear,car.reverse)
      for(const z of [front,rear]) visible(side*.83+dx,y+dy,z,side<0 ? car.left : car.right)
    }
    for (const edge of [-.11,.11]) visible(side*.57,y+edge,rear,car.brakes)
    // Both rear light pairs must present a visible surface to the replay camera.
    for(const [x,expected] of [[.28,car.reverse],[.57,car.brakes]] as const) {
      const parts=car.children.filter(m=>m instanceof Mesh && m.visible)
      const ray=new Raycaster(new Vector3(side*x,70,rear-.16),new Vector3(0,-1,0))
      expect(ray.intersectObjects(parts)[0]?.object===expected).toBe(true)
    }
  }
  // Inspect the raised strip separately from the two lower brake lights.
  const positions=car.brakes.geometry.attributes.position
  const centre=new Vector3()
  let count=0
  for(let i=0;i<positions.count;i++) {
    if(positions.getY(i)<1 || Math.abs(positions.getX(i))>0.3) continue
    centre.add(new Vector3().fromBufferAttribute(positions,i))
    count++
  }
  expect(count).toBeGreaterThan(0)
  centre.divideScalar(count)
  for(const x of [-.23,0,.23]) visible(x,centre.y,centre.z,car.brakes)
})

it('reconstructs pedal and reverse lights independently when seeking through a stopped shift',()=>{
  const car=carModel(0xdf9a36,'hatchback',new MeshBasicMaterial(),new MeshBasicMaterial())
  const start=startPractice('reverse')
  const held=moveVehicle(start,{...neutral,brake:true})
  const reverse=moveVehicle(held,{...neutral,brake:true,selectGear:'R'})
  let released=reverse
  for(let i=0;i<30;i++) released=moveVehicle(released,neutral)
  const show=(vehicle:typeof reverse)=>{
    updateLearnerLights(car,{...start,...vehicle})
    return [car.brakes.visible,car.reverse.visible]
  }
  expect(show(reverse)).toEqual([true,true])
  expect(show(start)).toEqual([false,false])
  expect(show(held)).toEqual([true,false])
  expect(show(released)).toEqual([false,true])
  expect(show(moveVehicle(released,{...neutral,parkingBrake:true,selectGear:'N'}))).toEqual([false,false])
  expect(show(reverse)).toEqual([true,true])
  updateLearnerLights(car,{brake:0,tick:5,signal:'right'})
  expect([car.left.visible,car.right.visible,car.brakes.visible,car.reverse.visible]).toEqual([false,true,false,false])
})
