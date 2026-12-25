/** A spider's web around a point: spokes that are not quite even, with rings that sag between them. */
export interface Web {
  spokes: string[]
  rings: string[]
}

export interface WebShape {
  x: number
  y: number
  reach: number
  spokes: number
  rings: number
  /** Where the first ring is, so that a mark fits inside it. */
  hole: number
  /** Which parts between two spokes are torn, by their number. */
  torn?: readonly number[]
}

const round = (n: number): number => Math.round(n * 10) / 10
/** Between -0.5 and 0.5, and the same on every run: an image that changes by itself is never up to date. */
const uneven = (i: number, k: number): number => Math.sin(i * 12.9898 + k * 78.233) * 0.5

export function web({ x, y, reach, spokes, rings, hole, torn = [] }: WebShape): Web {
  const angles = Array.from({ length: spokes + 1 }, (_, i) => ((i + uneven(i % spokes, 1) * 0.45) / spokes) * Math.PI * 2 - 0.2)
  const at = (angle: number, r: number): string => `${round(x + Math.cos(angle) * r)} ${round(y + Math.sin(angle) * r)}`
  return {
    spokes: angles.slice(0, spokes).map((a, i) => `M${at(a, torn.includes(i) ? 0 : hole * 0.12)}L${at(a, torn.includes(i) ? reach * (0.35 + uneven(i, 5) * 0.2) : reach)}`),
    rings: Array.from({ length: rings }, (_, k) => {
      const ring = hole + (reach - hole) * (k / rings) ** 1.25
      const r = (i: number): number => ring * (1 + uneven(i % spokes, k) * 0.06)
      return angles.slice(0, spokes).map((a, i) => {
        const b = angles[i + 1]!
        // A torn thread hangs from the spoke it is still on.
        if (torn.includes(i)) return `M${at(a, r(i))}q${round(4 + k)} ${round(14 + k * 3)} ${round(-2 + uneven(i, k) * 12)} ${round(26 + k * 5)}M${at(b, r(i + 1))}`
        return `${i === 0 ? `M${at(a, r(i))}` : ''}Q${at((a + b) / 2, ((r(i) + r(i + 1)) / 2) * 0.9)} ${at(b, r(i + 1))}`
      }).join('')
    }),
  }
}
