import { Router } from "express";
import * as playerController from "../controllers/player.controller";
import { authenticatePlayer } from "../middleware/auth.middleware";

const router = Router();

/**
 * Scope 1.1: PLAYER_CREATE
 * POST /api/players
 * Note: While this creates a player, it's the first step before 
 * full authentication is established.
 */
router.post("/", playerController.createPlayerHandler);
router.get("/me", authenticatePlayer, playerController.getCurrentPlayerHandler);

/**
 * Scope 1.2: PLAYER_UPDATE_AULIFY
 * PATCH /api/players/me/aulify
 */
router.patch("/me/aulify", authenticatePlayer, playerController.updatePlayerAulifyHandler);
router.get("/me/last-sticker", authenticatePlayer, playerController.getLastStickerHandler);

export default router;
