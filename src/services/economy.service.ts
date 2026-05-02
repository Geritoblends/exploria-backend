import { db } from "../db";
import {
	pets,
	petPurchases,
	coinTransactions,
	gemTransactions,
	players,
	superPowers,
	superPowerPurchases,
} from "../schema";
import { eq, sql } from "drizzle-orm";
import {
	type PurchasePet,
	type PurchaseSuperPower,
	type SpendCoins,
	type SpendGems,
	type Revive,
	type Exchange,
} from "../schemas";

/**
 * Handles gem spending (Scope 8.2).
 */
export async function spendGems(playerId: number, data: SpendGems) {
	return await db.transaction(async (tx) => {
		// 1. Get player current balance
		const [player] = await tx
			.select({
				current_gems: players.current_gems,
			})
			.from(players)
			.where(eq(players.player_id, playerId));

		if (!player) {
			throw new Error("Player not found");
		}

		// 2. Record Gem Transaction
		await tx.insert(gemTransactions).values({
			player_id: playerId,
			amount: -data.amount,
			type: "spent",
			created_at: new Date(),
		});

		// 3. Update Player Gems
		await tx
			.update(players)
			.set({
				current_gems: sql`${players.current_gems} - ${data.amount}`,
			})
			.where(eq(players.player_id, playerId));

		return {
			player_id: playerId,
			amount_spent: data.amount,
			remaining_gems: player.current_gems - data.amount,
		};
	});
}

/**
 * Handles the purchase of a pet (Scope 5.1).
 */
export async function purchasePet(playerId: number, data: PurchasePet) {
	return await db.transaction(async (tx) => {
		// 1. Get the pet price
		const [pet] = await tx
			.select()
			.from(pets)
			.where(eq(pets.pet_id, data.pet_id));
		if (!pet) {
			throw new Error("Pet not found");
		}

		// 2. Get player current balance
		const [player] = await tx
			.select({
				current_gems: players.current_gems,
			})
			.from(players)
			.where(eq(players.player_id, playerId));

		if (!player) {
			throw new Error("Player not found");
		}

		// 3. Record the Purchase
		const [purchaseInsert] = await tx.insert(petPurchases).values({
			pet_id: pet.pet_id,
			player_id: playerId,
			created_at: new Date(),
		});

		// 4. Record the Transaction Audit
		await tx.insert(gemTransactions).values({
			player_id: playerId,
			amount: -pet.price,
			type: "spent",
			created_at: new Date(),
		});

		// 5. Update Player Balance
		await tx
			.update(players)
			.set({
				current_gems: sql`${players.current_gems} - ${pet.price}`,
				gems_spent: sql`${players.gems_spent} + ${pet.price}`,
			})
			.where(eq(players.player_id, playerId));

		return {
			purchase_id: purchaseInsert.insertId,
			pet_name: pet.name,
			price_paid: pet.price,
			remaining_gems: player.current_gems - pet.price,
		};
	});
}

/**
 * Handles the purchase of a superpower (Scope 6.1).
 */
export async function purchaseSuperPower(
	playerId: number,
	data: PurchaseSuperPower,
) {
	return await db.transaction(async (tx) => {
		// 1. Get the superpower price
		const [power] = await tx
			.select()
			.from(superPowers)
			.where(eq(superPowers.superpower_id, data.superpower_id));
		if (!power) {
			throw new Error("SuperPower not found");
		}

		// 2. Get player current balance
		const [player] = await tx
			.select({
				current_gems: players.current_gems,
			})
			.from(players)
			.where(eq(players.player_id, playerId));

		if (!player) {
			throw new Error("Player not found");
		}

		// 3. Record the Purchase
		const [purchaseInsert] = await tx.insert(superPowerPurchases).values({
			superpower_id: power.superpower_id,
			player_id: playerId,
			at: new Date(),
		});

		// 4. Record the Transaction Audit
		await tx.insert(gemTransactions).values({
			player_id: playerId,
			amount: -power.price,
			type: "spent",
			created_at: new Date(),
		});

		// 5. Update Player Balance
		await tx
			.update(players)
			.set({
				current_gems: sql`${players.current_gems} - ${power.price}`,
				gems_spent: sql`${players.gems_spent} + ${power.price}`,
			})
			.where(eq(players.player_id, playerId));

		return {
			purchase_id: purchaseInsert.insertId,
			superpower_name: power.name,
			price_paid: power.price,
			remaining_gems: player.current_gems - power.price,
		};
	});
}

