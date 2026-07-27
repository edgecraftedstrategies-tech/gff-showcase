/**
 * Task-queue daemon pattern on Cloudflare D1.
 *
 * Decision (agent) is separated from execution (daemon). Producers enqueue
 * freely; idempotency is the queue's job. The status guard on dequeue prevents
 * a task from being claimed twice when agent runs overlap.
 *
 * Redacted: `task_type` is a placeholder — production constants encode strategy.
 */

// ---- D1 schema ----
export const TASK_QUEUE_DDL = `
CREATE TABLE IF NOT EXISTS task_queue (
  task_id          TEXT PRIMARY KEY,
  task_type        TEXT NOT NULL,          -- placeholder
  status           TEXT NOT NULL,          -- queued | running | done | error
  idempotency_key  TEXT UNIQUE,
  payload          TEXT NOT NULL,          -- JSON
  error            TEXT,
  created_ts       INTEGER NOT NULL,
  updated_ts       INTEGER NOT NULL
);
`;

interface DB {
  first<T>(sql: string, params?: unknown[]): Promise<T | null>;
  run(sql: string, params?: unknown[]): Promise<void>;
}

interface Task {
  task_id: string;
  task_type: string;
  payload: unknown;
  idempotency_key: string;
}

/** enqueue — dedups on idempotency_key, so it is safe to call repeatedly. */
export async function enqueue(db: DB, t: Task): Promise<{ task_id: string; deduped: boolean }> {
  const existing = await db.first<{ task_id: string }>(
    `SELECT task_id FROM task_queue WHERE idempotency_key = ?`,
    [t.idempotency_key]
  );
  if (existing) return { task_id: existing.task_id, deduped: true };

  const now = Date.now();
  await db.run(
    `INSERT INTO task_queue
       (task_id, task_type, status, idempotency_key, payload, created_ts, updated_ts)
     VALUES (?, ?, 'queued', ?, ?, ?, ?)`,
    [t.task_id, t.task_type, t.idempotency_key, JSON.stringify(t.payload), now, now]
  );
  return { task_id: t.task_id, deduped: false };
}

/** dequeue — atomically claims the oldest queued task; status guard blocks double-claim. */
export async function dequeue(db: DB): Promise<{ task_id: string; payload: unknown } | null> {
  const row = await db.first<{ task_id: string; payload: string }>(
    `UPDATE task_queue
        SET status = 'running', updated_ts = ?
      WHERE task_id = (
        SELECT task_id FROM task_queue
         WHERE status = 'queued'
         ORDER BY created_ts
         LIMIT 1
      )
      RETURNING task_id, payload`,
    [Date.now()]
  );
  return row ? { task_id: row.task_id, payload: JSON.parse(row.payload) } : null;
}

/** complete — terminal transition. The error path records the failure; it never deletes. */
export async function complete(db: DB, task_id: string, error?: string): Promise<void> {
  await db.run(
    `UPDATE task_queue SET status = ?, error = ?, updated_ts = ? WHERE task_id = ?`,
    [error ? "error" : "done", error ?? null, Date.now(), task_id]
  );
}
