import {
	mysqlTable,
	int,
	text,
	varchar,
	timestamp,
} from "drizzle-orm/mysql-core";

export const players = mysqlTable("Players", {
	player_id: int("player_id").autoincrement().primaryKey(),

	aulify_email: text("aulify_email"),
	aulify_password: text("aulify_password"),
	hours_played: int("hours_played"),
	gems_spent: int("gems_spent"),
	coins_spent: int("coins_spent"),
	current_gems: int("current_gems").default(0).notNull(),
	current_coins: int("current_coins").default(0).notNull(),
	session_token: text("session_token"),
	registered_at: timestamp("registered_at").defaultNow().notNull(),
});

export const auditSessions = mysqlTable("AuditSessions", {
	audit_session_id: int("audit_session_id").autoincrement().primaryKey(),
	player_id: int("player_id").references(() => players.player_id, {
		onDelete: "set null",
	}),
	started_at: timestamp("started_at").defaultNow().notNull(),
	last_updated_at: timestamp("last_updated_at").defaultNow().notNull(),
});

export const admins = mysqlTable("Admins", {
	admin_id: int("admin_id").autoincrement().primaryKey(),
	name: varchar("name", { length: 255 }),
	email: varchar("email", { length: 255 }).notNull(),

	password_hash: text("password_hash").notNull(),
});

export const adminSessions = mysqlTable("AdminSessions", {
	admin_session_id: int("admin_session_id").autoincrement().primaryKey(),
	admin_id: int("admin_id").references(() => admins.admin_id, {
		onDelete: "cascade",
	}),
	session_token: text("session_token").notNull(),
	created_at: timestamp("created_at").defaultNow().notNull(),
});

export const caves = mysqlTable("Caves", {
	cave_id: int("cave_id").autoincrement().primaryKey(),
	name: varchar("name", { length: 50 }),
});

export const superPowers = mysqlTable("SuperPowers", {
	superpower_id: int("superpower_id").autoincrement().primaryKey(),
	name: varchar("name", { length: 50 }).notNull(),
	price: int("price").notNull(),
});

export const pets = mysqlTable("Pets", {
	pet_id: int("pet_id").autoincrement().primaryKey(),
	name: varchar("name", { length: 50 }).notNull(),

	price: int("price").notNull(),
});

export const superPowerPurchases = mysqlTable("SuperPowerPurchases", {
	superpower_purchase_id: int("superpower_purchase_id")
		.autoincrement()
		.primaryKey(),
	superpower_id: int("superpower_id").references(
		() => superPowers.superpower_id,
		{ onDelete: "set null" },
	),
	player_id: int("player_id").references(() => players.player_id, {
		onDelete: "set null",
	}),
	at: timestamp("at").defaultNow().notNull(),
});

export const petPurchases = mysqlTable("PetPurchases", {
	pet_purchase_id: int("pet_purchase_id").autoincrement().primaryKey(),
	pet_id: int("pet_id").references(() => pets.pet_id, { onDelete: "set null" }),

	player_id: int("player_id").references(() => players.player_id, {
		onDelete: "set null",
	}),
	created_at: timestamp("created_at").defaultNow().notNull(),
});

export const runs = mysqlTable("Runs", {
	run_id: int("run_id").autoincrement().primaryKey(),
	player_id: int("player_id").references(() => players.player_id, {
		onDelete: "cascade",
	}),
	cave_id: int("cave_id").references(() => caves.cave_id, {
		onDelete: "cascade",
	}),
	score: int("score").notNull(),
	gems_earned: int("gems_earned").default(0).notNull(),
	completed_at: timestamp("completed_at").defaultNow().notNull(),
});

export const superPowerActivations = mysqlTable("SuperPowerActivations", {
	superpower_activation_id: int("superpower_activation_id")
		.autoincrement()
		.primaryKey(),
	player_id: int("player_id").references(() => players.player_id, {
		onDelete: "set null",
	}),
	superpower_id: int("superpower_id").references(
		() => superPowers.superpower_id,
		{ onDelete: "set null" },
	),
	run_id: int("run_id").references(() => runs.run_id, {
		onDelete: "set null",
	}),
	activated_at: timestamp("activated_at").defaultNow().notNull(),
});

export const coinTransactions = mysqlTable("CoinTransactions", {
	coin_transaction_id: int("coin_transaction_id").autoincrement().primaryKey(),
	player_id: int("player_id").references(() => players.player_id, {
		onDelete: "set null",
	}),
	amount: int("amount").notNull(),
	type: varchar("type", { length: 50 }).notNull(), // e.g., 'spend', 'reward', 'purchase'
	created_at: timestamp("created_at").defaultNow().notNull(),
});

export const gemTransactions = mysqlTable("GemTransactions", {
	gem_transaction_id: int("gem_transaction_id").autoincrement().primaryKey(),
	player_id: int("player_id").references(() => players.player_id, {
		onDelete: "set null",
	}),
	amount: int("amount").notNull(),
	type: varchar("type", { length: 50 }).notNull(), // e.g., 'earned', 'spent', 'exchange'
	created_at: timestamp("created_at").defaultNow().notNull(),
});
