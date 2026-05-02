import { db } from "../db";
import { auditSessions, players } from "../schema";
import { countDistinct, sql, and, gte, lt } from "drizzle-orm";

/**
 * Helper to calculate active users in a specific date range.
 */
async function getUniqueActiveCount(start: Date, end: Date): Promise<number> {
	const result = await db
		.select({ value: countDistinct(auditSessions.player_id) })
		.from(auditSessions)
		.where(and(gte(auditSessions.started_at, start), lt(auditSessions.started_at, end)));
	
	return Number(result[0]?.value ?? 0);
}

/**
 * Returns Active Users KPIs (WAU, MAU, YAU) with trends.
 */
export async function getActiveUsersKPIs() {
	const now = new Date();
	const dayMs = 24 * 60 * 60 * 1000;

	const wau = await getUniqueActiveCount(new Date(now.getTime() - 7 * dayMs), now);
	const prevWau = await getUniqueActiveCount(new Date(now.getTime() - 14 * dayMs), new Date(now.getTime() - 7 * dayMs));
	
	const mau = await getUniqueActiveCount(new Date(now.getTime() - 30 * dayMs), now);
	const prevMau = await getUniqueActiveCount(new Date(now.getTime() - 60 * dayMs), new Date(now.getTime() - 30 * dayMs));

	const yau = await getUniqueActiveCount(new Date(now.getTime() - 365 * dayMs), now);
	const prevYau = await getUniqueActiveCount(new Date(now.getTime() - 730 * dayMs), new Date(now.getTime() - 365 * dayMs));

	const calculateTrend = (curr: number, prev: number) => 
		prev === 0 ? (curr > 0 ? 100 : 0) : parseFloat((((curr - prev) / prev) * 100).toFixed(1));

	return {
		wau,
		wauTrend: calculateTrend(wau, prevWau),
		mau,
		mauTrend: calculateTrend(mau, prevMau),
		yau,
		yauTrend: calculateTrend(yau, prevYau),
	};
}

/**
 * Returns Active Users Trend based on period.
 */
export async function getActiveUsersTrend(period: string) {
	const now = new Date();
	
	const intervalSql = period === "day" 
		? sql`DATE_FORMAT(started_at, '%H:00')` 
		: period === "year" 
			? sql`DATE_FORMAT(started_at, '%Y-%m')` 
			: sql`DATE(started_at)`;

	const startDate = period === "day" 
		? new Date(now.getTime() - 24 * 60 * 60 * 1000)
		: period === "week"
			? new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
			: period === "month"
				? new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
				: new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);

	const results = await db
		.select({
			timestamp: intervalSql,
			active_count: countDistinct(auditSessions.player_id),
		})
		.from(auditSessions)
		.where(gte(auditSessions.started_at, startDate))
		.groupBy(sql`${intervalSql}`)
		.orderBy(sql`${intervalSql}`);

	return results.map(r => ({
		timestamp: String(r.timestamp),
		active_count: Number(r.active_count)
	}));
}

/**
 * Returns Retention Trends (D1, D7, D30) over time based on period.
 */
export async function getRetentionTrend(period: string) {
	const intervalSql = period === "year" ? sql`DATE_FORMAT(registered_at, '%Y-%m')` : sql`DATE(registered_at)`;
	
	const startDate = period === "year" 
		? new Date(Date.now() - 365 * 24 * 60 * 60 * 1000)
		: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

	const cohorts = await db
		.select({
			date: intervalSql,
			count: sql<number>`count(*)`,
		})
		.from(players)
		.where(gte(players.registered_at, startDate))
		.groupBy(sql`${intervalSql}`)
		.orderBy(sql`${intervalSql}`);

	const data = [];

	for (const cohort of cohorts) {
		const cohortDate = String(cohort.date);
		const cohortSize = Number(cohort.count);
		
		if (cohortSize === 0) continue;

		const getRetentionCount = async (days: number) => {
			const res = await db
				.select({ count: countDistinct(auditSessions.player_id) })
				.from(auditSessions)
				.innerJoin(players, sql`${players.player_id} = ${auditSessions.player_id}`)
				.where(and(
					sql`${intervalSql} = ${cohortDate}`,
					sql`DATEDIFF(${auditSessions.started_at}, ${players.registered_at}) = ${days}`
				));
			return Number(res[0]?.count ?? 0);
		};

		data.push({
			timestamp: cohortDate,
			d1: parseFloat(((await getRetentionCount(1) / cohortSize) * 100).toFixed(1)),
			d7: parseFloat(((await getRetentionCount(7) / cohortSize) * 100).toFixed(1)),
			d30: parseFloat(((await getRetentionCount(30) / cohortSize) * 100).toFixed(1)),
		});
	}

	return data;
}

