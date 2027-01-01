import type Database from 'better-sqlite3';

export interface AuditEntry {
  userId?: number | null;
  userName: string;
  action: string;
  entityType: string;
  entityId?: string | number | null;
  details?: Record<string, unknown> | null;
}

export function logAudit(db: Database.Database, entry: AuditEntry): void {
  db.prepare(`
    INSERT INTO audit_logs (user_id, user_name, action, entity_type, entity_id, details)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    entry.userId ?? null,
    entry.userName,
    entry.action,
    entry.entityType,
    entry.entityId != null ? String(entry.entityId) : null,
    entry.details ? JSON.stringify(entry.details) : null
  );
}
