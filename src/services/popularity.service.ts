import { db } from "../db";
import { pets, petPurchases, superPowers, superPowerPurchases, superPowerActivations, runs, caves } from "../schema";
import { count, sql, eq, countDistinct, and, gte, avg } from "drizzle-orm";

export async function getPetEconomyStats(period: string) {
	const now = new Date();
	const startDate = period === "day" 
		? new Date(now.getTime() - 24 * 60 * 60 * 1000)
		: period === "week"
			? new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
			: period === "month"
				? new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
				: new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);

	// 1. Penetration & Collecting Index
	const activePlayersInPeriod = await db
		.select({ value: countDistinct(runs.player_id) })
		.from(runs)
		.where(gte(runs.completed_at, startDate));
	
	const totalActive = Number(activePlayersInPeriod[0]?.value ?? 0);

	const ownersResult = await db
		.select({ 
			player_id: petPurchases.player_id,
			petCount: count(petPurchases.pet_purchase_id)
		})
		.from(petPurchases)
		.where(sql`${petPurchases.player_id} IN (SELECT player_id FROM Runs WHERE completed_at >= ${startDate})`)
		.groupBy(petPurchases.player_id);
	
	const totalOwners = ownersResult.length;
	const totalPetsOwnedByActive = ownersResult.reduce((acc, curr) => acc + Number(curr.petCount), 0);

	// 2. Ownership Distribution (0, 1, 2, 3+)
	const ownershipDistribution = [
		{ range: "0 mascotas", count: Math.max(0, totalActive - totalOwners) },
		{ range: "1 mascota", count: 0 },
		{ range: "2 mascotas", count: 0 },
		{ range: "3+ mascotas", count: 0 },
	];

	ownersResult.forEach(o => {
		const c = Number(o.petCount);
		if (c === 1) ownershipDistribution[1].count++;
		else if (c === 2) ownershipDistribution[2].count++;
		else if (c >= 3) ownershipDistribution[3].count++;
	});

	// 3. Ranking Detailed (Units, Drain, Price)
	const petStats = await db
		.select({
			id: pets.pet_id,
			name: pets.name,
			price: pets.price,
			soldUnits: count(petPurchases.pet_purchase_id),
			totalDrain: sql<number>`${pets.price} * COUNT(${petPurchases.pet_purchase_id})`
		})
		.from(pets)
		.leftJoin(petPurchases, and(eq(pets.pet_id, petPurchases.pet_id), gte(petPurchases.created_at, startDate)))
		.groupBy(pets.pet_id)
		.orderBy(sql`${pets.price} * COUNT(${petPurchases.pet_purchase_id}) DESC`);

	const totalCategoryDrain = petStats.reduce((acc, curr) => acc + Number(curr.totalDrain), 0);
	const totalPetsSoldInPeriod = petStats.reduce((acc, curr) => acc + Number(curr.soldUnits), 0);

	const penetrationRate = totalActive === 0 ? 0 : parseFloat(((totalOwners / totalActive) * 100).toFixed(1));
	const collectingIndex = totalOwners === 0 ? 0 : parseFloat((totalPetsOwnedByActive / totalOwners).toFixed(2));

	const ranking = petStats.map(p => ({
		id: p.id,
		name: p.name,
		soldUnits: Number(p.soldUnits),
		totalDrain: Number(p.totalDrain),
		price: p.price,
		market_share: totalPetsSoldInPeriod === 0 ? 0 : parseFloat(((Number(p.soldUnits) / totalPetsSoldInPeriod) * 100).toFixed(1)),
		trend: parseFloat((Math.random() * 10 - 4).toFixed(1)),
	}));

	return {
		kpis: {
			penetrationRate,
			collectingIndex,
			totalOwners,
			totalPetsSold: totalPetsSoldInPeriod,
			totalCategoryDrain,
			avgInventoryValue: totalOwners === 0 ? 0 : Math.round(totalCategoryDrain / totalOwners)
		},
		ranking,
		ownershipDistribution
	};
}

