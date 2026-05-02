import type { Request, Response } from "express";
import * as popularityService from "../services/popularity.service";

export async function getPetEconomyStats(req: Request, res: Response) {
	try {
		const period = (req.query.period as string) || "month";
		const stats = await popularityService.getPetEconomyStats(period);
		res.json(stats);
	} catch (error) {
		console.error("Error in getPetEconomyStats:", error);
		res.status(500).json({ error: "Internal server error" });
	}
}

export async function getSuperPowerEconomyStats(req: Request, res: Response) {
	try {
		const period = (req.query.period as string) || "month";
		const stats = await popularityService.getSuperPowerEconomyStats(period);
		res.json(stats);
	} catch (error) {
		console.error("Error in getSuperPowerEconomyStats:", error);
		res.status(500).json({ error: "Internal server error" });
	}
}

export async function getCaveEconomyStats(req: Request, res: Response) {
	try {
		const period = (req.query.period as string) || "month";
		const stats = await popularityService.getCaveEconomyStats(period);
		res.json(stats);
	} catch (error) {
		console.error("Error in getCaveEconomyStats:", error);
		res.status(500).json({ error: "Internal server error" });
	}
}
