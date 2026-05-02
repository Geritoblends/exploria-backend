import { Router } from "express";
import * as conversionController from "../controllers/conversion.controller";
import { authenticateAdmin } from "../middleware/auth.middleware";

const router = Router();

// Apply authenticateAdmin to all routes in this router
router.use(authenticateAdmin);

// 2.1: Aulify Conversion
router.get("/stats", conversionController.getConversionStats);
router.get("/trend", conversionController.getConversionTrend);
router.get("/aulicoin-burn-stats", conversionController.getAuliCoinBurnStats);
router.get("/aulicoin-burn-trend", conversionController.getAuliCoinBurnTrend);
router.get("/gem-economy-stats", conversionController.getGemEconomyStats);
router.get("/gem-source-trend", conversionController.getGemSourceTrend);
router.get("/gem-distribution", conversionController.getGemDistribution);

export default router;
