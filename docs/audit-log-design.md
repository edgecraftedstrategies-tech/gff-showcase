# Audit Log Design

Why the audit trail is append-only, and what that buys.

## The decision

Every consequential decision and lifecycle event is written to an **append-only** log: INSERT only, no UPDATE, no DELETE. This is enforced at the database layer with triggers (see `/examples/audit-log-append`), not by application convention — so no application bug, and no agent, can mutate the record.

## Why append-only over mutable state

**Correctness under concurrency.** Multiple agents act against the store concurrently. Mutable rows invite a class of bug where one writer's update races or overwrites another's. An append-only log has no update path, so that class of bug cannot occur.

**Replay.** Because the log is the full ordered history of what happened, system state at any past point can be reconstructed by replaying entries. This matters for debugging an agent decision after the fact: you can see exactly what was known and what was decided.

**Auditability.** Every capital decision has an immutable entry behind it, attributed to an actor (an agent id or the operator) and timestamped at insert. There is no "who changed this and when" ambiguity, because nothing is ever changed.

**A trustworthy substrate for self-correction.** The system feeds operational lessons back into its own behavior. That loop is only as honest as its record of what actually happened — an immutable log is what lets a claimed improvement be checked against reality rather than against a mutable, possibly-rewritten history.

## What an entry holds

An entry records the minimum needed to reconstruct and attribute an event: a unique id, an insert timestamp, the actor, the event type, an opaque reference to the subject, and a structured detail payload. The schema is in `/schemas/audit-entry.schema.json`.

## What is not logged

Strategy-specific event types and payload fields are omitted from this showcase. The *pattern* — append-only, DB-enforced, attributed, replayable — is the transferable part; the specific events encode live strategy and stay private.
