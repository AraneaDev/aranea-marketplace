import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { joined, placed, rectSvg } from '../../ui-kit/svg'

const ground = (x: number, y: number, width: number, fill = '#191d26') => ({ x, y, width, height: 19, fill })

describe('a terminal drawn in an SVG', () => {
  it('joins grounds that touch in a row, so no seam shows between them', () => {
    expect(joined([ground(716.1999999999999, 61, 7.8), ground(724, 61, 15.6), ground(739.6, 61, 117)])).toEqual([ground(716.2, 61, 140.4)])
  })

  it('joins equal grounds stacked on each other', () => {
    expect(joined([ground(10, 0, 20), ground(10, 19, 20), ground(10, 38, 20)])).toEqual([{ ...ground(10, 0, 20), height: 57 }])
  })

  it('keeps grounds of another colour, another width or with room between them apart', () => {
    const apart = [ground(10, 0, 20), ground(30, 0, 20, '#fff'), ground(60, 0, 20), ground(60, 19, 30)]
    expect(joined(apart)).toEqual(apart)
  })

  it('puts every character on its own cell, a mark on two', () => {
    expect(placed('a記b', 22, 7.8)).toBe('22 29.8 45.4')
  })

  it('counts a character the way an SVG does, in units of UTF-16', () => {
    expect(placed('😀b', 0, 10)).toBe('0 0 20')
  })

  it('draws a rectangle', () => {
    expect(rectSvg(ground(1, 2, 3))).toBe('<rect x="1" y="2" width="3" height="19" fill="#191d26"/>')
  })

  it('leaves no two touching grounds of one colour in a picture of the manual', () => {
    const folder = new URL('../../ui-kit/docs/images/', import.meta.url)
    for (const name of readdirSync(folder).filter((n) => n.endsWith('.svg'))) {
      const rects = [...readFileSync(new URL(name, folder), 'utf8').matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" fill="([^"]+)"/gu)]
        .map(([, x, y, width, height, fill]) => ({ x: Number(x), y: Number(y), width: Number(width), height: Number(height), fill: fill! }))
      expect(joined(rects).length, name).toBe(rects.length)
    }
  })
})
