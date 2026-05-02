import { Router } from "express";
import * as playerActivityController from "../controllers/player-activity.controller";
import { authenticateAdmin } from "../middleware/auth.middleware";

const router = Router();

// Apply authenticateAdmin to all routes in this router
router.use(authenticateAdmin);

// 1.1: Active Users
router.get("/kpis", playerActivityController.getKPIs);
router.get("/trend", playerActivityController.getTrend);
router.get("/retention", playerActivityController.getRetention);
router.get("/top-players", playerActivityController.getTopPlayers);
router.get("/average-time", playerActivityController.getAverageTime);
router.get("/historical-usage", playerActivityController.getHistoricalUsage);
router.get("/session-durations", playerActivityController.getSessionDurations);
router.get("/session-duration-kpis", playerActivityController.getSessionDurationKPIs);
router.get("/session-frequency-stats", playerActivityController.getSessionFrequencyStats);
router.get("/session-frequency-trend", playerActivityController.getSessionFrequencyTrend);
router.get("/session-frequency-distribution", playerActivityController.getSessionFrequencyDistribution);

export default router;
