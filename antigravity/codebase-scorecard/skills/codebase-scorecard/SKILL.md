---
name: codebase-scorecard
description: Use only when explicitly asked to grade code quality, give a numeric rating or produce a scorecard across all eight dimensions or a selected subset.

---

## Antigravity CLI

In agy these runtime instructions take precedence over Claude Code and Codex
examples below. Use invoke_subagent with the installed plugin roles
(scope-checker, fact-checker). Resolve their registered
names from available agents. Give each role the relevant file paths. Only the
parent runs authorized checks. For an unavailable role, give its bundled
references/agents/<role>.md prompt to a fresh independent agent if permitted.
If unavailable, report affected conclusions as provisional. Do not self-verify.

Keep reports and registry files outside the project. Substitute
~/.aranea/reports/agy/ for the ~/.claude/ report prefix. When reviewing agent
configuration, inspect the requested client's actual settings and precedence.
Never infer agy policy from Claude examples or read session history by default.

Before starting, read and follow references/procedure.md in full. If unavailable, stop and report the missing procedure.
