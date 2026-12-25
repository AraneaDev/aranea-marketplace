# A pane in Claude Code

Sync the `pane` output, then build the screen in three steps: read the look, measure the room, draw the rows. [Kanon's `register.tsx`](https://github.com/AraneaDev/kanon/blob/main/hooks/register.tsx) and [`draw.tsx`](https://github.com/AraneaDev/kanon/blob/main/hooks/mod/draw.tsx) are a complete example.

## Read the look

`readLook` finds the theme, the number of colours and whether a pane can scroll. Call it when the pane opens and keep the answer in your state. It never throws.

```ts
const lookPort = ($: EngineInterface): LookPort => ({
  config: { list: () => $.config.list() },
  env: {
    get: async (name: string) => {
      switch (name) {
        case 'COLORTERM': return $.env.get('COLORTERM')
        case 'TERM': return $.env.get('TERM')
        case 'WT_SESSION': return $.env.get('WT_SESSION')
        case 'TMUX': return $.env.get('TMUX')
        case 'CLAUDE_CODE_TMUX_TRUECOLOR': return $.env.get('CLAUDE_CODE_TMUX_TRUECOLOR')
        default: return undefined
      }
    },
  },
  session: { version: () => $.session.version() },
})

const look = await readLook(lookPort($))
```

Write `lookPort` in the file that registers the pane, and spell every name out. Never pass `$` itself to `readLook`: older versions of Claude Code follow `$` only into functions in the same file, and refuse to load a pane that hands it to an import.

Inside tmux Claude Code draws in 256 colours, whatever `COLORTERM` says. `readLook` knows that.

## Measure the room

```ts
const { height, roomy, margin, width } = frameOf(e.surface, e.props, 24)
```

The last number is the narrowest width you want to draw. `height` is null when the pane is as high as what it holds, for instance above the prompt.

Pass `width` and `{ roomy }` to the [parts](./parts.md), `height` to `stand`, and give the rows their margin with `indent(rows, margin)`.

When a panel or table holds nothing to press, name the type of your actions, as in `panel<Action>({ … }, width)`. TypeScript can't work it out there.

## Draw the rows

Draw what `groups(row)` returns, one element per group. A group with `press` is a button, and its `hotkey` works only while that button is drawn.

```tsx
const set = chooseForPane({ theme: look.theme, surface: e.surface, depth: look.depth })

groups(row).map(({ segments, press, key, hotkey }) => {
  const pieces = segments.map((s) => <Text wrap="truncate-end" {...paint(s, set)}>{s.text}</Text>)
  if (press === undefined) return pieces
  return <Button key={key} plain {...(hotkey === undefined ? {} : { hotkey })} onPress={() => act(press)}>{pieces}</Button>
})
```

Outside the terminal, also give each `Text` the `mono` property. Claude Code knows it on `Text` since 2.1.299. Older versions refuse it on `Box`.

## Let the body scroll

When `stand` says `isTall` and `look.canScroll` is true, put the body in a `Box` with `overflowY="scroll"`. The head and the keys then stay in place. Claude Code can do this since 2.1.337.