/**
 * Returns Top N players based on activity in a specific period.
 */
export async function getTopPlayers(n: number, period: string) {
	const now = new Date();
	const startDate = period === "day" 
		? new Date(now.getTime() - 24 * 60 * 60 * 1000)
		: period === "week"
			? new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
			: period === "month"
				? new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
				: new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);

	// Aggregate data per player for the given period
	// We'll join with the activity tables to get period-specific totals
	const results = await db
		.select({
			player_id: players.player_id,
			aulify_email: players.aulify_email,
			aulify_password: players.aulify_password,
			hours_played: sql<number>`COALESCE(SUM(TIMESTAMPDIFF(SECOND, ${auditSessions.started_at}, ${auditSessions.last_updated_at})) / 3600, 0)`,
			gems_spent: sql<number>`COALESCE((SELECT SUM(amount) FROM GemTransactions WHERE player_id = ${players.player_id} AND type = 'spent' AND created_at >= ${startDate}), 0)`,
			coins_spent: sql<number>`COALESCE((SELECT SUM(amount) FROM CoinTransactions WHERE player_id = ${players.player_id} AND type = 'spend' AND created_at >= ${startDate}), 0)`,
		})
		.from(players)
		.innerJoin(auditSessions, and(
			sql`${players.player_id} = ${auditSessions.player_id}`,
			gte(auditSessions.started_at, startDate)
		))
		.groupBy(players.player_id)
		.orderBy(sql`SUM(TIMESTAMPDIFF(SECOND, ${auditSessions.started_at}, ${auditSessions.last_updated_at})) DESC`)
		.limit(n);

	const enrichedResults = await Promise.all(results.map(async (r) => {
		let currentAuliCoins = Math.abs(Number(r.coins_spent));

		if (r.aulify_email && r.aulify_password) {
			try {
				// 1. Login to Aulify
				const loginResponse = await fetch("https://www.aulify.mx/v2/aulifyLogin", {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
						"X-Api-Key": process.env.AULIFY_API_KEY || "",
					},
					body: JSON.stringify({
						email: r.aulify_email,
						password: r.aulify_password,
					}),
				});

				if (loginResponse.ok) {
					const loginData: any = await loginResponse.json();
					const token = loginData.token;

					if (token) {
						// 2. Fetch Coins (Balance)
						const coinsResponse = await fetch("https://www.aulify.mx/v2/getCoins", {
							method: "GET",
							headers: {
								"X-Api-Key": process.env.AULIFY_API_KEY || "",
								Authorization: `Bearer ${token}`,
							},
						});

						if (coinsResponse.ok) {
							const coinsData: any = await coinsResponse.json();
							currentAuliCoins = Number(coinsData.coins);
						}
					}
				}
			} catch (error) {
				console.error(`Error fetching AuliCoins for player ${r.player_id}:`, error);
			}
		}

		return {
			player_id: r.player_id,
			aulify_email: r.aulify_email,
			hours_played: parseFloat(Number(r.hours_played).toFixed(1)),
			gems_spent: Math.abs(Number(r.gems_spent)),
			coins_spent: currentAuliCoins
		};
	}));

	return enrichedResults;
}

/**
 * Returns average total time played per player for a period and its trend.
 */
