# Quality Gates

The control plane should gate work explicitly instead of relying on informal judgment.

## Required gates

### 1. Schema gate

- Mission, task, message, evaluation, and agent registry schemas must remain valid JSON.
- The schema vocabulary and the TypeScript domain types should stay aligned.

### 2. Lifecycle gate

- Tasks must move through the explicit lifecycle:
  - Drafted
  - Scoped
  - Assigned
  - InProgress
  - Blocked
  - Submitted
  - UnderReview
  - Verified
  - Accepted
  - Merged
  - Rejected
  - Archived
- Transitions outside that ladder should be rejected by policy.

### 3. Evidence gate

- Every meaningful state change should create an evidence event.
- The ledger is append-only.
- Review and handoff decisions should leave a trace in memory or evidence, not just in chat.

### 4. Review gate

- Submissions should include artifact references and evidence references.
- Evaluations should produce a structured record with score, verdict, criteria, findings, and recommendation.
- High-risk work can require human approval.

### 5. Budget gate

- Mission and task work should be budgeted in internal credits.
- The budget scaffold should support allocation, spend, and refund.
- No code path should treat credits as a live payout system.

### 6. Repository gate

- Work should stay branch-friendly and git-aware.
- No production deployment logic should land in Phase 0 or Phase 1.
- No secrets should be committed.

## Current validation

The repo currently includes:

- `npm test`, which validates required docs and sample artifacts.
- In-memory service implementations that are small enough to review quickly.

The TypeScript compiler is not yet wired into the repo snapshot, so the next step should add a real `typecheck` script once the compiler package is available.
