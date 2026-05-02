import { z } from 'zod';

// --- Transactions (7.x, 8.x) ---
export const insertGemTransactionSchema = z.object({
  player_id: z.number().int().positive(),
  amount: z.number().int(),
  type: z.enum(['earned', 'spent', 'exchange']),
});

export const insertCoinTransactionSchema = z.object({
  player_id: z.number().int().positive(),
  amount: z.number().int(),
  type: z.enum(['spend', 'reward', 'purchase']),
});

export type NewGemTransaction = z.infer<typeof insertGemTransactionSchema>;
export type NewCoinTransaction = z.infer<typeof insertCoinTransactionSchema>;

// --- Purchases (5.1, 6.1) ---
export const purchasePetSchema = z.object({
  pet_id: z.number().int().positive(),
});

export const purchaseSuperPowerSchema = z.object({
  superpower_id: z.number().int().positive(),
});

export type PurchasePet = z.infer<typeof purchasePetSchema>;
export type PurchaseSuperPower = z.infer<typeof purchaseSuperPowerSchema>;

// --- Spending (7.1, 8.2) ---
export const spendCoinsSchema = z.object({
  amount: z.number().int().positive(),
  reason: z.enum(['revive', 'exchange', 'item_purchase', 'other']),
});

export type SpendCoins = z.infer<typeof spendCoinsSchema>;

// --- Spending (7.1, 8.2) ---
export const spendGemsSchema = z.object({
  amount: z.number().int().positive(),
});

export type SpendGems = z.infer<typeof spendGemsSchema>;

// --- Revive (9.1) ---
export const reviveSchema = z.object({
  amount: z.number().int().positive(),
});

export type Revive = z.infer<typeof reviveSchema>;

// --- Exchange (8.3: Coins to Gems) ---
export const exchangeSchema = z.object({
  amount: z.number().int().positive(), // The amount of AuliCoins to exchange for Gems
});

export type Exchange = z.infer<typeof exchangeSchema>;
