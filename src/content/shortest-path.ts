interface Connection { from:string, to:string, length:number }

// Dijkstra's algorithm. Road importers supply positive lengths in metres, or a unit cost per maneuver.
export function shortestPath<T extends Connection>(edges: readonly T[], origin: string, destination: string): T[] | undefined {
  const outgoing = new Map<string,T[]>()
  for (const edge of edges) {
    const row = outgoing.get(edge.from)
    if (row) row.push(edge)
    else outgoing.set(edge.from,[edge])
  }
  const distances = new Map([[origin,0]])
  const pending = new Set([origin])
  const via = new Map<string,T>()
  while (pending.size) {
    let current = origin, best = Infinity
    for (const node of pending) {
      const distance = distances.get(node)!
      if (distance < best) { current = node; best = distance }
    }
    if (current === destination) {
      const steps: T[] = []
      while (current !== origin) {
        const edge = via.get(current)!
        steps.push(edge)
        current = edge.from
      }
      return steps.reverse()
    }
    pending.delete(current)
    for (const edge of outgoing.get(current) ?? []) {
      const next = best+edge.length
      if (next >= (distances.get(edge.to) ?? Infinity)) continue
      distances.set(edge.to,next)
      via.set(edge.to,edge)
      pending.add(edge.to)
    }
  }
}
