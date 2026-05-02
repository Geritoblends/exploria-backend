import { db } from "../db";
import {
	auditSessions,
	players,
	coinTransactions,
	gemTransactions,
} from "../schema";
import { countDistinct, sql, and, gte, lt, isNotNull } from "drizzle-orm";

/**
 * Returns Aulify Conversion Stats (Total Players, Aulify Accounts, Rate) and trends.
 */
export async function getAulifyConversionStats(period: string) {
	const now = new Date();
	const dayMs = 24 * 60 * 60 * 1000;
	const durationMs =
		period === "day"
			? dayMs
			: period === "week"
				? 7 * dayMs
				: period === "month"
					? 30 * dayMs
					: 365 * dayMs;

	const getStatsForRange = async (start: Date, end: Date) => {
		// Total active players in period
		const totalResult = await db
			.select({ value: countDistinct(auditSessions.player_id) })
			.from(auditSessions)
			.where(
				and(
					gte(auditSessions.started_at, start),
					lt(auditSessions.started_at, end),
				),
			);

		const total_players = Number(totalResult[0]?.value ?? 0);

		// Aulify active players in period
		const aulifyResult = await db
			.select({ value: countDistinct(auditSessions.player_id) })
			.from(auditSessions)
			.innerJoin(
				players,
				sql`${players.player_id} = ${auditSessions.player_id}`,
			)
			.where(
				and(
					gte(auditSessions.started_at, start),
					lt(auditSessions.started_at, end),
					isNotNull(players.aulify_email),
				),
			);

		const aulify_players = Number(aulifyResult[0]?.value ?? 0);
		const conversion_rate =
			total_players === 0
				? 0
				: parseFloat(((aulify_players / total_players) * 100).toFixed(1));

		return { total_players, aulify_players, conversion_rate };
	};

	const current = await getStatsForRange(
		new Date(now.getTime() - durationMs),
		now,
	);
	const prev = await getStatsForRange(
		new Date(now.getTime() - 2 * durationMs),
		new Date(now.getTime() - durationMs),
	);

	const calculateTrend = (curr: number, p: number) =>
		p === 0 ? (curr > 0 ? 100 : 0) : parseFloat((((curr - p) / p) * 100).toFixed(1));

	return {
		total_players: current.total_players,
		total_players_trend: calculateTrend(
			current.total_players,
			prev.total_players,
		),
		aulify_players: current.aulify_players,
		aulify_players_trend: calculateTrend(
			current.aulify_players,
			prev.aulify_players,
		),
		conversion_rate: current.conversion_rate,
		conversion_rate_trend: calculateTrend(
			current.conversion_rate,
			prev.conversion_rate,
		),
	};
}

/**
 * Returns historical Aulify Conversion Trend (% Aulify vs Guests) over time.
 */
export async function getAulifyConversionTrend(period: string) {
	const now = new Date();
	const intervalSql =
		period === "day"
			? sql`DATE_FORMAT(${auditSessions.started_at}, '%H:00')`
			: period === "year"
				? sql`DATE_FORMAT(${auditSessions.started_at}, '%Y-%m')`
				: sql`DATE(${auditSessions.started_at})`;

	const startDate =
		period === "day"
			? new Date(now.getTime() - 24 * 60 * 60 * 1000)
			: period === "week"
				? new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
				: period === "month"
					? new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
					: new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);

	// We need total players and aulify players per bucket
	const results = await db
		.select({
			timestamp: intervalSql,
			total_count: countDistinct(auditSessions.player_id),
			aulify_count: sql<number>`COUNT(DISTINCT CASE WHEN ${players.aulify_email} IS NOT NULL THEN ${auditSessions.player_id} END)`,
		})
		.from(auditSessions)
		.leftJoin(players, sql`${players.player_id} = ${auditSessions.player_id}`)
		.where(gte(auditSessions.started_at, startDate))
		.groupBy(sql`${intervalSql}`)
		.orderBy(sql`${intervalSql}`);

	return results.map((r) => ({
		timestamp: String(r.timestamp),
		rate:
			r.total_count === 0
				? 0
				: parseFloat(
						((Number(r.aulify_count) / Number(r.total_count)) * 100).toFixed(1),
					),
	}));
}

/**
 * Returns AuliCoin Burn Stats (Total Consumed, Transaction Count, Avg per Tx) and trends.
 */
