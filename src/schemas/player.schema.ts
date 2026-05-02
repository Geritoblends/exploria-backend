import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';
import { players } from '../schema';

export const insertPlayerSchema = createInsertSchema(players, {
  aulify_email: (schema) => schema.email().optional(),
  hours_played: (schema) => schema.min(0).optional(),
  gems_spent: (schema) => schema.min(0).optional(),
  coins_spent: (schema) => schema.min(0).optional(),
  current_gems: (schema) => schema.min(0).optional(),
  current_coins: (schema) => schema.min(0).optional(),
}).omit({
  player_id: true,
  registered_at: true,
  current_gems: true,
  current_coins: true,
  hours_played: true,
  gems_spent: true,
  coins_spent: true,
  session_token: true,
});

export const selectPlayerSchema = createSelectSchema(players);

export type Player = z.infer<typeof selectPlayerSchema>;
export type NewPlayer = z.infer<typeof insertPlayerSchema>;

// --- Update Aulify (1.2) ---
export const updateAulifySchema = z.object({
  aulify_email: z.string().email(),
  aulify_password: z.string().min(1),
});

export type UpdateAulify = z.infer<typeof updateAulifySchema>;
