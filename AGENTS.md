# Agents

This repository does not treat the six agents as equals.

## Role map

| Agent | Primary role | Current stance |
|---|---|---|
| Hermes | Continuity, state, memory, reminders, mission tracking | High-trust control-plane service |
| Claude Code | Lead engineering, architecture-aware coding, review | High-trust implementation lead |
| Codex | Implementation, validation, automation | High-trust implementation and validation agent |
| OpenClaw | Browser/tool orchestration and workflow execution | Stubbed worker, sandbox-first |
| Pi | Lightweight tactical coding worker | Stubbed worker, small-scope tasks only |
| OpenCode | Repo-local support coding worker | Stubbed worker, branch-local support |

## Boundaries

- Hermes owns continuity, but not direct production code changes.
- Claude Code is the lead coding agent for architecture-heavy tasks.
- Codex is the primary validation-oriented implementation agent.
- OpenClaw should stay sandboxed and workflow-oriented.
- Pi should only take compact, low-risk tasks.
- OpenCode should support repo-local work without becoming a second lead.

## Current adapter status

All six adapters exist in stub form in `src/adapters/`.

The first integration targets are still:

1. Claude Code
2. Codex
3. Hermes

The other three remain present as placeholder contracts so the registry and orchestration layers can reason about them immediately.

## Operating rules

- Do not let agents chat freely without a typed envelope.
- Do not let low-trust agents silently bypass policy checks.
- Do not merge work without evidence.
- Do not treat memory as a code execution layer.
- Do not treat the budget scaffold as a real currency.

## Registry expectations

Agent records should capture:

- kind,
- role,
- trust level,
- permissions,
- write policy,
- supported interfaces,
- budget profile,
- heartbeat metadata.

That information is already modeled in `schemas/agent-registry.schema.json` and `src/domain/agent.ts`.