export async function getAverageTotalTime(period: string) {
	const now = new Date();
	const getPeriodData = async (start: Date, end: Date) => {
		const totalSecondsResult = await db
			.select({ 
				totalSeconds: sql<number>`SUM(TIMESTAMPDIFF(SECOND, ${auditSessions.started_at}, ${auditSessions.last_updated_at}))`,
				uniquePlayers: countDistinct(auditSessions.player_id)
			})
			.from(auditSessions)
			.where(and(gte(auditSessions.started_at, start), lt(auditSessions.started_at, end)));
		
		const totalHours = Number(totalSecondsResult[0]?.totalSeconds ?? 0) / 3600;
		const uniquePlayers = Number(totalSecondsResult[0]?.uniquePlayers ?? 0);
		
		return uniquePlayers === 0 ? 0 : totalHours / uniquePlayers;
	};

	const dayMs = 24 * 60 * 60 * 1000;
	const durationMs = period === "day" ? dayMs : period === "week" ? 7 * dayMs : period === "month" ? 30 * dayMs : 365 * dayMs;

	const currentAvg = await getPeriodData(new Date(now.getTime() - durationMs), now);
	const prevAvg = await getPeriodData(new Date(now.getTime() - 2 * durationMs), new Date(now.getTime() - durationMs));

	const trend = prevAvg === 0 ? (currentAvg > 0 ? 100 : 0) : parseFloat((((currentAvg - prevAvg) / prevAvg) * 100).toFixed(1));

	return {
		averageHours: parseFloat(currentAvg.toFixed(1)),
		trend
	};
}

/**
 * Returns historical average usage (hours per player) over time buckets.
 */
export async function getHistoricalUsage(period: string) {
	const now = new Date();
	const intervalSql = period === "day" 
		? sql`DATE_FORMAT(${auditSessions.started_at}, '%H:00')` 
		: period === "year" 
			? sql`DATE_FORMAT(${auditSessions.started_at}, '%Y-%m')` 
			: sql`DATE(${auditSessions.started_at})`;

	const startDate = period === "day" 
		? new Date(now.getTime() - 24 * 60 * 60 * 1000)
		: period === "week"
			? new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
			: period === "month"
				? new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
				: new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);

	const results = await db
		.select({
			name: intervalSql,
			totalSeconds: sql<number>`SUM(TIMESTAMPDIFF(SECOND, ${auditSessions.started_at}, ${auditSessions.last_updated_at}))`,
			uniquePlayers: countDistinct(auditSessions.player_id),
		})
		.from(auditSessions)
		.where(gte(auditSessions.started_at, startDate))
		.groupBy(sql`${intervalSql}`)
		.orderBy(sql`${intervalSql}`);

	return results.map(r => ({
		name: String(r.name),
		value: r.uniquePlayers === 0 ? 0 : parseFloat((Number(r.totalSeconds) / 3600 / Number(r.uniquePlayers)).toFixed(2))
	}));
}

/**
 * Returns Session Duration KPIs (average, median, max) and their trends.
 */
export async function getSessionDurationKPIs(period: string) {
	const now = new Date();
	const dayMs = 24 * 60 * 60 * 1000;
	const durationMs = period === "day" ? dayMs : period === "week" ? 7 * dayMs : period === "month" ? 30 * dayMs : 365 * dayMs;

	const getKPIsForRange = async (start: Date, end: Date) => {
		const sessions = await db
			.select({ 
				duration: sql<number>`TIMESTAMPDIFF(SECOND, ${auditSessions.started_at}, ${auditSessions.last_updated_at})`
			})
			.from(auditSessions)
			.where(and(gte(auditSessions.started_at, start), lt(auditSessions.started_at, end)));

		if (sessions.length === 0) return { average: 0, median: 0, max: 0 };

		const durations = sessions.map(s => Number(s.duration) / 60); // Convert to minutes
		durations.sort((a, b) => a - b);

		const average = durations.reduce((a, b) => a + b, 0) / durations.length;
		const median = durations[Math.floor(durations.length / 2)];
		const max = durations[durations.length - 1];

		return { average, median, max };
	};

	const current = await getKPIsForRange(new Date(now.getTime() - durationMs), now);
	const prev = await getKPIsForRange(new Date(now.getTime() - 2 * durationMs), new Date(now.getTime() - durationMs));

	const calculateTrend = (curr: number, p: number) => 
		p === 0 ? (curr > 0 ? 100 : 0) : parseFloat((((curr - p) / p) * 100).toFixed(1));

	return {
		average: parseFloat(current.average.toFixed(1)),
		averageTrend: calculateTrend(current.average, prev.average),
		median: parseFloat(current.median.toFixed(1)),
		medianTrend: calculateTrend(current.median, prev.median),
		max: parseFloat(current.max.toFixed(1)),
		maxTrend: calculateTrend(current.max, prev.max),
	};
}

