# Initiative Roadmap

## Intent

The project is not trying to become a generic, sprawling campus admin portal. The goal is narrower and stronger:

- build the open-source higher-ed operating system that starts with admissions-to-enrollment
- keep the experience calmer and simpler than incumbent SIS products
- make AI useful only when it is auditable, reviewable, and policy-bound
- let institutions own the data and evolve from lightweight local deployment toward fuller platform adoption

## Design direction

The product should keep these traits:

- minimal, task-first UI
- strong domain validation underneath the UI
- thin service boundaries instead of direct component-to-domain imports
- lightweight persistence first
- upgrade path to real APIs and real databases later

What to avoid:

- bloated “all of higher ed at once” surface area
- hidden automation with unclear decision ownership
- premature microservices or infrastructure sprawl
- database design that outruns the validated workflow model

## Lightweight architecture

Current architecture should evolve in this order:

1. `Domain layer`
   - admissions workflow rules
   - validation
   - readiness and queue scoring
   - immutable stage transitions
2. `Application service layer`
   - query methods
   - summary reads
   - guarded actions
   - stable result envelopes
3. `Repository layer`
   - in-memory repository for fast local iteration
   - JSON file repository for lightweight persistence and end-to-end flow validation
4. `API layer`
   - thin handlers that call the service layer
   - no duplicated workflow logic
5. `Database layer`
   - replace repository implementation only after the service boundary is stable

## Database strategy

Short term:

- use JSON-backed persistence for local workflows, demo environments, and end-to-end validation
- keep records human-readable and easy to inspect
- preserve audit entries and direct workflow state in one place

Medium term:

- move to a transactional database only when concurrent writes, multi-user coordination, and institution-scale history make JSON inadequate
- keep the same repository contract so the rest of the app does not care whether storage is JSON or SQL

The key principle is:

- do not design the database before the workflow contract is stable

## Implementation phases

### Phase 1: Admissions operating core

- validated admissions domain model
- minimal applicant and admissions surfaces
- application service layer
- JSON or in-memory persistence options
- end-to-end stage advancement tests

### Phase 2: Real UI workflow wiring

- connect screens to the service layer
- route-aware applicant and admissions surfaces
- editable task, checklist, and document workflows
- operator actions backed by guarded mutations

### Phase 3: API and persistence hardening

- add API handlers around the service layer
- introduce authentication and role boundaries
- choose durable database storage
- add migration and seed tooling

### Phase 4: Broader student lifecycle

- onboarding
- advising adjacency
- registrar and academic records
- coexistence integrations with incumbent SIS and ERP systems

## Enterprise parity without enterprise bloat

The parity goal should be functional, not cosmetic.

We win by being:

- easier for applicants and staff to use
- clearer about what blocks progress
- safer about workflow state and approvals
- easier to self-host, inspect, and extend

We do not need to win by:

- cloning every incumbent module immediately
- copying enterprise UX complexity
- building generic middleware before the product contract is proven

## Near-term execution priorities

- merge the route-aware UI branch if it stays consistent with the simplified product direction
- merge the application service boundary and JSON persistence support
- expand end-to-end tests around service plus persistence
- start wiring the UI to the service layer instead of directly to static domain data
- keep GitLab as canonical source control and use a mirror only when public distribution is needed
