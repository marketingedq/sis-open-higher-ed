# Initiative Roadmap

## Intent

The project is not trying to become a generic campus portal. The goal is tighter:

- build the open-source higher-ed operating system that starts with admissions-to-enrollment
- keep the UX calmer, lighter, and easier to learn than Ellucian and Workday-class systems
- make AI useful only when it is auditable, reviewable, and policy-bound
- keep the platform institution-owned, inspectable, and easy to evolve

## Design Reflection

The product direction is strongest when it stays minimal and task-first.

What is working:

- route-aware applicant and admissions surfaces
- user-selectable theme presets and custom colors
- domain-first workflow validation instead of UI-only demos
- one clear operating wedge instead of a generic SIS claim

What still needs discipline:

- avoid turning the UI into a strategy deck
- keep every screen anchored to real records and actionable state
- add interactions only when they use the same guarded service/API seam
- keep the copy short and operational

## Lightweight Architecture

The current architecture should stay deliberately simple:

1. `Domain layer`
   - admissions lifecycle rules
   - validation and integrity checks
   - readiness, alerts, and queue scoring
   - immutable stage transitions
2. `Application service layer`
   - stable result envelopes
   - read models for records, queue, portfolio, and workbench snapshots
   - guarded workflow actions
3. `Thin API layer`
   - request parsing
   - status-code mapping
   - no duplicated business logic
4. `Repository layer`
   - in-memory adapter for UI and local iteration
   - JSON file adapter for persisted end-to-end validation
5. `Database layer`
   - replace only the repository implementation when concurrency and scale require it

The core rule is:

- do not design the database beyond the validated workflow contract

## Database Strategy

Short term:

- use JSON-backed persistence for local, pilot, and self-hosted environments
- keep records human-readable and easy to inspect
- validate audit history, stage state, checklist state, and integration state together

Medium term:

- move to a transactional store only when multi-user coordination and history volume justify it
- keep the repository contract stable so service, UI, and API layers stay unchanged

## Delivery Model

Near term:

- GitLab as the canonical engineering control plane
- long-running Codex workers in isolated worktrees under `tmux`
- human-reviewed promotion into `main`

Public OSS distribution later:

- mirror outward after the canonical GitLab workflow is stable

## Implementation Phases

### Phase 1: Admissions Operating Core

- validated admissions domain model
- route-aware applicant and admissions surfaces
- application service seam
- in-memory and JSON-backed repositories
- service and JSON-backed end-to-end tests

### Phase 2: API and Interaction Hardening

- thin API handlers over the service seam
- UI loaded from the API contract rather than direct domain imports
- guarded stage advancement through the same contract
- comprehensive request/response tests

### Phase 3: Operational Editing

- document intake and status mutations
- checklist completion and follow-through actions
- hold and task management
- role-aware action guards

### Phase 4: Broader Student Lifecycle

- onboarding and activation completion
- advising adjacency
- registrar and academic record foundations
- coexistence integrations with incumbent SIS, CRM, and ERP tools

## Enterprise Parity Without Enterprise Bloat

Parity should be functional, not cosmetic.

We need to match leaders on:

- applicant and staff workflow coverage
- auditability
- permissions and approvals
- lifecycle visibility
- coexistence integration posture
- procurement readiness for `RFI`, `RFP`, and `RFQ`

We should not match them by copying:

- unnecessary navigation depth
- dashboard clutter
- opaque automation
- implementation-heavy configuration before the workflow contract is proven

## Quality Gates

Every meaningful feature slice should satisfy:

- domain validation exists or is updated
- service/API contract is covered by tests
- JSON-backed end-to-end flow still passes
- UI uses the service/API seam rather than duplicating business rules
- the workflow is simpler to use after the change, not more complicated

## Immediate Priorities

- finish wiring the UI to the service/API contract
- expand guarded mutations beyond stage advancement
- keep the shell minimal while adding real operator interactions
- connect GitLab remote management once credentials exist
- continue using unattended Codex workers for bounded, reviewable implementation slices
