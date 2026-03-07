# Backend Domain Validation

This module is the first backend-oriented policy layer for the higher-ed admissions-to-enrollment wedge. It is intentionally pure JavaScript so the same rules can be used in service code, workflow jobs, queue scoring, and frontend operator diagnostics.

## Record shape

The admissions record is treated as the durable workflow aggregate for v1:

- application identity and lifecycle stage
- student identity and contact data
- required documents
- checklist items
- holds
- decisions
- AI review metadata
- downstream integration state
- operator tasks
- audit history

## Structural validation

`validateApplicationRecord(record)` enforces:

- identifier formats for application and student ids
- valid lifecycle stage and priority
- required student, term, program, and timestamp fields
- required document coverage and valid document status values
- required checklist coverage and valid checklist state values
- valid hold, decision, integration, task, and audit-log structures
- persisted-stage integrity rules, so records already at `review`, `admitted`, `deposit-paid`, or `activated` must continue to satisfy the requirements that make that state trustworthy
- audit-chain integrity, including direct forward-only stage changes, chronological timestamps, and a latest audit entry that matches the current stage for records at `review` or later

`validateApplicationSet(records)` adds dataset-level checks, including duplicate application ids.

## Flow gates

`canAdvanceToStage(record, targetStage)` and `getBlockingItems(record, targetStage)` enforce production-style guardrails:

- sequential stage progression only
- application completeness before review
- verified documents, cleared holds, decision approval, and human-reviewed AI output before admission
- deposit clearance and billing confirmation before `deposit-paid`
- orientation, credential activation, downstream sync completion, and no active holds before `activated`

The result is deterministic gate evaluation for both API writes and operator UX.

## Operational outputs

The module also exposes:

- `selectCurrentStageRequirements(record)` for stable arrays and booleans that show the current stage's unresolved dependencies without forcing consumers to parse blocker text
- `evaluateCurrentStageIntegrity(record)` for drift detection on persisted records, including audit-chain mismatches
- `buildFlowReadiness(record)` for gate-by-gate readiness diagnostics
- `buildOperatorQueue(records)` for deterministic queue prioritization
- `summarizeApplication(record)` for concise workflow summaries
- `advanceApplication(record, targetStage, actor, at)` for immutable stage transitions with audit logging

`buildFlowReadiness(record)` now distinguishes between:

- structural validation
- current-stage integrity
- next-stage and activation readiness
- operational follow-through

## Validation command

Run the backend validation suite with:

```bash
npm run validate
```
