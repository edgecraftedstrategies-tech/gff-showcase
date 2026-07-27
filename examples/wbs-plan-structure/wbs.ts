/**
 * WBS plan + task state machine.
 *
 * The novel pattern: agentic work is decomposed into a reviewable plan with
 * WAVE GATING. Lower waves must reach a terminal state before higher waves
 * dispatch, so a multi-step agent operation cannot partially execute, and the
 * state machine guarantees no task is silently lost between sessions.
 *
 * The transition table is the single source of truth for the validator — every
 * state change is checked against it.
 */

export type PlanState =
  | "proposed"
  | "active"
  | "blocked"
  | "awaiting_review"
  | "done"
  | "cancelled";

export type TaskState =
  | "proposed"
  | "ready"
  | "active"
  | "blocked"
  | "done"
  | "cancelled";

export type Readiness = "red" | "yellow" | "green";

export interface WbsTask {
  task_id: string;
  plan_id: string;
  wave: number; // execution wave; lower waves gate higher ones
  title: string;
  description?: string;
  state: TaskState;
  readiness: Readiness;
  gap_text?: string; // what blocks readiness, when not green
  created_ts: number;
}

export interface WbsPlan {
  plan_id: string;
  name: string;
  state: PlanState;
  created_ts: number;
  tasks: WbsTask[];
}

// Legal plan transitions — single source of truth for the validator.
export const PLAN_TRANSITIONS: Record<PlanState, PlanState[]> = {
  proposed: ["active", "cancelled"],
  active: ["blocked", "awaiting_review", "done", "cancelled"],
  blocked: ["active", "cancelled"],
  awaiting_review: ["active", "done", "cancelled"],
  done: [],
  cancelled: [],
};

export function canTransition(from: PlanState, to: PlanState): boolean {
  return PLAN_TRANSITIONS[from].includes(to);
}

// A wave is dispatchable only when every task in all lower waves is terminal.
export function waveReady(plan: WbsPlan, wave: number): boolean {
  return plan.tasks
    .filter((t) => t.wave < wave)
    .every((t) => t.state === "done" || t.state === "cancelled");
}
