/**
 * Append-only audit log.
 *
 * INSERT only — UPDATE and DELETE are blocked at the database layer, not by
 * convention. Correctness under concurrent agent calls comes from never
 * mutating: the log is the immutable record of what happened, and it replays.
 *
 * Redacted: strategy-specific event types and detail fields are omitted.
 */

export const AUDIT_DDL = `
CREATE TABLE IF NOT EXISTS audit_log (
  entry_id     TEXT PRIMARY KEY,
  ts           INTEGER NOT NULL,
  actor        TEXT NOT NULL,        -- agent id or 'operator'
  event_type   TEXT NOT NULL,        -- sanitized
  subject_ref  TEXT,
  detail       TEXT                  -- JSON
);

-- Enforce append-only at the DB layer. These triggers make mutation impossible,
-- so no application bug can corrupt the trail.
CREATE TRIGGER IF NOT EXISTS block_update_audit
BEFORE UPDATE ON audit_log
BEGIN SELECT RAISE(ABORT, 'append-only table'); END;

CREATE TRIGGER IF NOT EXISTS block_delete_audit
BEFORE DELETE ON audit_log
BEGIN SELECT RAISE(ABORT, 'append-only table'); END;
`;

interface DB {
  run(sql: string, params?: unknown[]): Promise<void>;
}

export async function appendAudit(
  db: DB,
  e: {
    entry_id: string;
    actor: string;
    event_type: string;
    subject_ref?: string;
    detail?: unknown;
  }
): Promise<void> {
  await db.run(
    `INSERT INTO audit_log (entry_id, ts, actor, event_type, subject_ref, detail)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      e.entry_id,
      Date.now(),
      e.actor,
      e.event_type,
      e.subject_ref ?? null,
      e.detail ? JSON.stringify(e.detail) : null,
    ]
  );
}

// There is no updateAudit() and no deleteAudit() — by design.
// The triggers above reject both at the database, regardless of caller.
