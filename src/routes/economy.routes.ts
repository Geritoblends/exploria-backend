import { Router } from "express";
import * as economyController from "../controllers/economy.controller";
import { authenticatePlayer } from "../middleware/auth.middleware";

const router = Router();

/**
 * Scope 5.1: PET_PURCHASED
 * POST /api/economy/purchases/pet
 */
router.post("/purchases/pet", authenticatePlayer, economyController.purchasePetHandler);

/**
 * Scope 6.1: SUPERPOWER_PURCHASED
 * POST /api/economy/purchases/superpower
 */
router.post("/purchases/superpower", authenticatePlayer, economyController.purchaseSuperPowerHandler);

/**
 * Scope 7.1: COINS_SPENT
 * POST /api/economy/spend
 */
router.post("/spend", authenticatePlayer, economyController.spendCoinsHandler);

/**
 * Scope 8.2: GEMS_SPENT
 * POST /api/economy/spend-gems
 */
router.post("/spend-gems", authenticatePlayer, economyController.spendGemsHandler);

/**
 * Scope 9.1: REVIVE
 * POST /api/economy/revive
 */
router.post("/revive", authenticatePlayer, economyController.reviveHandler);

/**
 * Scope 8.3: GEMS_EXCHANGED
 * POST /api/economy/exchange
 */
router.post("/exchange", authenticatePlayer, economyController.exchangeHandler);

export default router;
