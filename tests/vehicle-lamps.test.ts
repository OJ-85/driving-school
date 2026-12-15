import {expect,it} from 'vitest'
import {Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three'
import {bodyTypes,carModel,lampAnchors} from '../src/view/vehicles'

it.each(bodyTypes)('keeps the lamps visible from either lane on the %s',type=>{
  const head=new MeshBasicMaterial(),tail=new MeshBasicMaterial()
  const car=carModel(0x407b9c,type,head,tail)
  const {front,rear,y}=lampAnchors(type)
  expect(car.brakes.visible || car.left.visible || car.right.visible).toBe(false)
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
  }
  car.brakes.visible=car.left.visible=car.right.visible=true
  for(const side of [-1,1]) {
    for(const dx of [-.05,0,.05]) for(const dy of [-.05,0,.05]) {
      visible(side*.57+dx,y+dy,rear,car.brakes)
      for(const z of [front,rear]) visible(side*.83+dx,y+dy,z,side<0 ? car.left : car.right)
    }
  }
  // Inspect the raised strip separately from the two lower brake lights.
  const positions=car.brakes.geometry.attributes.position
  const centre=new Vector3()
  let count=0
  for(let i=0;i<positions.count;i++) {
    if(positions.getY(i)<1) continue
    centre.add(new Vector3().fromBufferAttribute(positions,i))
    count++
  }
  expect(count).toBeGreaterThan(0)
  centre.divideScalar(count)
  for(const x of [-.23,0,.23]) visible(x,centre.y,centre.z,car.brakes)
})
