import { z } from 'zod';

// --- Runs & Gameplay (3.1, 4.1, 8.1) ---
export const insertRunSchema = z.object({
  cave_id: z.number().int().positive(),
  score: z.number().int().min(0),
  gems_earned: z.number().int().min(0),
});

export const insertActivationSchema = z.object({
  superpower_id: z.number().int().positive(),
});

export const runResultSchema = z.object({
  run: insertRunSchema,
  activations: z.array(insertActivationSchema).optional(),
});

export type RunResult = z.infer<typeof runResultSchema>;
