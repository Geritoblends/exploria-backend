import { db } from "../db";
import { runs, gemTransactions, superPowerActivations, players } from "../schema";
import { eq, sql } from "drizzle-orm";
import { type RunResult } from "../schemas";

/**
 * Records a full run result bundle (Scopes 3.1, 4.1, 8.1).
 * Uses a transaction to ensure atomic updates across Runs, GemTransactions, and Activations.
 */
export async function recordRunResult(playerId: number, data: RunResult) {
  return await db.transaction(async (tx) => {
    // 1. Record the core Run stats
    const [runInsertResult] = await tx.insert(runs).values({
      player_id: playerId,
      cave_id: data.run.cave_id,
      score: data.run.score,
      gems_earned: data.run.gems_earned,
      completed_at: new Date(),
    });
    
    const runId = runInsertResult.insertId;

    // 2. Audit the economy (GemTransaction)
    if (data.run.gems_earned > 0) {
      await tx.insert(gemTransactions).values({
        player_id: playerId,
        amount: data.run.gems_earned,
        type: "earned", // From gameplay
        created_at: new Date(),
      });

      // Update the player's balance directly
      await tx.update(players)
        .set({ current_gems: sql`${players.current_gems} + ${data.run.gems_earned}` })
        .where(eq(players.player_id, playerId));
    }

    // 3. Record SuperPower Activations (if any)
    if (data.activations && data.activations.length > 0) {
      const activationsToInsert = data.activations.map(act => ({
        player_id: playerId,
        superpower_id: act.superpower_id,
        run_id: runId,
        activated_at: new Date(),
      }));
      
      await tx.insert(superPowerActivations).values(activationsToInsert);
    }

    return {
      run_id: runId,
      player_id: playerId,
      gems_earned: data.run.gems_earned,
      score: data.run.score,
      activations_count: data.activations?.length || 0,
    };
  });
}