/**
 * Returns distribution of session durations in buckets.
 */
export async function getSessionDurationDistribution(period: string) {
	const now = new Date();
	const dayMs = 24 * 60 * 60 * 1000;
	const startDate = period === "day" ? new Date(now.getTime() - dayMs) : period === "week" ? new Date(now.getTime() - 7 * dayMs) : period === "month" ? new Date(now.getTime() - 30 * dayMs) : new Date(now.getTime() - 365 * dayMs);

	const sessions = await db
		.select({ 
			duration: sql<number>`TIMESTAMPDIFF(SECOND, ${auditSessions.started_at}, ${auditSessions.last_updated_at})`
		})
		.from(auditSessions)
		.where(gte(auditSessions.started_at, startDate));

	const buckets = [
		{ range: "0-5m", count: 0 },
		{ range: "5-10m", count: 0 },
		{ range: "10-20m", count: 0 },
		{ range: "20-40m", count: 0 },
		{ range: "40m+", count: 0 },
	];

	sessions.forEach(s => {
		const mins = Number(s.duration) / 60;
		if (mins <= 5) buckets[0].count++;
		else if (mins <= 10) buckets[1].count++;
		else if (mins <= 20) buckets[2].count++;
		else if (mins <= 40) buckets[3].count++;
		else buckets[4].count++;
	});

	return buckets;
}

/**
 * Returns session frequency stats (avg sessions, retention, power users).
 */
export async function getSessionFrequencyStats(period: string) {
	const now = new Date();
	const dayMs = 24 * 60 * 60 * 1000;
	const startDate = period === "day" ? new Date(now.getTime() - dayMs) : period === "week" ? new Date(now.getTime() - 7 * dayMs) : period === "month" ? new Date(now.getTime() - 30 * dayMs) : new Date(now.getTime() - 365 * dayMs);

	const stats = await db
		.select({
			totalSessions: sql<number>`count(*)`,
			uniquePlayers: countDistinct(auditSessions.player_id),
		})
		.from(auditSessions)
		.where(gte(auditSessions.started_at, startDate));

	const totalSessions = Number(stats[0]?.totalSessions ?? 0);
	const uniquePlayers = Number(stats[0]?.uniquePlayers ?? 0);
	const avgSessionsPerPlayer = uniquePlayers === 0 ? 0 : parseFloat((totalSessions / uniquePlayers).toFixed(1));

	// Retention Rate (simplified: % players with > 1 session in period)
	const multiSessionPlayers = await db
		.select({ count: sql<number>`count(*)` })
		.from(
			db.select({ count: sql`count(*)` })
				.from(auditSessions)
				.where(gte(auditSessions.started_at, startDate))
				.groupBy(auditSessions.player_id)
				.having(sql`count(*) > 1`)
				.as("multi_sessions")
		);
	
	const retentionRate = uniquePlayers === 0 ? 0 : parseFloat(((Number(multiSessionPlayers[0]?.count ?? 0) / uniquePlayers) * 100).toFixed(1));

	// High Activity Ratio
	const proThreshold = period === "day" ? 3 : period === "week" ? 15 : period === "month" ? 60 : 700;
	const proPlayers = await db
		.select({ count: sql<number>`count(*)` })
		.from(
			db.select({ count: sql`count(*)` })
				.from(auditSessions)
				.where(gte(auditSessions.started_at, startDate))
				.groupBy(auditSessions.player_id)
				.having(sql`count(*) >= ${proThreshold}`)
				.as("pro_sessions")
		);
	
	const highActivityUserRatio = uniquePlayers === 0 ? 0 : parseFloat(((Number(proPlayers[0]?.count ?? 0) / uniquePlayers) * 100).toFixed(1));

	return {
		avgSessionsPerPlayer,
		retentionRate,
		highActivityUserRatio
	};
}

