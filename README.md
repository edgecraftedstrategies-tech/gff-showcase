# Galactic Farming Framework — Engineering Showcase

> Sanitized architecture and code patterns from a production multi-agent system.
> The live system runs on real capital; the production repository is private to protect
> live strategy, wallet, and position data. This repo stands completely alone.

---

A production multi-agent system that executes consequential financial decisions with a full append-only audit trail, idempotent execution, and a **validation layer that catches incorrect agent output before it acts on capital.** Solo-designed, -built, and -operated.

---

## What it does

The Galactic Farming Framework (GFF) runs automated decision pipelines for concentrated-liquidity position management across **5 EVM chains and Solana**. A **Construction Orchestrator** coordinates a set of specialized agent teams that act through a typed tool interface of **80+ MCP tools** backed by Cloudflare Workers and D1. A market-regime classifier and per-position lifecycle state machines drive entry and exit decisions; every decision is recorded immutably and gated by a deterministic regression suite before it can change behavior.

The hard problem here is not "call an LLM." It is **operating agents safely when they are wrong** — under real capital, concurrent execution, and no human in the loop for every step. Most of the engineering below exists to make incorrect agent output detectable, contained, and recoverable.

## Architecture

```mermaid
flowchart TD
    Op[Operator] --> CO[Construction Orchestrator]
    CO --> AL[Agent Layer<br/>planning · execution · audit teams]
    AL --> MCP[MCP Tool Layer<br/>80+ typed tools]
    MCP --> CW[Cloudflare Workers + D1]
    CW --> AUD[(Audit Log<br/>append-only)]
    CW --> TQ[(Task Queue<br/>daemon · idempotent)]
    CW --> PS[(Position Snapshots)]
    REG[Regression Harness<br/>16 deterministic tests] -. gates .-> AL
    AL -. lessons .-> SC[Self-Correction Loop]
    SC -. behavior update .-> AL
```

- **Construction Orchestrator** — owns plan-level state; decomposes multi-step work into a reviewable plan with a state machine and dispatches it to the right team.
- **Agent layer** — a four-team model: a planning/research layer, a code-execution layer, an audit/compliance layer, and the orchestrator that coordinates them. Each team has a strict table-ownership boundary; cross-team writes go through an explicit handoff queue, not direct mutation.
- **MCP tool layer** — every action an agent can take is a typed tool with a schema contract. Tools are independently stubbable, which is what makes the system testable.
- **Cloudflare Workers + D1** — serverless edge compute co-located with the data store. The D1 store holds three things that matter: an append-only audit log, an idempotent task queue, and position snapshots.

## Key engineering properties

These are the hiring signals — written as engineering facts, not marketing.

- **A validation layer that catches wrong agent output.** 16 deterministic regression tests run against synthetic fixtures and gate the core decision logic; a self-correction loop captures operational lessons and feeds them back into agent behavior. This is the property that turns "an agent decided X" into "an agent decided X *and the system can tell whether X was correct.*"
- **80+ MCP tools** on Cloudflare Workers + D1 — a single typed interface the agents compose against, rather than ad-hoc API calls scattered through the codebase.
- **Append-only audit logging** — every decision and lifecycle event is immutably recorded (enforced at the database layer with insert-only triggers). Full replay capability; no mutation bugs; an auditable record behind every consequential action.
- **Idempotent execution** via a task-queue daemon (enqueue → dequeue → complete) with collision detection. Decision (agent) is separated from execution (daemon), so an agent can re-enqueue freely and deduplication is the queue's job.
- **WBS work planning with wave gating** — multi-step agent operations are decomposed into a reviewable plan with a state machine (`proposed → active → done / blocked`). Wave gating prevents partial execution, and the state machine guarantees no step is silently lost between sessions.
- **Position lifecycle state machines** — entry, in-range, out-of-range tracking, exit, and manual operator override, modeled explicitly per position.
- **Live across 5 EVM chains + Solana** on five AMM protocols, under real reliability constraints.

## Tech stack

```
Language:     TypeScript (production)
Runtime:      Cloudflare Workers (serverless edge)
Database:     Cloudflare D1 (SQLite at edge — audit store, task queue, position snapshots)
Protocol:     MCP (Model Context Protocol) — typed tool interface layer
Chains:       BSC, Ethereum, Base, Arbitrum, Avalanche C-chain, Solana
Protocols:    PancakeSwap V3, Uniswap V3, Aerodrome V3, Raydium, Orca
```

## Design decisions and tradeoffs

Each choice below is a "why this, not that" — the part of the system that's actually opinionated.

| Decision | Rationale |
|---|---|
| **Append-only audit log vs. mutable state** | Correctness under concurrent agent calls. Full replay capability, no class of mutation bug, and an immutable trail behind every capital decision. Mutation is the enemy of auditability. |
| **A validation/eval layer over raw agent output** | Agents are probabilistic; capital decisions are not allowed to be. Deterministic regression tests against synthetic fixtures plus a self-correction loop make incorrect output detectable and recoverable instead of silent. |
| **MCP tool layer vs. direct API calls** | The tool schema is a *contract*, not an implementation. Agent-agnostic, composable, and testable — each tool can be stubbed independently, which is what makes the regression harness possible at all. |
| **Task-queue daemon vs. direct agent execution** | Idempotency and retry safety. Separating the decision (agent) from the execution (daemon) gives collision avoidance when agent runs overlap, and lets the same intent be enqueued repeatedly without double-acting. |
| **WBS task planning for agent work** | Makes multi-step agent operations human-reviewable before they run. Wave gating prevents partial execution; the state machine ensures no task is lost between sessions. |
| **Cloudflare Workers + D1 vs. a traditional server** | No infra to manage; per-request billing fits an intermittent agent workload; D1 co-located with compute removes the round-trip to an external database. |

## Scope

This repository contains **sanitized architecture documentation and code-pattern examples** from the Galactic Farming Framework. The live system operates on real capital; the production repository is private to protect live strategy, wallet, and position data. Nothing here depends on the production repo, and nothing here exposes a strategy parameter, address, deployment URL, or capital figure.

## Contact

- GitHub org: `github.com/edgecraftedstrategies-tech`
