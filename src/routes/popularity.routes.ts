import { Router } from "express";
import * as popularityController from "../controllers/popularity.controller";
import { authenticateAdmin } from "../middleware/auth.middleware";

const router = Router();

// Apply authenticateAdmin to all routes in this router
router.use(authenticateAdmin);

router.get("/pets", popularityController.getPetEconomyStats);
router.get("/superpowers", popularityController.getSuperPowerEconomyStats);
router.get("/caves", popularityController.getCaveEconomyStats);

export default router;
