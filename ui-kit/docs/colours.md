# Colours, marks and signs

## Roles

A role says what a colour is for. The dark set:

![Every role with its dark colour and what it is for](./images/colours-dark.svg)

The light set:

![Every role with its light colour and what it is for](./images/colours-light.svg)

The values are in [`tokens.json`](../tokens.json), which is the only place to change one.

## Sets

| Set | When it is used |
|---|---|
| `dark`, `light` | the terminal shows all colours |
| `dark256` | the terminal shows 256 colours |
| `basic` | the terminal shows 16 colours; grounds are left out |
| `claude` | a pane whose background isn't known; these are Claude Code's own theme colours |

A pane calls `chooseForPane`. It picks `dark` or `light` only when Claude Code's theme is exactly that, in a terminal with all colours. Every other case gets `claude`, which is readable on any theme.

A terminal app calls `chooseForTui`. It picks `dark` unless you pass `mode: 'light'`.

`colorDepth` reads `COLORTERM`, `TERM` and `WT_SESSION`. It knows that Windows Terminal shows all colours without saying so.

## Signs

Colour never carries a state on its own. Each state has a sign as well:

| State | Sign | Colour |
|---|---|---|
| `neutral` | ● | `second` |
| `fine` | ● | `good` |
| `look` | ▲ | `look` |
| `wrong` | ✕ | `wrong` |

`neutral` and `fine` share a sign, because neither asks for anything.

## Marks

Each tool has a mark of one character, two cells wide.

| Tool | Mark | Tool | Mark |
|---|---|---|---|
| Argos | 眼 | Knossos | 宮 |
| Ariadne | 測 | Minos | 記 |
| Cassandra | 警 | Nekyia | 憶 |
| Chaos | 乱 | Theseus | 試 |
| Kanon | 規 | Timestamps | 時 |

They are in `MARKS`, so `MARKS.argos` gives 眼.
