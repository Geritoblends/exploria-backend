import type { Request, Response, NextFunction } from "express";
import * as playerService from "../services/player.service";
import * as adminService from "../services/admin.service";

// Define a type extension for Request to include player or admin info
declare global {
  namespace Express {
    interface Request {
      player?: {
        player_id: number;
        aulify_email?: string | null;
      };
      admin?: {
        admin_id: number;
        email: string;
        name: string;
      };
    }
  }
}

/**
 * Player Session Token Auth Middleware
 * Extracts token from Authorization header and verifies it in the DB
 */
export const authenticatePlayer = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: Missing or invalid Authorization header",
      });
    }

    const sessionToken = authHeader.split(" ")[1];

    if (!sessionToken) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: Token not provided",
      });
    }

    const player = await playerService.getPlayerBySessionToken(sessionToken);

    if (!player) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: Invalid session token",
      });
    }

    req.player = {
      player_id: player.player_id,
      aulify_email: player.aulify_email,
    };

    next();
  } catch (error) {
    console.error("Player auth middleware error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error during player authentication",
    });
  }
};

/**
 * Admin Session Token Auth Middleware
 * Extracts token from Authorization header and verifies it in the DB
 */
export const authenticateAdmin = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    let sessionToken = req.cookies?.admin_session;

    if (!sessionToken) {
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith("Bearer ")) {
        sessionToken = authHeader.split(" ")[1];
      }
    }

    if (!sessionToken) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: Token not provided",
      });
    }

    const admin = await adminService.getAdminBySessionToken(sessionToken);

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: Invalid admin session token",
      });
    }

    req.admin = {
      admin_id: admin.admin_id,
      email: admin.email,
      name: admin.name,
    };

    next();
  } catch (error) {
    console.error("Admin auth middleware error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error during admin authentication",
    });
  }
};
