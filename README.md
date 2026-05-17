# Unified Multi-Agent Engineering Infrastructure

This repository contains the Phase 0 and Phase 1 foundation for a governed multi-agent engineering platform.

The operating model is intentionally asymmetric:

- Hermes owns continuity, memory, reminders, and mission state.
- Claude Code is the lead engineering and architecture-aware coding agent.
- Codex is the implementation, validation, and automation agent.
- OpenClaw handles browser and tool orchestration.
- Pi is the lightweight tactical coding worker.
- OpenCode is the repo-local support coding worker.

## Current architecture

The recommended deployment shape is:

- `vps-1` for control/state
  - orchestrator
  - policy engine
  - context router
  - evaluation service
  - budget engine
  - Hermes memory/state
  - evidence ledger
  - file-backed mission, task, memory, and budget persistence
- `vps-2` for all workers
  - Claude Code
  - Codex
  - OpenClaw
  - Pi
  - OpenCode

## What is implemented now

- Shared TypeScript domain models for missions, tasks, messages, evaluations, agents, evidence, budgets, and memory state.
- Machine-readable JSON Schemas for the core entities.
- An in-memory control plane scaffold with orchestrator, policy engine, context router, evaluation service, and budget engine interfaces.
- File-backed persistence for missions, tasks, memory snapshots, evidence events, and budget accounts.
- A Hermes-style live memory service that records continuity decisions and reminders.
- Live command-backed adapters for Claude Code, Codex, OpenClaw, Pi, and OpenCode.
- A seeded six-agent registry.
- A sample mission, sample task graph, and a policy/evaluation fixture for acceptance and rejection paths.
- Regression tests for adapter wiring, lifecycle transitions, persistence, and live command execution.

## Repository layout

- `src/domain/` shared runtime entities and lifecycle constants.
- `src/contracts/` service interfaces for orchestration, memory, policy, context, evaluation, budgeting, and adapters.
- `src/control-plane/` in-memory service implementations.
- `src/memory/` Hermes-style continuity and reminder services.
- `src/ledger/` append-only evidence recording.
- `src/storage/` file-backed persistence helpers.
- `src/registry/` agent registry and default seed profiles.
- `src/adapters/` live adapters and connection guidance.
- `schemas/` machine-readable JSON Schemas.
- `fixtures/` sample mission, task graph, and policy fixtures.
- `tests/` integration and regression tests.
- `docker-compose.infra.yml` control-plane and shared state container.
- `docker-compose.agents.yml` five agent runtime containers.
- `docker-compose.sandbox.yml` five dependency-rich workspace containers.
- `docker/sandbox/` the sandbox build context and base Dockerfile.
- `DEPLOYMENT_WORKFLOW.md` the local-to-VPS deployment runbook.

## Setup

Install dependencies and run the normal verification path:

```bash
npm install
npm run typecheck
npm run build
npm test
```

`npm test` runs repository validation, builds the TypeScript output, and executes the Node test suite.

For the VPS1 container deployment path, see:

- [docker-compose.infra.yml](./docker-compose.infra.yml)
- [docker-compose.agents.yml](./docker-compose.agents.yml)
- [docker-compose.sandbox.yml](./docker-compose.sandbox.yml)
- [DEPLOYMENT_WORKFLOW.md](./DEPLOYMENT_WORKFLOW.md)

## Live adapter wiring

The live adapters are command-backed. You can wire them either by passing explicit adapter configs into `createDefaultInfrastructure({ adapters })` or by setting environment variables such as:

- `CLAUDE_CODE_COMMAND`
- `CODEX_COMMAND`
- `OPENCLAW_COMMAND`
- `PI_COMMAND`
- `OPENCODE_COMMAND`

Optional flags for each adapter also include:

- `*_ARGS_JSON`
- `*_CWD`
- `*_TIMEOUT_MS`

See [ADAPTER_CONNECTIONS.md](./ADAPTER_CONNECTIONS.md) for the full setup contract.

Hermes uses file-backed state, so the infrastructure factory also accepts a `dataDir` option that controls where the control-plane files are stored.

## Entry point

The primary programmatic entrypoint is `src/index.ts`.

It exports the domain types, contracts, control-plane services, adapters, and `createDefaultInfrastructure()` for assembling the full stack.

## Current limitations

- No production dashboard or UI yet.
- No external secrets management yet.
- No real token or credit economy yet.
- No production deployment automation yet.
- The command-backed adapters still depend on your deployed worker binaries or wrapper commands.

## Next steps

1. Replace the remaining command wrappers with the real production worker executables.
2. Add durable persistence and migration tooling for long-lived deployments.
3. Expand policy and evaluation coverage around branching, review, and budget controls.
4. Add observability and dashboard surfaces once the control plane settles.
