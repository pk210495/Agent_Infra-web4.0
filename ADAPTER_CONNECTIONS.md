# Adapter Connections

This repository now uses live adapters instead of stubs.

- Hermes is the file-backed continuity and memory layer.
- Claude Code, Codex, OpenClaw, Pi, and OpenCode are command-backed workers.
- The live worker protocol is simple: one JSON request on stdin, one JSON response on stdout.
- Stderr may contain logs, but stdout must stay valid JSON.

## Common adapter contract

Every command-backed adapter accepts either:

1. An explicit `LiveCommandAdapterConfig` in code, or
2. Environment variables using the adapter prefix.

Supported environment variables for each prefix:

- `<PREFIX>_COMMAND`
- `<PREFIX>_ARGS_JSON`
- `<PREFIX>_CWD`
- `<PREFIX>_TIMEOUT_MS`

Example:

```bash
CLAUDE_CODE_COMMAND="node"
CLAUDE_CODE_ARGS_JSON='["./workers/claude-code-worker.mjs"]'
CLAUDE_CODE_CWD="C:\\srv\\agent-workers"
CLAUDE_CODE_TIMEOUT_MS="120000"
```

## Hermes

Hermes is not a CLI worker. It is the file-backed continuity service that keeps mission snapshots, decisions, reminders, evidence, tasks, and budget state aligned.

- Connection mode: `file-backed-state`
- Setup:
  1. Pass a writable `dataDir` to `createDefaultInfrastructure()`.
  2. Keep Hermes on the control/state VPS.
  3. Route state and reminders through the memory service boundary only.
- Smoke test:
  - Create a mission snapshot, record a decision, and confirm the decision is written back to the memory store.

## Claude Code

- Connection mode: `provider-cli`
- Adapter prefix: `CLAUDE_CODE`
- Required command env: `CLAUDE_CODE_COMMAND`
- Setup:
  1. Point `CLAUDE_CODE_COMMAND` at a wrapper that reads JSON from stdin and writes JSON to stdout.
  2. Use `CLAUDE_CODE_ARGS_JSON` if the wrapper needs fixed arguments.
  3. Use `CLAUDE_CODE_CWD` and `CLAUDE_CODE_TIMEOUT_MS` only when the deployment needs them.
  4. Keep the worker on the coding VPS and restrict direct write privileges to controlled branches.
- Smoke test:
  - Request a plan for a scoped task and confirm the adapter returns a live-command response.

## Codex

- Connection mode: `provider-cli`
- Adapter prefix: `CODEX`
- Required command env: `CODEX_COMMAND`
- Setup:
  1. Point `CODEX_COMMAND` at a wrapper that obeys the adapter JSON protocol.
  2. Use `CODEX_ARGS_JSON`, `CODEX_CWD`, and `CODEX_TIMEOUT_MS` as needed for the task workspace.
  3. Keep validation and patch output branch-local until review passes.
- Smoke test:
  - Request an execution pass and confirm the adapter returns a live-command response.

## OpenClaw

- Connection mode: `browser-automation`
- Adapter prefix: `OPENCLAW`
- Required command env: `OPENCLAW_COMMAND`
- Setup:
  1. Point `OPENCLAW_COMMAND` at a browser orchestration worker or wrapper.
  2. Use `OPENCLAW_ARGS_JSON`, `OPENCLAW_CWD`, and `OPENCLAW_TIMEOUT_MS` to bind the worker to the browser runtime.
  3. Keep OpenClaw sandboxed because it is the highest-noise execution surface.
- Smoke test:
  - Run a browser workflow and confirm the adapter returns a live-command response.

## Pi

- Connection mode: `repo-local-worker`
- Adapter prefix: `PI`
- Required command env: `PI_COMMAND`
- Setup:
  1. Point `PI_COMMAND` at a lightweight repo-local worker.
  2. Use `PI_ARGS_JSON`, `PI_CWD`, and `PI_TIMEOUT_MS` to anchor the task branch if needed.
  3. Keep Pi limited to tactical patches and small scoped work.
- Smoke test:
  - Request a small patch plan and confirm the adapter returns a live-command response.

## OpenCode

- Connection mode: `repo-local-worker`
- Adapter prefix: `OPENCODE`
- Required command env: `OPENCODE_COMMAND`
- Setup:
  1. Point `OPENCODE_COMMAND` at a repo-local support worker.
  2. Use `OPENCODE_ARGS_JSON`, `OPENCODE_CWD`, and `OPENCODE_TIMEOUT_MS` to bind the repository workspace.
  3. Keep OpenCode focused on documentation, small refactors, and repo-scoped support tasks.
- Smoke test:
  - Request repo-local support output and confirm the adapter returns a live-command response.

## Integration rule

Whenever a new adapter is added:

1. Implement the `AgentAdapter` contract.
2. Update `src/adapters/connection-guide.ts`.
3. Add or update a smoke test.
4. Keep orchestration, memory, and evaluation boundaries unchanged unless the new capability truly requires a core change.
