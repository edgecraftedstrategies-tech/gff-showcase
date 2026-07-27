# Architecture

This expands the system overview in the root README. It describes the structure of the Galactic Farming Framework (GFF) at a level that's intelligible without DeFi background. No strategy parameters, addresses, or deployment details appear here.

## The shape of the problem

GFF runs automated decision pipelines that take consequential financial actions on live capital. The engineering challenge is not invoking a model — it is operating agents safely when they are sometimes wrong, under concurrency, with limited human attention per step. Almost every design choice below exists to make incorrect agent output **detectable, contained, and recoverable.**

## Control loops

Two loops run at different cadences.

**Continuous signal loop.** A Cloudflare Worker runs on a cron schedule and continuously computes the inputs the decision logic needs — market-regime classification, per-position lifecycle state, and freshness checks. This loop has no human in it; its outputs are written to the data store and consumed by the next loop.

**Review-gated decision loop.** On a fixed action-bar cadence, a fresh batch of computed instructions is produced and reviewed against the framework's deterministic checks before anything executes. This is the human gate: the system is deliberately not fully hands-off, because one class of work (parameter optimization) fails its safety preconditions and is held back from automation until it can be validated against ratified fixtures.

## Agent layer — four-team model

Agents are grouped into teams with strict ownership boundaries:

- **Planning / research** — frames hypotheses, decomposes work, produces specs and decision artifacts.
- **Execution** — implements code, tool definitions, and migrations.
- **Audit / compliance** — validates that changes match their specs and that locked policy isn't violated; routes findings.
- **Construction Orchestrator** — coordinates the others. It consumes a work-breakdown plan, tracks every task through its state machine, and dispatches each wave to the right team.

The boundary is enforced, not advisory: **no team writes another team's tables directly.** Cross-team work moves through an explicit handoff queue with a producer/consumer access list checked at the write layer. This is what keeps one agent's mistake from silently corrupting another's domain.

## Data layer

Three stores carry the load, all on Cloudflare D1 (SQLite at the edge, co-located with compute):

- **Audit log** — append-only, INSERT-only, enforced by database triggers. The immutable record of every decision and lifecycle event. Full replay capability.
- **Task queue** — the execution substrate. Idempotent enqueue, status-guarded dequeue, terminal complete. The error path records failures; it never deletes.
- **Position snapshots** — point-in-time state used by the lifecycle machines and by reporting.

## Decision logic

Two systems feed the decision loop and are kept strictly separate:

- A **market-regime classifier** that maps current conditions to a discrete state, which sizes exposure.
- **Per-position lifecycle state machines** — entry, in-range, out-of-range tracking, exit, and manual override — that govern individual positions.

The decision logic is gated by a **regression harness**: a suite of deterministic tests over synthetic fixtures that a change must pass before it can ship. This is the validation layer — the reason a wrong classification is caught in test rather than in production.

## Self-correction

Operational lessons are captured and fed back into agent behavior, so the system improves from its own run history rather than relying solely on up-front design. The audit log is what makes this honest: every claimed improvement can be checked against the immutable record of what actually happened.
