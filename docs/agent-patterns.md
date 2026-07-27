# Agent Patterns

The orchestration patterns that make the system testable and safe. Each is illustrated by a minimal example under `/examples`.

## 1. The MCP tool layer as a contract

Every action an agent can take is a typed tool with a schema. The schema is a *contract*, not an implementation:

- **Agent-agnostic** — any agent (or a test) can call a tool the same way.
- **Composable** — tools combine without knowing each other's internals.
- **Testable** — each tool can be stubbed independently, which is the precondition for the regression harness existing at all.

Tools are categorized by effect: `read` (no side effects), `write` (mutates state), `action` (enqueues work for the daemon). The category tells a reviewer at a glance what a tool can do. See `/examples/mcp-tool-schema`.

## 2. Idempotent task queue

Decision and execution are separated. Agents decide and enqueue; a daemon executes. This split buys three properties:

- **Idempotency** — enqueue dedups on an idempotency key, so an agent can re-enqueue the same intent without double-acting.
- **Retry safety** — a failed task records its error and stays inspectable; nothing is deleted on failure.
- **Collision avoidance** — a status-guarded dequeue ensures a task is claimed once even when agent runs overlap.

The agent never has to reason about whether it already did something — that's the queue's job. See `/examples/task-queue-worker`.

## 3. Validation before behavior change

The system treats agent output as probabilistic and capital decisions as not allowed to be. Two mechanisms close that gap:

- **Regression harness** — deterministic tests over synthetic fixtures gate the decision logic. A change that breaks an expected classification fails the suite and never ships. See `/examples/regression-harness`.
- **Self-correction loop** — operational lessons are captured and fed back into agent behavior, with the append-only audit log as the ground truth that keeps the loop honest.

Together these are the "knows when the agent is wrong" property: incorrect output is caught in test or contained by the audit trail, rather than acting silently.

## 4. Wave-gated work planning

Multi-step agent operations are decomposed into a work-breakdown plan whose tasks carry a `wave` number and a `readiness` traffic-light. A wave only dispatches once every task in all lower waves is terminal, so an operation can't partially execute, and the state machine ensures no task is lost between sessions. The transition table is the single source of truth for the validator. See `/examples/wbs-plan-structure`.
