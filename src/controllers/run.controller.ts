import type { Request, Response } from "express";
import * as runService from "../services/run.service";
import { runResultSchema } from "../schemas";

/**
 * Controller for Scope 3.1: RUN_COMPLETED
 */
export async function recordRunResultHandler(req: Request, res: Response) {
  try {
    const playerContext = req.player;

    if (!playerContext) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const validationResult = runResultSchema.safeParse(req.body);
    
    if (!validationResult.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid run result data",
        errors: validationResult.error.format(),
      });
    }

    const result = await runService.recordRunResult(
      playerContext.player_id,
      validationResult.data
    );

    return res.status(201).json({
      success: true,
      message: "Run result recorded successfully",
      data: result,
    });
  } catch (error: any) {
    console.error("Error recording run result:", error);
    return res.status(500).json({
      success: false,
      message: "An internal server error occurred",
    });
  }
}