/**
 * Returns historical engagement trend (avg sessions per user).
 */
export async function getSessionFrequencyTrend(period: string) {
	const now = new Date();
	const intervalSql = period === "day" 
		? sql`DATE_FORMAT(${auditSessions.started_at}, '%H:00')` 
		: period === "year" 
			? sql`DATE_FORMAT(${auditSessions.started_at}, '%Y-%m')` 
			: sql`DATE(${auditSessions.started_at})`;

	const startDate = period === "day" 
		? new Date(now.getTime() - 24 * 60 * 60 * 1000)
		: period === "week"
			? new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
			: period === "month"
				? new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
				: new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);

	const results = await db
		.select({
			timestamp: intervalSql,
			totalSessions: sql<number>`count(*)`,
			uniquePlayers: countDistinct(auditSessions.player_id),
		})
		.from(auditSessions)
		.where(gte(auditSessions.started_at, startDate))
		.groupBy(sql`${intervalSql}`)
		.orderBy(sql`${intervalSql}`);

	return results.map(r => ({
		timestamp: String(r.timestamp),
		avgSessions: r.uniquePlayers === 0 ? 0 : parseFloat((Number(r.totalSessions) / Number(r.uniquePlayers)).toFixed(1))
	}));
}

/**
 * Returns distribution of session frequency.
 */
export async function getSessionFrequencyDistribution(period: string) {
	const now = new Date();
	const startDate = period === "day" ? new Date(now.getTime() - 24 * 60 * 60 * 1000) : period === "week" ? new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) : period === "month" ? new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) : new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);

	const counts = await db
		.select({ 
			count: sql<number>`count(*)`
		})
		.from(auditSessions)
		.where(gte(auditSessions.started_at, startDate))
		.groupBy(auditSessions.player_id);

	let buckets: { frequency: string, count: number }[] = [];
	
	if (period === "day") {
		buckets = [
			{ frequency: "1 sesión", count: 0 },
			{ frequency: "2-3 sesiones", count: 0 },
			{ frequency: "4+ sesiones", count: 0 },
		];
		counts.forEach(c => {
			const n = Number(c.count);
			if (n === 1) buckets[0].count++;
			else if (n <= 3) buckets[1].count++;
			else buckets[2].count++;
		});
	} else if (period === "week") {
		buckets = [
			{ frequency: "1-2 sesiones", count: 0 },
			{ frequency: "3-5 sesiones", count: 0 },
			{ frequency: "6-10 sesiones", count: 0 },
			{ frequency: "11+ sesiones", count: 0 },
		];
		counts.forEach(c => {
			const n = Number(c.count);
			if (n <= 2) buckets[0].count++;
			else if (n <= 5) buckets[1].count++;
			else if (n <= 10) buckets[2].count++;
			else buckets[3].count++;
		});
	} else if (period === "month") {
		buckets = [
			{ frequency: "1-5 sesiones", count: 0 },
			{ frequency: "6-15 sesiones", count: 0 },
			{ frequency: "16-30 sesiones", count: 0 },
			{ frequency: "31+ sesiones", count: 0 },
		];
		counts.forEach(c => {
			const n = Number(c.count);
			if (n <= 5) buckets[0].count++;
			else if (n <= 15) buckets[1].count++;
			else if (n <= 30) buckets[2].count++;
			else buckets[3].count++;
		});
	} else {
		buckets = [
			{ frequency: "1-50 sesiones", count: 0 },
			{ frequency: "51-150 sesiones", count: 0 },
			{ frequency: "151-300 sesiones", count: 0 },
			{ frequency: "301+ sesiones", count: 0 },
		];
		counts.forEach(c => {
			const n = Number(c.count);
			if (n <= 50) buckets[0].count++;
			else if (n <= 150) buckets[1].count++;
			else if (n <= 300) buckets[2].count++;
			else buckets[3].count++;
		});
	}

	return buckets;
}
