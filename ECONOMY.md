# Economy

The internal credits system is a scaffold, not a live token economy.

## Principles

- Credits are internal accounting units.
- Credits should support mission-level and task-level budgeting.
- Credits should help route work and measure cost, not become a speculative asset.
- No external payout, settlement, or tokenization logic belongs in the first implementation phase.

## Current model

The budget engine currently tracks:

- `allocatedCredits`
- `reservedCredits`
- `spentCredits`
- `remainingCredits`

Those values live inside a `BudgetSnapshot`.

## Allowed operations

- Allocate credits to a mission or task.
- Spend credits against an account.
- Refund credits back to an account.
- Read the current snapshot.

## What is not implemented yet

- Pricing models per agent provider.
- Market-like bidding between agents.
- Cross-mission settlement.
- Credit transfer between agents.
- Reputation or bonus payouts.

## Suggested future expansion

Later phases can add:

- agent-specific cost profiles,
- credit rewards for accepted work,
- defect-catch bonuses,
- cost and latency analytics,
- settlement policies between agents and missions.

For now, the budget layer simply makes cost visible and enforceable enough to guide orchestration.
