import type { Request, Response } from "express";
import * as economyService from "../services/economy.service";
import { purchasePetSchema, purchaseSuperPowerSchema, spendCoinsSchema, spendGemsSchema, reviveSchema, exchangeSchema } from "../schemas";

/**
 * Controller for Scope 8.2: GEMS_SPENT
 */
export async function spendGemsHandler(req: Request, res: Response) {
  try {
    const playerContext = req.player;

    if (!playerContext) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const validationResult = spendGemsSchema.safeParse(req.body);
    
    if (!validationResult.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid spending data",
        errors: validationResult.error.format(),
      });
    }

    const result = await economyService.spendGems(
      playerContext.player_id,
      validationResult.data
    );

    return res.status(200).json({
      success: true,
      message: "Gems spent successfully",
      data: result,
    });
  } catch (error: any) {
    console.error("Error spending gems:", error);
    return res.status(500).json({
      success: false,
      message: "An internal server error occurred",
    });
  }
}

/**
 * Controller for Scope 8.3: GEMS_EXCHANGED
 * Exchange AuliCoins for Gems (10 Gems per 1 AuliCoin)
 */
export async function exchangeHandler(req: Request, res: Response) {
  try {
    const playerContext = req.player;

    if (!playerContext) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const validationResult = exchangeSchema.safeParse(req.body);
    
    if (!validationResult.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid exchange data",
        errors: validationResult.error.format(),
      });
    }

    const result = await economyService.exchange(
      playerContext.player_id,
      validationResult.data
    );

    return res.status(200).json({
      success: true,
      message: "Gems exchanged successfully",
      data: result,
    });
  } catch (error: any) {
    if (error.message.startsWith("Failed to login to Aulify") || error.message === "Player hasn't logged in (/me/aulify)") {
      return res.status(401).json({
        success: false,
        message: error.message,
      });
    }
    if (error.message === "Insufficient AuliCoins balance") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
    console.error("Error exchanging gems:", error);
    return res.status(500).json({
      success: false,
      message: "An internal server error occurred",
    });
  }
}

/**
 * Controller for Scope 5.1: PET_PURCHASED
 */
export async function purchasePetHandler(req: Request, res: Response) {
  try {
    const playerContext = req.player;

    if (!playerContext) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const validationResult = purchasePetSchema.safeParse(req.body);
    
    if (!validationResult.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid purchase data",
        errors: validationResult.error.format(),
      });
    }

    const result = await economyService.purchasePet(
      playerContext.player_id,
      validationResult.data
    );

    return res.status(201).json({
      success: true,
      message: "Pet purchased successfully",
      data: result,
    });
  } catch (error: any) {
    if (error.message === "Pet not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
    console.error("Error purchasing pet:", error);
    return res.status(500).json({
      success: false,
      message: "An internal server error occurred",
    });
  }
}

/**
 * Controller for Scope 6.1: SUPERPOWER_PURCHASED
 */
export async function purchaseSuperPowerHandler(req: Request, res: Response) {
  try {
    const playerContext = req.player;

    if (!playerContext) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const validationResult = purchaseSuperPowerSchema.safeParse(req.body);
    
    if (!validationResult.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid purchase data",
        errors: validationResult.error.format(),
      });
    }

    const result = await economyService.purchaseSuperPower(
      playerContext.player_id,
      validationResult.data
    );

    return res.status(201).json({
      success: true,
      message: "SuperPower purchased successfully",
      data: result,
    });
  } catch (error: any) {
    if (error.message === "SuperPower not found") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
    console.error("Error purchasing superpower:", error);
    return res.status(500).json({
      success: false,
      message: "An internal server error occurred",
    });
  }
}

/**
 * Controller for Scope 7.1: COINS_SPENT
 */
export async function spendCoinsHandler(req: Request, res: Response) {
  try {
    const playerContext = req.player;

    if (!playerContext) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const validationResult = spendCoinsSchema.safeParse(req.body);
    
    if (!validationResult.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid spending data",
        errors: validationResult.error.format(),
      });
    }

    const result = await economyService.spendCoins(
      playerContext.player_id,
      validationResult.data
    );

    return res.status(200).json({
      success: true,
      message: "Coins spent successfully",
      data: result,
    });
  } catch (error: any) {
    if (error.message.startsWith("Failed to login to Aulify") || error.message === "Player hasn't logged in (/me/aulify)") {
      return res.status(401).json({
        success: false,
        message: error.message,
      });
    }
    if (error.message === "Insufficient AuliCoins balance") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
    console.error("Error spending coins:", error);
    return res.status(500).json({
      success: false,
      message: "An internal server error occurred",
    });
  }
}

/**
 * Controller for Scope 9.1: REVIVE
 */
export async function reviveHandler(req: Request, res: Response) {
  try {
    const playerContext = req.player;

    if (!playerContext) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const validationResult = reviveSchema.safeParse(req.body);
    
    if (!validationResult.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid revive data",
        errors: validationResult.error.format(),
      });
    }

    const result = await economyService.revive(
      playerContext.player_id,
      validationResult.data
    );

    return res.status(200).json({
      success: true,
      message: "Player revived successfully",
      data: result,
    });
  } catch (error: any) {
    if (error.message.startsWith("Failed to login to Aulify") || error.message === "Player hasn't logged in (/me/aulify)") {
      return res.status(401).json({
        success: false,
        message: error.message,
      });
    }
    if (error.message === "Insufficient AuliCoins balance") {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }
    console.error("Error reviving player:", error);
    return res.status(500).json({
      success: false,
      message: "An internal server error occurred",
    });
  }
}
