import { describe, expect, it } from 'vitest'

import { frameOf, readLook } from '../../ui-kit/look'

/** A Claude Code with these settings. */
const port = (env: Record<string, string> = {}, version = '2.1.358', theme: unknown = 'dark') => ({
  config: { list: async () => [{ key: 'verbose', value: true }, { key: 'theme', value: theme }] },
  env: { get: async (name: string) => env[name] },
  session: { version: async () => ({ version }) },
})

describe('readLook', () => {
  it('reads the theme, the colours and whether a part can scroll', async () => {
    expect(await readLook(port({ COLORTERM: 'truecolor' }))).toEqual({ theme: 'dark', depth: 'full', canScroll: true })
    expect(await readLook(port({ COLORTERM: 'truecolor' }, '2.1.336'))).toMatchObject({ canScroll: false })
    expect(await readLook(port({}, '3.0.0'))).toMatchObject({ canScroll: true })
    expect(await readLook(port({}, 'odd', 7))).toMatchObject({ theme: null, canScroll: false })
  })

  it('knows that Claude Code draws in 256 colours inside tmux, unless told otherwise', async () => {
    const env = { COLORTERM: 'truecolor', TMUX: '/tmp/tmux,1,0' }
    expect(await readLook(port(env))).toMatchObject({ depth: '256' })
    expect(await readLook(port({ ...env, CLAUDE_CODE_TMUX_TRUECOLOR: '1' }))).toMatchObject({ depth: 'full' })
  })

  it('never throws on a Claude Code that lacks any of it', async () => {
    expect(await readLook({} as never)).toEqual({ theme: null, depth: 'basic', canScroll: false })
  })
})

describe('frameOf', () => {
  const props = { bodyColumns: 115, placement: 'dock', scroll: { bodyRows: 90 } }

  it('gives a pane beside the chat its height, and room when it is large', () => {
    expect(frameOf('terminal', props, 30)).toEqual({ height: 90, roomy: true, margin: 2, width: 111 })
    expect(frameOf('terminal', { ...props, scroll: { bodyRows: 20 } }, 30)).toEqual({ height: 20, roomy: false, margin: 1, width: 113 })
  })

  it('leaves a pane that is as high as its content without a height', () => {
    expect(frameOf('terminal', { ...props, placement: 'inline' }, 30)).toMatchObject({ height: null, roomy: false })
    expect(frameOf('desktop', props, 30)).toMatchObject({ height: null, roomy: true })
    expect(frameOf('terminal', { ...props, scroll: { bodyRows: 0 } }, 30)).toMatchObject({ height: null })
  })

  it('is never narrower than the tool can draw', () => {
    expect(frameOf('terminal', { ...props, bodyColumns: 10 }, 30).width).toBe(30)
  })
})
