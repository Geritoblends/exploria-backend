import type { Request, Response } from "express";
import * as playerActivityService from "../services/player-activity.service";

export async function getKPIs(_req: Request, res: Response) {
	try {
		const kpis = await playerActivityService.getActiveUsersKPIs();
		res.json(kpis);
	} catch (error) {
		console.error("Error in getKPIs:", error);
		res.status(500).json({ error: "Internal server error" });
	}
}

export async function getTrend(req: Request, res: Response) {
	try {
		const period = (req.query.period as string) || "month";
		const trend = await playerActivityService.getActiveUsersTrend(period);
		res.json(trend);
	} catch (error) {
		console.error("Error in getTrend:", error);
		res.status(500).json({ error: "Internal server error" });
	}
}

export async function getRetention(req: Request, res: Response) {
	try {
		const period = (req.query.period as string) || "month";
		const trend = await playerActivityService.getRetentionTrend(period);
		res.json(trend);
	} catch (error) {
		console.error("Error in getRetention:", error);
		res.status(500).json({ error: "Internal server error" });
	}
}

export async function getTopPlayers(req: Request, res: Response) {
	try {
		const n = parseInt(req.query.n as string) || 10;
		const period = (req.query.period as string) || "month";
		const players = await playerActivityService.getTopPlayers(n, period);
		res.json(players);
	} catch (error) {
		console.error("Error in getTopPlayers:", error);
		res.status(500).json({ error: "Internal server error" });
	}
}

export async function getAverageTime(req: Request, res: Response) {
	try {
		const period = (req.query.period as string) || "month";
		const avgTime = await playerActivityService.getAverageTotalTime(period);
		res.json(avgTime);
	} catch (error) {
		console.error("Error in getAverageTime:", error);
		res.status(500).json({ error: "Internal server error" });
	}
}

export async function getHistoricalUsage(req: Request, res: Response) {
	try {
		const period = (req.query.period as string) || "month";
		const usage = await playerActivityService.getHistoricalUsage(period);
		res.json(usage);
	} catch (error) {
		console.error("Error in getHistoricalUsage:", error);
		res.status(500).json({ error: "Internal server error" });
	}
}

export async function getSessionDurationKPIs(req: Request, res: Response) {
	try {
		const period = (req.query.period as string) || "month";
		const kpis = await playerActivityService.getSessionDurationKPIs(period);
		res.json(kpis);
	} catch (error) {
		console.error("Error in getSessionDurationKPIs:", error);
		res.status(500).json({ error: "Internal server error" });
	}
}

export async function getSessionDurations(req: Request, res: Response) {
	try {
		const period = (req.query.period as string) || "month";
		const distributions = await playerActivityService.getSessionDurationDistribution(period);
		res.json(distributions);
	} catch (error) {
		console.error("Error in getSessionDurations:", error);
		res.status(500).json({ error: "Internal server error" });
	}
}

export async function getSessionFrequencyStats(req: Request, res: Response) {
	try {
		const period = (req.query.period as string) || "month";
		const stats = await playerActivityService.getSessionFrequencyStats(period);
		res.json(stats);
	} catch (error) {
		console.error("Error in getSessionFrequencyStats:", error);
		res.status(500).json({ error: "Internal server error" });
	}
}

export async function getSessionFrequencyTrend(req: Request, res: Response) {
	try {
		const period = (req.query.period as string) || "month";
		const trend = await playerActivityService.getSessionFrequencyTrend(period);
		res.json(trend);
	} catch (error) {
		console.error("Error in getSessionFrequencyTrend:", error);
		res.status(500).json({ error: "Internal server error" });
	}
}

export async function getSessionFrequencyDistribution(req: Request, res: Response) {
	try {
		const period = (req.query.period as string) || "month";
		const distribution = await playerActivityService.getSessionFrequencyDistribution(period);
		res.json(distribution);
	} catch (error) {
		console.error("Error in getSessionFrequencyDistribution:", error);
		res.status(500).json({ error: "Internal server error" });
	}
}
