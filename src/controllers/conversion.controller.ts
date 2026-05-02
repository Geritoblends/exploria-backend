import type { Request, Response } from "express";
import * as conversionService from "../services/conversion.service";

export async function getConversionStats(req: Request, res: Response) {
	try {
		const period = (req.query.period as string) || "month";
		const stats = await conversionService.getAulifyConversionStats(period);
		res.json(stats);
	} catch (error) {
		console.error("Error in getConversionStats:", error);
		res.status(500).json({ error: "Internal server error" });
	}
}

export async function getConversionTrend(req: Request, res: Response) {
	try {
		const period = (req.query.period as string) || "month";
		const trend = await conversionService.getAulifyConversionTrend(period);
		res.json(trend);
	} catch (error) {
		console.error("Error in getConversionTrend:", error);
		res.status(500).json({ error: "Internal server error" });
	}
}

export async function getAuliCoinBurnStats(req: Request, res: Response) {
	try {
		const period = (req.query.period as string) || "month";
		const stats = await conversionService.getAuliCoinBurnStats(period);
		res.json(stats);
	} catch (error) {
		console.error("Error in getAuliCoinBurnStats:", error);
		res.status(500).json({ error: "Internal server error" });
	}
}

export async function getAuliCoinBurnTrend(req: Request, res: Response) {
	try {
		const period = (req.query.period as string) || "month";
		const trend = await conversionService.getAuliCoinBurnTrend(period);
		res.json(trend);
	} catch (error) {
		console.error("Error in getAuliCoinBurnTrend:", error);
		res.status(500).json({ error: "Internal server error" });
	}
}

export async function getGemEconomyStats(req: Request, res: Response) {
	try {
		const period = (req.query.period as string) || "month";
		const stats = await conversionService.getGemEconomyStats(period);
		res.json(stats);
	} catch (error) {
		console.error("Error in getGemEconomyStats:", error);
		res.status(500).json({ error: "Internal server error" });
	}
}

export async function getGemSourceTrend(req: Request, res: Response) {
	try {
		const period = (req.query.period as string) || "month";
		const trend = await conversionService.getGemSourceTrend(period);
		res.json(trend);
	} catch (error) {
		console.error("Error in getGemSourceTrend:", error);
		res.status(500).json({ error: "Internal server error" });
	}
}

export async function getGemDistribution(req: Request, res: Response) {
	try {
		const period = (req.query.period as string) || "month";
		const stats = await conversionService.getGemDistribution(period);
		res.json(stats);
	} catch (error) {
		console.error("Error in getGemDistribution:", error);
		res.status(500).json({ error: "Internal server error" });
	}
}
