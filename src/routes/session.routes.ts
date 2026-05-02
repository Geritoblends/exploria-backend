import { Router } from "express";
import * as sessionController from "../controllers/session.controller";
import { authenticatePlayer } from "../middleware/auth.middleware";

const router = Router();

/**
 * Scope 2.1: SESSION_START
 * POST /api/sessions
 */
router.post("/", authenticatePlayer, sessionController.startSessionHandler);

/**
 * Scope 2.2: SESSION_HEARTBEAT
 * PATCH /api/sessions/:id/heartbeat
 */
router.patch("/:id/heartbeat", authenticatePlayer, sessionController.sessionHeartbeatHandler);

export default router;
