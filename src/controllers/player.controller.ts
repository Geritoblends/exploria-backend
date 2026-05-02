import type { Request, Response } from "express";
import * as playerService from "../services/player.service";
import { insertPlayerSchema, updateAulifySchema } from "../schemas";

/**
 * Controller for Scope 1.1: PLAYER_CREATE
 */
export async function createPlayerHandler(req: Request, res: Response) {
	try {
		// Validate request body
		const validationResult = insertPlayerSchema.safeParse(req.body);

		if (!validationResult.success) {
			return res.status(400).json({
				success: false,
				message: "Invalid player data",
				errors: validationResult.error.format(),
			});
		}

		const newPlayer = await playerService.createPlayer(validationResult.data);

		return res.status(201).json({
			success: true,
			message: "Player created successfully",
			data: newPlayer,
		});
	} catch (error: any) {
		console.error("Error creating player:", error);
		return res.status(500).json({
			success: false,
			message: "An internal server error occurred",
		});
	}
}

/**
 * Controller for Scope 1.2: PLAYER_UPDATE_AULIFY
 */
export async function updatePlayerAulifyHandler(req: Request, res: Response) {
	try {
		const playerContext = req.player;

		if (!playerContext) {
			return res.status(401).json({
				success: false,
				message: "Unauthorized",
			});
		}

		const validationResult = updateAulifySchema.safeParse(req.body);

		if (!validationResult.success) {
			return res.status(400).json({
				success: false,
				message: "Invalid data",
				errors: validationResult.error.format(),
			});
		}

		const updated = await playerService.updatePlayerAulify(
			playerContext.player_id,
			validationResult.data,
		);

		return res.status(200).json({
			success: true,
			message: "Player Aulify email updated successfully",
			data: updated,
		});
	} catch (error: any) {
		console.error("Error updating player Aulify:", error);
		return res.status(500).json({
			success: false,
			message: "An internal server error occurred",
		});
	}
}

/**
 * Controller for GET /api/players/me
 */
export async function getCurrentPlayerHandler(req: Request, res: Response) {
	try {
		const playerContext = req.player;
		if (!playerContext) {
			return res.status(401).json({ success: false, message: "Unauthorized" });
		}

		const player = await playerService.getPlayerById(playerContext.player_id);

		if (!player) {
			return res
				.status(404)
				.json({ success: false, message: "Player not found" });
		}

		return res.status(200).json({
			success: true,
			data: player,
		});
	} catch (error: any) {
		console.error("Error fetching current player:", error);
		return res
			.status(500)
			.json({ success: false, message: "Internal server error" });
	}
}

/**
 * Controller for GET /api/players/me/last-sticker
 */
export async function getLastStickerHandler(req: Request, res: Response) {
	try {
		const playerContext = req.player;
		if (!playerContext) {
			return res.status(401).json({ success: false, message: "Unauthorized" });
		}

		const sticker = await playerService.getLastSticker(playerContext.player_id);

		return res.status(200).json(sticker);
	} catch (error: any) {
		console.error("Error getting last sticker:", error);

		if (
			error.message.startsWith("Failed to login to Aulify") ||
			error.message === "Player hasn't logged in (/me/aulify)"
		) {
			return res.status(400).json({
				success: false,
				message: error.message,
			});
		}

		return res.status(500).json({
			success: false,
			message: "An internal server error occurred",
		});
	}
}

/**
 * Temporary Dummy Controller for GET /api/players/me/last-sticker
 */
export async function getDummyLastStickerHandler(_req: Request, res: Response) {
	return res.status(200).json({
		id: 999,
		name: "Racha 40 (Dummy)",
		description: "¡Vas por muy buen camino!",
		sticker_days: 40,
		image:
			"https://aulifybucket.s3.us-east-2.amazonaws.com/iy45upehxjjdk8aln933ugn754fi?response-content-disposition=inline%3B%20filename%3D%22Pantallas%20rachas-08.png%22%3B%20filename%2A%3DUTF-8%27%27Pantallas%2520rachas-08.png&response-content-type=image%2Fpng&X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAQNLAF6HR3LS6PC7V%2F20250413%2Fus-east-2%2Fs3%2Faws4_request&X-Amz-Date=20250413T154311Z&X-Amz-Expires=300&X-Amz-SignedHeaders=host&X-Amz-Signature=884d5cde2ce9416f55a58dae9f3a356001b0e7951eb1851f8a06e4916143902e",
	});
}
