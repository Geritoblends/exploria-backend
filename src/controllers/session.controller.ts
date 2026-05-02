import type { Request, Response } from "express";
import * as sessionService from "../services/session.service";
import { sessionHeartbeatSchema } from "../schemas";

/**
 * Controller for Scope 2.1: SESSION_START
 */
export async function startSessionHandler(req: Request, res: Response) {
  try {
    const playerContext = req.player;

    if (!playerContext) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const session = await sessionService.startSession({
      player_id: playerContext.player_id,
    });

    return res.status(201).json({
      success: true,
      message: "Session started successfully",
      data: session,
    });
  } catch (error: any) {
    console.error("Error starting session:", error);
    return res.status(500).json({
      success: false,
      message: "An internal server error occurred",
    });
  }
}

/**
 * Controller for Scope 2.2: SESSION_HEARTBEAT
 */
export async function sessionHeartbeatHandler(req: Request, res: Response) {
  try {
    const playerContext = req.player;
    
    if (!playerContext) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    // Use Zod to validate the ID from params
    const sessionIdRaw = req.params.id;
    const validationResult = sessionHeartbeatSchema.safeParse({
      audit_session_id: typeof sessionIdRaw === "string" ? parseInt(sessionIdRaw) : NaN
    });

    if (!validationResult.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid session ID",
        errors: validationResult.error.format(),
      });
    }

    const updated = await sessionService.updateSessionHeartbeat(
      playerContext.player_id,
      validationResult.data.audit_session_id
    );

    return res.status(200).json({
      success: true,
      message: "Heartbeat received",
      data: updated,
    });
  } catch (error: any) {
    if (error.message === "Session not found or unauthorized") {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
    console.error("Error updating session heartbeat:", error);
    return res.status(500).json({
      success: false,
      message: "An internal server error occurred",
    });
  }
}
