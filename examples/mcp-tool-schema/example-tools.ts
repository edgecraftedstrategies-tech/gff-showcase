/**
 * Sanitized MCP tool definitions: one read tool, one action tool.
 *
 * The schema IS the contract. Agents compose against these definitions, not
 * against implementation details, which is what keeps the system testable —
 * every tool can be stubbed independently.
 *
 * Redacted: no worker URLs, no database IDs, no secret headers, no strategy
 * parameter values. `task_type` and bucket labels are placeholders.
 */

// ---------- Read tool: no side effects ----------

export const getRegime = {
  name: "get_regime",
  description: "Return the current market-regime classification for a tracked pair.",
  category: "read" as const,
  inputSchema: {
    type: "object",
    required: ["pair"],
    properties: {
      pair: { type: "string" },
    },
  },
  idempotent: true,
};

/** Output contract — what callers can rely on. */
export interface RegimeResult {
  pair: string;
  bucket: string;        // sanitized: label only, threshold values are not exposed
  computed_ts: number;   // unix ms
  stale: boolean;        // true if the upstream data is older than the freshness window
}

// ---------- Action tool: enqueues execution, idempotent ----------

export const enqueueTask = {
  name: "enqueue_task",
  description: "Enqueue a unit of work for the execution daemon.",
  category: "action" as const,
  inputSchema: {
    type: "object",
    required: ["task_type", "payload"],
    properties: {
      task_type: { type: "string" },          // placeholder — production types encode strategy
      payload: { type: "object" },
      idempotency_key: { type: "string" },     // dedup key; makes retries safe
    },
  },
  idempotent: true,
};

/** Output contract. */
export interface EnqueueResult {
  task_id: string;
  deduped: boolean;   // true if an identical task already existed
}