export async function getAuliCoinBurnStats(period: string) {
	const now = new Date();
	const dayMs = 24 * 60 * 60 * 1000;
	const durationMs =
		period === "day"
			? dayMs
			: period === "week"
				? 7 * dayMs
				: period === "month"
					? 30 * dayMs
					: 365 * dayMs;

	const getStatsForRange = async (start: Date, end: Date) => {
		const result = await db
			.select({
				total_consumed: sql<number>`SUM(ABS(${coinTransactions.amount}))`,
				transaction_count: sql<number>`COUNT(*)`,
			})
			.from(coinTransactions)
			.where(
				and(
					gte(coinTransactions.created_at, start),
					lt(coinTransactions.created_at, end),
					sql`${coinTransactions.type} = 'spend'`,
				),
			);

		const total_consumed = Number(result[0]?.total_consumed ?? 0);
		const transaction_count = Number(result[0]?.transaction_count ?? 0);
		const avg_consumption_per_transaction =
			transaction_count === 0
				? 0
				: Math.round(total_consumed / transaction_count);

		return {
			total_consumed,
			transaction_count,
			avg_consumption_per_transaction,
		};
	};

	const current = await getStatsForRange(
		new Date(now.getTime() - durationMs),
		now,
	);
	const prev = await getStatsForRange(
		new Date(now.getTime() - 2 * durationMs),
		new Date(now.getTime() - durationMs),
	);

	const calculateTrend = (curr: number, p: number) =>
		p === 0 ? (curr > 0 ? 100 : 0) : parseFloat((((curr - p) / p) * 100).toFixed(1));

	return {
		total_consumed: current.total_consumed,
		consumption_trend: calculateTrend(
			current.total_consumed,
			prev.total_consumed,
		),
		transaction_count: current.transaction_count,
		transaction_trend: calculateTrend(
			current.transaction_count,
			prev.transaction_count,
		),
		avg_consumption_per_transaction: current.avg_consumption_per_transaction,
	};
}

/**
 * Returns historical AuliCoin Burn Trend (Consumed Volume) over time.
 */
export async function getAuliCoinBurnTrend(period: string) {
	const now = new Date();
	const intervalSql =
		period === "day"
			? sql`DATE_FORMAT(${coinTransactions.created_at}, '%H:00')`
			: period === "year"
				? sql`DATE_FORMAT(${coinTransactions.created_at}, '%Y-%m')`
				: sql`DATE(${coinTransactions.created_at})`;

	const startDate =
		period === "day"
			? new Date(now.getTime() - 24 * 60 * 60 * 1000)
			: period === "week"
				? new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
				: period === "month"
					? new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
					: new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);

	const results = await db
		.select({
			timestamp: intervalSql,
			consumed_volume: sql<number>`SUM(ABS(${coinTransactions.amount}))`,
		})
		.from(coinTransactions)
		.where(
			and(
				gte(coinTransactions.created_at, startDate),
				sql`${coinTransactions.type} = 'spend'`,
			),
		)
		.groupBy(sql`${intervalSql}`)
		.orderBy(sql`${intervalSql}`);

	return results.map((r) => ({
		timestamp: String(r.timestamp),
		consumed_volume: Number(r.consumed_volume),
	}));
}

/**
 * Returns Gem Economy Stats (Total Circulation, Concentration, Emission Ratios) and trends.
 */
export async function getGemEconomyStats(period: string) {
	const now = new Date();
	const dayMs = 24 * 60 * 60 * 1000;
	const durationMs =
		period === "day"
			? dayMs
			: period === "week"
				? 7 * dayMs
				: period === "month"
					? 30 * dayMs
					: 365 * dayMs;

	// Total Circulation: Sum of gems spent in period
	const circulationResult = await db
		.select({ total: sql<number>`SUM(ABS(${gemTransactions.amount}))` })
		.from(gemTransactions)
		.where(
			and(
				gte(gemTransactions.created_at, new Date(now.getTime() - durationMs)),
				lt(gemTransactions.created_at, now),
				sql`${gemTransactions.type} = 'spent'`,
			),
		);

	const total_circulation = Number(circulationResult[0]?.total ?? 0);

	// Trend (previous circulation)
	const prevCircResult = await db
		.select({ total: sql<number>`SUM(ABS(${gemTransactions.amount}))` })
		.from(gemTransactions)
		.where(
			and(
				gte(gemTransactions.created_at, new Date(now.getTime() - 2 * durationMs)),
				lt(gemTransactions.created_at, new Date(now.getTime() - durationMs)),
				sql`${gemTransactions.type} = 'spent'`,
			),
		);

	const prev_circulation = Number(prevCircResult[0]?.total ?? 0);
	const circulation_trend =
		prev_circulation === 0
			? total_circulation > 0 ? 100 : 0
			: parseFloat(
					(
						((total_circulation - prev_circulation) / prev_circulation) *
						100
					).toFixed(1),
				);

	// Concentration Index (Simplified: % of gems spent by top 10% of spenders)
	const spendingByPlayer = await db
		.select({
			player_id: gemTransactions.player_id,
			total_spent: sql<number>`SUM(ABS(${gemTransactions.amount}))`,
		})
		.from(gemTransactions)
		.where(
			and(
				gte(gemTransactions.created_at, new Date(now.getTime() - durationMs)),
				lt(gemTransactions.created_at, now),
				sql`${gemTransactions.type} = 'spent'`,
			),
		)
		.groupBy(gemTransactions.player_id)
		.orderBy(sql`SUM(ABS(${gemTransactions.amount})) DESC`);

	let concentration_index = 0;
	if (spendingByPlayer.length > 0) {
		const totalSpent = spendingByPlayer.reduce((a, b) => a + Number(b.total_spent), 0);
		const topCount = Math.ceil(spendingByPlayer.length * 0.1);
		const topSum = spendingByPlayer
			.slice(0, topCount)
			.reduce((a, b) => a + Number(b.total_spent), 0);
		concentration_index = Math.round((topSum / (totalSpent || 1)) * 100);
	}

	// Emission Ratios (Gameplay vs Exchange) in period
	const emissionResult = await db
		.select({
			type: gemTransactions.type,
			total: sql<number>`SUM(amount)`,
		})
		.from(gemTransactions)
		.where(
			and(
				gte(gemTransactions.created_at, new Date(now.getTime() - durationMs)),
				sql`${gemTransactions.type} IN ('earned', 'exchange')`,
			),
		)
		.groupBy(gemTransactions.type);

	const gameplay = Number(
		emissionResult.find((r) => r.type === "earned")?.total ?? 0,
	);
	const exchange = Number(
		emissionResult.find((r) => r.type === "exchange")?.total ?? 0,
	);
	const totalEmission = gameplay + exchange;

	const gameplay_ratio =
		totalEmission === 0 ? 0 : Math.round((gameplay / totalEmission) * 100);
	const burn_ratio =
		totalEmission === 0 ? 0 : Math.round((exchange / totalEmission) * 100);

	return {
		total_circulation,
		circulation_trend,
		concentration_index,
		gameplay_ratio,
		burn_ratio,
	};
}

