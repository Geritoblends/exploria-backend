import { eq, and } from "drizzle-orm";
import { db } from "../db";
import { auditSessions } from "../schema";
import { type NewSession, type SessionHeartbeat } from "../schemas";

/**
 * Starts a new session for a player (Scope 2.1).
 */
export async function startSession(data: NewSession) {
  const result = await db.insert(auditSessions).values({
    player_id: data.player_id,
    started_at: new Date(),
    last_updated_at: new Date(),
  });

  return {
    audit_session_id: result[0].insertId,
    player_id: data.player_id,
    started_at: new Date(),
  };
}

/**
 * Updates the last_updated_at for a session (Scope 2.2).
 * Logic: Ensures the session belongs to the player before updating.
 */
export async function updateSessionHeartbeat(playerId: number, sessionId: number) {
  const now = new Date();
  
  const result = await db.update(auditSessions)
    .set({ last_updated_at: now })
    .where(
      and(
        eq(auditSessions.audit_session_id, sessionId),
        eq(auditSessions.player_id, playerId)
      )
    );

  if (result[0].affectedRows === 0) {
    throw new Error("Session not found or unauthorized");
  }

  return {
    audit_session_id: sessionId,
    last_updated_at: now,
  };
}
