# Handoff Protocol

Agents should hand work off through typed envelopes and evidence, not free-form chat.

## Envelope fields

The message schema already models the core envelope in `schemas/message.schema.json`.

Required fields include:

- `messageId`
- `missionId`
- `senderAgentId`
- `messageType`
- `priority`
- `expectedResponseType`
- `timestamp`
- `payload`
- `artifacts`
- `evidenceRefs`
- `costEstimateCredits`
- `securityScope`

## Handoff flow

1. The orchestrator creates or updates a mission.
2. The task graph engine scopes a task and assigns it to an agent.
3. The router builds a bounded context pack.
4. The agent returns a plan, patch, review, or summary through the envelope.
5. The task is submitted with artifact and evidence references.
6. The evaluation service records a verdict.
7. The orchestrator advances the task through Verified, Accepted, Merged, Rejected, or Archived.

## Common message types

- `MISSION_CREATED`
- `TASK_PROPOSED`
- `TASK_ASSIGNED`
- `CONTEXT_REQUESTED`
- `PLAN_SUBMITTED`
- `PATCH_SUBMITTED`
- `PATCH_REVIEWED`
- `TEST_RESULT`
- `RISK_FLAGGED`
- `BLOCKER_RAISED`
- `HANDOFF_COMPLETED`
- `TASK_ACCEPTED`
- `TASK_REJECTED`
- `BUDGET_SPENT`
- `HUMAN_APPROVAL_REQUIRED`

## Handoff rules

- Do not hand off work without a task ID.
- Do not hand off work without a mission ID.
- Do not hand off work without evidence of what changed.
- Do not hand off work without a bounded context pack.
- Do not let one agent implicitly overwrite another agent’s task state.

## Hermes-specific note

Hermes is the continuity layer, so it should preserve:

- mission decisions,
- reminders,
- lifecycle transitions,
- evidence references,
- review outcomes.

That continuity is reflected in the memory service scaffold under `src/memory/`.