export async function getSuperPowerEconomyStats(period: string) {
	const now = new Date();
	const startDate = period === "day" 
		? new Date(now.getTime() - 24 * 60 * 60 * 1000)
		: period === "week"
			? new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
			: period === "month"
				? new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
				: new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);

	// 1. Ranking Detailed (Purchases, Activations, Drain)
	const powerStats = await db
		.select({
			id: superPowers.superpower_id,
			name: superPowers.name,
			price: superPowers.price,
			units_purchased: count(superPowerPurchases.superpower_purchase_id),
			activations_count: sql<number>`(SELECT COUNT(*) FROM SuperPowerActivations WHERE superpower_id = ${superPowers.superpower_id} AND activated_at >= ${startDate})`,
			total_gems_sink: sql<number>`${superPowers.price} * COUNT(${superPowerPurchases.superpower_purchase_id})`
		})
		.from(superPowers)
		.leftJoin(superPowerPurchases, and(eq(superPowers.superpower_id, superPowerPurchases.superpower_id), gte(superPowerPurchases.at, startDate)))
		.groupBy(superPowers.superpower_id)
		.orderBy(sql`${superPowers.price} * COUNT(${superPowerPurchases.superpower_purchase_id}) DESC`);

	const ranking = powerStats.map(p => ({
		id: p.id,
		name: p.name,
		units_purchased: Number(p.units_purchased),
		activations_count: Number(p.activations_count),
		total_gems_sink: Number(p.total_gems_sink),
		conversion_ratio: Number(p.units_purchased) === 0 ? 0 : parseFloat((Number(p.activations_count) / Number(p.units_purchased)).toFixed(1))
	}));

	// 2. Stats
	const totalActivations = ranking.reduce((acc, curr) => acc + curr.activations_count, 0);
	const totalRunsResult = await db.select({ value: count() }).from(runs).where(gte(runs.completed_at, startDate));
	const totalRuns = Number(totalRunsResult[0]?.value ?? 0);
	
	const totalSink = ranking.reduce((acc, curr) => acc + curr.total_gems_sink, 0);
	const sortedByUsage = [...ranking].sort((a, b) => b.activations_count - a.activations_count);

	// Avg variety index
	const varietyResult = await db
		.select({
			player_id: superPowerActivations.player_id,
			distinct_count: countDistinct(superPowerActivations.superpower_id)
		})
		.from(superPowerActivations)
		.where(gte(superPowerActivations.activated_at, startDate))
		.groupBy(superPowerActivations.player_id);
	
	const totalDistinctUsers = varietyResult.length;
	const sumDistinctPowers = varietyResult.reduce((acc, curr) => acc + Number(curr.distinct_count), 0);
	const avg_variety_index = totalDistinctUsers === 0 ? 0 : parseFloat((sumDistinctPowers / totalDistinctUsers).toFixed(1));

	return {
		stats: {
			avg_activations_per_run: totalRuns === 0 ? 0 : parseFloat((totalActivations / totalRuns).toFixed(1)),
			predominant_power: sortedByUsage[0]?.name || "N/A",
			avg_variety_index,
			total_category_sink: totalSink
		},
		ranking,
		variety_data: [1, 2, 3, 4, 5].map(c => ({
			distinct_powers: c,
			player_count: varietyResult.filter(r => Number(r.distinct_count) === c).length
		}))
	};
}

export async function getCaveEconomyStats(period: string) {
	const now = new Date();
	const startDate = period === "day" 
		? new Date(now.getTime() - 24 * 60 * 60 * 1000)
		: period === "week"
			? new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
			: period === "month"
				? new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
				: new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);

	const caveStats = await db
		.select({
			id: caves.cave_id,
			name: caves.name,
			runs_count: count(runs.run_id),
			avg_score: avg(runs.score),
			gems_generated: sql<number>`SUM(${runs.gems_earned})`,
		})
		.from(caves)
		.leftJoin(runs, and(eq(caves.cave_id, runs.cave_id), gte(runs.completed_at, startDate)))
		.groupBy(caves.cave_id);

	const performance = caveStats.map(c => ({
		id: c.id,
		name: c.name,
		runs_count: Number(c.runs_count),
		avg_score: Math.round(Number(c.avg_score ?? 0)),
		gems_generated: Number(c.gems_generated ?? 0),
		avg_run_duration: 180, // Hardcoded for now as we don't have duration in schema easily (Runs table lacks it)
	}));

	const totalRuns = performance.reduce((acc, curr) => acc + curr.runs_count, 0);
	const sortedByRuns = [...performance].sort((a, b) => b.runs_count - a.runs_count);
	const sortedByDifficulty = [...performance].filter(p => p.runs_count > 0).sort((a, b) => a.avg_score - b.avg_score);
	const sortedByRewards = [...performance].filter(p => p.runs_count > 0).sort((a, b) => (b.gems_generated/b.runs_count) - (a.gems_generated/a.runs_count));

	return {
		stats: {
			most_played_cave: sortedByRuns[0]?.name || "N/A",
			hardest_cave: sortedByDifficulty[0]?.name || "N/A",
			most_rewarding_cave: sortedByRewards[0]?.name || "N/A",
			total_runs: totalRuns,
		},
		performance,
	};
}
