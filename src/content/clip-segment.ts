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
