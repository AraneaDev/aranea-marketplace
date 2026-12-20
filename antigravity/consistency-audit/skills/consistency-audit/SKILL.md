---
name: consistency-audit
description: >
  Use when auditing a codebase for internal consistency and duplication: mismatched API response
  shapes, divergent error handling, naming drift, validation gaps between client and server,
  styling drift, duplicated code, near-identical UI components, and repeated style values that
  should be shared tokens. Fact-checks every finding, proposes how to align or merge it, and
  changes nothing until you approve it. Uses installed jscpd when relevant. Triggers on
  "consistency check", "consistency audit", "find inconsistencies", "what's inconsistent",
  "alignment check", "deduplicate", "find duplicate code", "duplicate components",
  "unify components", "jscpd".
---

## Antigravity CLI

In agy these runtime instructions take precedence over Claude Code and Codex
examples below. Use invoke_subagent with the installed plugin roles
(fact-checker). Resolve their registered
names from available agents. Give each role the relevant file paths. Only the
parent runs authorized checks. For an unavailable role, give its bundled
references/agents/<role>.md prompt to a fresh independent agent if permitted.
If unavailable, report affected conclusions as provisional. Do not self-verify.

Keep reports and registry files outside the project. Substitute
~/.aranea/reports/agy/ for the ~/.claude/ report prefix. When reviewing agent
configuration, inspect the requested client's actual settings and precedence.
Never infer agy policy from Claude examples or read session history by default.

Before starting, read and follow references/procedure.md in full. If unavailable, stop and report the missing procedure.
