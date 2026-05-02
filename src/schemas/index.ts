import { z } from 'zod';

export * from './player.schema';
export * from './session.schema';
export * from './run.schema';
export * from './economy.schema';

// Success Response Helper
export const successResponseSchema = z.object({
  success: z.boolean(),
  data: z.any().optional(),
  message: z.string().optional(),
});