/**
 * Handles general coin spending (Scope 7.1).
 */
export async function spendCoins(playerId: number, data: SpendCoins) {
	// 1. Get player aulify credentials
	const [player] = await db
		.select({
			aulify_email: players.aulify_email,
			aulify_password: players.aulify_password,
			current_coins: players.current_coins,
		})
		.from(players)
		.where(eq(players.player_id, playerId));

	if (!player) {
		throw new Error("Player not found");
	}

	if (!player.aulify_email || !player.aulify_password) {
		throw new Error("Player hasn't logged in (/me/aulify)");
	}

	// 2. Aulify Login
	const loginResponse = await fetch("https://www.aulify.mx/v2/aulifyLogin", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			"X-Api-Key": process.env.AULIFY_API_KEY || "",
		},
		body: JSON.stringify({
			email: player.aulify_email,
			password: player.aulify_password,
		}),
	});

	const loginData: any = await loginResponse.json().catch(() => ({}));

	if (!loginResponse.ok) {
		throw new Error(
			`Failed to login to Aulify: ${loginData.error || loginResponse.statusText}`,
		);
	}

	const token = loginData.token;

	if (!token) {
		throw new Error("No token returned from Aulify login");
	}

	// 3. Aulify Spend Coins
	const spendResponse = await fetch("https://www.aulify.mx/v2/spendCoins", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			"X-Api-Key": process.env.AULIFY_API_KEY || "",
			Authorization: `Bearer ${token}`,
		},
		body: JSON.stringify({
			coins: data.amount,
		}),
	});

	if (!spendResponse.ok) {
		throw new Error("Failed to spend coins in Aulify");
	}

	const spendData: any = await spendResponse.json();
	const newBalance = spendData.coins;

	// 4. Update local DB
	return await db.transaction(async (tx) => {
		// Record the Transaction Audit
		await tx.insert(coinTransactions).values({
			player_id: playerId,
			amount: -data.amount,
			type: "spend",
			created_at: new Date(),
		});

		// Update Player Balance with the one from Aulify
		await tx
			.update(players)
			.set({
				current_coins: newBalance,
				coins_spent: sql`${players.coins_spent} + ${data.amount}`,
			})
			.where(eq(players.player_id, playerId));

		return {
			player_id: playerId,
			amount_spent: data.amount,
			remaining_coins: newBalance,
			reason: data.reason,
		};
	});
}

/**
 * Handles player revive by spending coins (Scope 9.1).
 */
export async function revive(playerId: number, data: Revive) {
	return await spendCoins(playerId, {
		amount: data.amount,
		reason: "revive",
	});
}

/**
 * Handles exchange of AuliCoins for Gems (Scope 8.3).
 * Exchange rate: 10 Gems per 1 AuliCoin.
 */
export async function exchange(playerId: number, data: Exchange) {
	const gemAmount = data.amount * 10;

	// 1. Spend Coins from Aulify
	const spendResult = await spendCoins(playerId, {
		amount: data.amount,
		reason: "exchange",
	});

	// 2. Add Gems locally
	return await db.transaction(async (tx) => {
		// Record Gem Transaction
		await tx.insert(gemTransactions).values({
			player_id: playerId,
			amount: gemAmount,
			type: "earned", // or "exchange" if we want to differentiate
			created_at: new Date(),
		});

		// Update Player Gems
		await tx
			.update(players)
			.set({
				current_gems: sql`${players.current_gems} + ${gemAmount}`,
			})
			.where(eq(players.player_id, playerId));

		// Get final gem balance
		const [player] = await tx
			.select({
				current_gems: players.current_gems,
			})
			.from(players)
			.where(eq(players.player_id, playerId));

		return {
			player_id: playerId,
			coins_spent: data.amount,
			gems_earned: gemAmount,
			remaining_coins: spendResult.remaining_coins,
			total_gems: player.current_gems,
		};
	});
}
