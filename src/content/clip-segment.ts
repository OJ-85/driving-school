// Return the interval of a line segment inside a rectangle centred on the origin.
export function clipSegment(a:number[], b:number[], half:number[]) {
  let low = 0, high = 1
  for (const axis of [0,1]) {
    const delta = b[axis]-a[axis]
    if (!delta) {
      if (Math.abs(a[axis]) > half[axis]) return
      continue
    }
    const first = (-half[axis]-a[axis])/delta, last = (half[axis]-a[axis])/delta
    low = Math.max(low,Math.min(first,last))
    high = Math.min(high,Math.max(first,last))
  }
  if (low < high) return [low,high]
}

export function clipPolyline(points:number[][],half:number[]) {
  const sections:number[][][]=[]
  let current:number[][]|undefined
  for (let i=1;i<points.length;i++) {
    const a=points[i-1], b=points[i], interval=clipSegment(a,b,half)
    if (!interval) { current=undefined; continue }
    const [start,end]=interval
    const at=(t:number)=>t===0 ? a : t===1 ? b : a.map((v,axis)=>v+t*(b[axis]-v))
    if (!current || start>0) {
      current=[at(start)]
      sections.push(current)
    }
    current.push(at(end))
    if (end<1) current=undefined
  }
  return sections
}
