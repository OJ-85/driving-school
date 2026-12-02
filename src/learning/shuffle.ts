export function shuffled<T>(items: readonly T[], random: () => number) {
  const copy = [...items]
  for (let i=copy.length-1; i>0; i--) {
    const j = Math.floor(random()*(i+1))
    const value = copy[i]
    copy[i] = copy[j]
    copy[j] = value
  }
  return copy
}
