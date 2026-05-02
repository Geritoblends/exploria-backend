import { eq } from "drizzle-orm";
import { db } from "../db";
import { players } from "../schema";
import { insertPlayerSchema, updateAulifySchema, type NewPlayer, type UpdateAulify } from "../schemas";

/**
 * Creates a new player record.
 * Generates a unique session_token for the client to store in playerPrefs.
 */
export async function createPlayer(data: NewPlayer) {
  // Validate data with Zod
  const validated = insertPlayerSchema.parse(data);
  const sessionToken = crypto.randomUUID();

  const result = await db.insert(players).values({
    ...validated,
    session_token: sessionToken,
    registered_at: new Date(),
    current_gems: 0,
    current_coins: 0,
    hours_played: 0,
    gems_spent: 0,
    coins_spent: 0,
  });

  return { 
    id: result[0].insertId,
    ...validated,
    session_token: sessionToken,
    current_gems: 0,
    current_coins: 0
  };
}

/**
 * Updates the Aulify email for an existing player (Scope 1.2).
 */
export async function updatePlayerAulify(playerId: number, data: UpdateAulify) {
  // Validate data
  const validated = updateAulifySchema.parse(data);

  await db.update(players)
    .set({ 
      aulify_email: validated.aulify_email,
      aulify_password: validated.aulify_password 
    })
    .where(eq(players.player_id, playerId));

  return { 
    player_id: playerId,
    aulify_email: validated.aulify_email 
  };
}

/**
 * Retrieves a player by ID.
 */
export async function getPlayerById(playerId: number) {
  const result = await db.select().from(players).where(eq(players.player_id, playerId));
  return result[0];
}

/**
 * Retrieves a player by session token.
 */
export async function getPlayerBySessionToken(sessionToken: string) {
  const result = await db.select().from(players).where(eq(players.session_token, sessionToken));
  return result[0];
}

/**
 * Retrieves the last sticker obtained by the player from Aulify.
 */
export async function getLastSticker(playerId: number) {
  // 1. Get player aulify credentials
  const [player] = await db
    .select({
      aulify_email: players.aulify_email,
      aulify_password: players.aulify_password,
    })
    .from(players)
    .where(eq(players.player_id, playerId));

  if (!player) {
    throw new Error("Player not found");
  }

  if (!player.aulify_email || !player.aulify_password) {
    throw new Error("Player hasn't logged in (/me/aulify)");
  }

  // 2. Aulify Login
  const loginResponse = await fetch("https://www.aulify.mx/v2/aulifyLogin", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Api-Key": process.env.AULIFY_API_KEY || "",
    },
    body: JSON.stringify({
      email: player.aulify_email,
      password: player.aulify_password,
    }),
  });

  const loginData: any = await loginResponse.json().catch(() => ({}));

  if (!loginResponse.ok) {
    throw new Error(
      `Failed to login to Aulify: ${loginData.error || loginResponse.statusText}`
    );
  }

  const token = loginData.token;

  if (!token) {
    throw new Error("No token returned from Aulify login");
  }

  // 3. Get Last Sticker
  const stickerResponse = await fetch("https://www.aulify.mx/v2/getLastSticker", {
    method: "GET",
    headers: {
      "X-Api-Key": process.env.AULIFY_API_KEY || "",
      Authorization: `Bearer ${token}`,
    },
  });

  if (!stickerResponse.ok) {
    const errorData = await stickerResponse.json().catch(() => ({}));
    throw new Error(`Failed to get last sticker from Aulify: ${errorData.error || stickerResponse.statusText}`);
  }

  return await stickerResponse.json();
}
