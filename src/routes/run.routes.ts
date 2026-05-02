import { Router } from "express";
import * as runController from "../controllers/run.controller";
import { authenticatePlayer } from "../middleware/auth.middleware";

const router = Router();

/**
 * Scope 3.1: RUN_COMPLETED
 * POST /api/runs
 */
router.post("/", authenticatePlayer, runController.recordRunResultHandler);

export default router;
