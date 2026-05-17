# Architecture

## System Shape

The platform is split into a **control plane** and a **work plane**.

- The control plane owns mission state, policies, routing, evaluation, budget tracking, and evidence capture.
- The work plane is represented by agent adapters and their execution semantics.

The code in this repository currently implements the control plane as in-memory scaffolding and keeps the adapters as explicit stubs.

## Core Boundaries

### Shared contracts

The canonical contracts live in `schemas/` and `src/domain/`.

- JSON Schemas are the machine-readable source of truth.
- TypeScript domain types mirror those schemas for runtime code.

### Orchestration

`src/control-plane/orchestrator/` contains the MVP orchestrator and task graph engine.

The orchestrator is responsible for:

- creating missions and tasks,
- enforcing task transitions,
- assigning work,
- recording submissions and reviews,
- building context packs,
- recording evidence.

### Policy

`src/control-plane/policy-engine/` holds the lifecycle and permission rules.

The policy engine is intentionally conservative:

- task status transitions are explicit,
- high-risk review paths can require human approval,
- messages are checked for basic scope and cost hygiene.

### Context routing

`src/control-plane/context-router/` builds bounded context packs from the current mission, task, agent profile, evidence, and memory snapshot.

The router exists to prevent the system from forwarding the entire history to every agent.

### Evaluation

`src/control-plane/evaluation-service/` provides a first-pass evaluation pipeline.

This scaffold computes structured evaluation records from criteria and evidence, but it does not yet run real test infrastructure.

### Budgeting

`src/control-plane/budget-engine/` implements internal credits as an accounting scaffold.

It supports allocation, spend, refund, and snapshot operations.

### Memory and evidence

- `src/memory/` stores Hermes-style mission memory snapshots, decisions, and reminders.
- `src/ledger/` stores append-only evidence events.

The evidence ledger is intentionally append-only so later analytics and postmortems can trust the historical record.

### Adapters

`src/adapters/` contains the agent adapter contract and six stub implementations.

The adapters are intentionally thin so future integrations can be added without redesigning the control plane.

## Current implementation mode

This repository is in a local, in-memory phase:

- no database,
- no live provider API calls,
- no deployment logic,
- no secrets handling,
- no production dashboards.

That keeps the scaffold easy to reason about while the contracts settle.
