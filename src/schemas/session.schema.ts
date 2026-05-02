import { z } from 'zod';

// --- Audit Sessions (2.1) ---
export const insertSessionSchema = z.object({
  player_id: z.number().int().positive(),
});

export type NewSession = z.infer<typeof insertSessionSchema>;

// --- Session Heartbeat (2.2) ---
export const sessionHeartbeatSchema = z.object({
  audit_session_id: z.number().int().positive(),
});

export type SessionHeartbeat = z.infer<typeof sessionHeartbeatSchema>;