/**
 * Returns Gem Source Trend (Gameplay vs Burn) over time.
 */
export async function getGemSourceTrend(period: string) {
	const now = new Date();
	const intervalSql =
		period === "day"
			? sql`DATE_FORMAT(${gemTransactions.created_at}, '%H:00')`
			: period === "year"
				? sql`DATE_FORMAT(${gemTransactions.created_at}, '%Y-%m')`
				: sql`DATE(${gemTransactions.created_at})`;

	const startDate =
		period === "day"
			? new Date(now.getTime() - 24 * 60 * 60 * 1000)
			: period === "week"
				? new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
				: period === "month"
					? new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
					: new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);

	const results = await db
		.select({
			timestamp: intervalSql,
			source_gameplay: sql<number>`SUM(CASE WHEN ${gemTransactions.type} = 'earned' THEN ${gemTransactions.amount} ELSE 0 END)`,
			source_burn: sql<number>`SUM(CASE WHEN ${gemTransactions.type} = 'exchange' THEN ${gemTransactions.amount} ELSE 0 END)`,
		})
		.from(gemTransactions)
		.where(gte(gemTransactions.created_at, startDate))
		.groupBy(sql`${intervalSql}`)
		.orderBy(sql`${intervalSql}`);

	return results.map((r) => ({
		timestamp: String(r.timestamp),
		source_gameplay: Number(r.source_gameplay),
		source_burn: Number(r.source_burn),
	}));
}

/**
 * Returns Gem Spending Distribution (Player count by total spent ranges) in period.
 */
export async function getGemDistribution(period: string) {
	const now = new Date();
	const dayMs = 24 * 60 * 60 * 1000;
	const durationMs =
		period === "day"
			? dayMs
			: period === "week"
				? 7 * dayMs
				: period === "month"
					? 30 * dayMs
					: 365 * dayMs;

	// Get total spent per player in period
	const spendingByPlayer = await db
		.select({
			player_id: gemTransactions.player_id,
			total_spent: sql<number>`SUM(ABS(${gemTransactions.amount}))`,
		})
		.from(gemTransactions)
		.where(
			and(
				gte(gemTransactions.created_at, new Date(now.getTime() - durationMs)),
				lt(gemTransactions.created_at, now),
				sql`${gemTransactions.type} = 'spent'`,
			),
		)
		.groupBy(gemTransactions.player_id);

	const buckets = [
		{ range: "0-100", player_count: 0 },
		{ range: "101-500", player_count: 0 },
		{ range: "501-2k", player_count: 0 },
		{ range: "2k-10k", player_count: 0 },
		{ range: "10k+", player_count: 0 },
	];

	spendingByPlayer.forEach((s) => {
		const val = Number(s.total_spent);
		if (val <= 100) buckets[0].player_count++;
		else if (val <= 500) buckets[1].player_count++;
		else if (val <= 2000) buckets[2].player_count++;
		else if (val <= 10000) buckets[3].player_count++;
		else buckets[4].player_count++;
	});

	return buckets;
}
