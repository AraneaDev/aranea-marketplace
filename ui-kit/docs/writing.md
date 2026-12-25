# Rules for writing

A README and a documentation site answer one question at a time, for somebody who wants to get on with their work. These rules keep every AraneaDev text in the same voice. The [doc-kit](doc-kit.md) checks the ones a script can judge.

## Voice

- One person makes these tools, so write "I", or name the tool: "Minos reads the transcript". Never "we" or "our".
- The reader is "you", never "users", "customers" or "companies".
- Titles are in sentence case: only the first word and names get a capital.
- Say what happens and what to do. A visitor who reads one sentence should learn one fact.

## Facts

- Precise beats impressive. "Reads the last 50 rows" says more than "powerful insights".
- Leave out numbers of users, downloads or visitors, and numbers that go stale, such as how many tests there are.
- Write down a limit where the reader runs into it, not in a list at the end.
- Use the words that are on the screen and in the configuration, exactly as they are written there.

## Phrases that give a machine away

Text from a language model has habits, and readers know them by now. The em dash was the famous one. These are the ones to look for today:

| Habit | Example | Write instead |
| --- | --- | --- |
| The pivot | "It's not a log, it's a ledger." | "It is a ledger: every edit has a prompt." |
| The upgrade | "Not just fast, but reliable." | What makes it reliable. |
| The drumroll | "Here's the thing:", "The result?" | The thing itself. |
| The frank opener | "To be honest", "Let's be clear" | The sentence that follows it. |
| The pointer back | "Read that again." | What the reader should have noticed. |
| The throat-clearer | "It's worth noting that" | The note. |
| Brochure words | "seamless", "effortless", "leverage", "supercharge" | What you can do with it. |
| Three of everything | "Fast, simple and reliable." | The one that matters here. |
| The em dash | "It is slow — but it works." | A comma, a colon or two sentences. |

A word such as "actually" or "unlock" is fine when it means something: you unlock a vault, and you check the version you actually installed.

## What the check does

`node scripts/check-doc-kit.mjs` runs in the CI of every tool. It reads `README.md` and each page in the index of the site, and names the line:

```text
docs/guide.md:12: "To be honest"
```

It refuses "we" and "our", and the habits in the table except for three of everything. It skips code, comments, addresses, block quotes and anything between double quotes, so you can still quote what somebody asked or what a screen says. A dash alone in a table cell is fine too.

The rest is up to you. Read the text aloud before you publish it: a sentence that you would never say needs another try.
