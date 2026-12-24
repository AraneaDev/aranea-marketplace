import { describe, expect, it } from 'vitest'

import { cells, clean, fit, wrap } from '../../ui-kit/cells'

describe('cells', () => {
  it('counts what a terminal draws', () => {
    expect(cells('ariadne')).toBe(7)
    expect(cells('測')).toBe(2)
    expect(cells('▎●▲✕━─…·')).toBe(8)
    expect(cells('e\u0301')).toBe(1)
    expect(cells('🚀')).toBe(2)
    expect(cells('')).toBe(0)
  })
})

describe('clean', () => {
  it('takes out what could move the cursor or change colours', () => {
    expect(clean('a\u001b[31mb\nc\td\u0007\u009b2J')).toBe('a[31mb c d2J')
  })
})

describe('fit', () => {
  it('is exactly the width asked for', () => {
    expect(fit('abc', 5)).toBe('abc  ')
    expect(fit('abcdef', 4)).toBe('abc…')
    expect(fit('abc', 1)).toBe('a')
    expect(fit('abc', 0)).toBe('')
  })

  it('never cuts a wide character in half', () => {
    expect(fit('測測測', 4)).toBe('測… ')
    expect(fit('測', 1)).toBe(' ')
    for (let width = 0; width < 12; width++) expect(cells(fit('a測b測c🚀d', width))).toBe(width)
  })
})

describe('wrap', () => {
  it('breaks at spaces and cuts a word that cannot fit', () => {
    expect(wrap('one two three', 7)).toEqual(['one two', 'three'])
    expect(wrap('incomprehensible', 6)).toEqual(['incom…'])
    expect(wrap('', 6)).toEqual([''])
  })
})
