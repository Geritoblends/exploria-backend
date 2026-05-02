import { Router } from "express";
import * as adminService from "../services/admin.service";
import { db } from "../db";
import { admins } from "../schema";
import { eq } from "drizzle-orm";
import { authenticateAdmin } from "../middleware/auth.middleware";
import bcrypt from "bcryptjs";

const router = Router();

/**
 * Get current admin info
 */
router.get("/me", authenticateAdmin, (req, res) => {
	res.json({
		success: true,
		data: req.admin,
	});
});

/**
 * Basic Admin Login
 * Note: Real implementation should use password comparison (bcrypt)
 */
router.post("/login", async (req, res) => {
	const { email, password } = req.body;

	try {
		const [admin] = await db
			.select()
			.from(admins)
			.where(eq(admins.email, email));

		if (!admin) {
			return res
				.status(401)
				.json({ success: false, message: "Invalid credentials" });
		}

		// Temporary placeholder for password verification
		// Since we don't have bcrypt yet, we just check if password exists
		if (!password) {
			return res
				.status(400)
				.json({ success: false, message: "Password required" });
		}

		// In a real scenario: const match = await bcrypt.compare(password, admin.password_hash);
		// Since the seed uses bcrypt, let's assume we'll use bun for password check if possible.

		const match = await bcrypt.compare(password, admin.password_hash);

		if (!match) {
			return res
				.status(401)
				.json({ success: false, message: "Invalid credentials" });
		}

		const sessionToken = await adminService.createAdminSession(admin.admin_id);

		const isProd = process.env.NODE_ENV === "production";
		const cookieDomain = process.env.COOKIE_DOMAIN;

		res.cookie("admin_session", sessionToken, {
			httpOnly: true,
			secure: isProd || process.env.FORCE_SECURE_COOKIE === "true",
			sameSite: "lax",
			domain: cookieDomain,
			path: "/",
			maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
		});

		res.json({
			success: true,
			data: {
				admin_id: admin.admin_id,
				email: admin.email,
				name: admin.name,
			},
		});
	} catch (error) {
		console.error("Admin login error:", error);
		res.status(500).json({ success: false, message: "Internal server error" });
	}
});

/**
 * Admin Logout
 */
router.post("/logout", authenticateAdmin, async (req, res) => {
	const sessionToken = req.cookies?.admin_session;

	if (sessionToken) {
		await adminService.deleteAdminSession(sessionToken);
	}

	const isProd = process.env.NODE_ENV === "production";

	res.clearCookie("admin_session", {
		httpOnly: true,
		secure: isProd || process.env.FORCE_SECURE_COOKIE === "true",
		sameSite: "lax",
		domain: process.env.COOKIE_DOMAIN,
		path: "/",
	});

	res.json({ success: true, message: "Logged out successfully" });
});

export default router;
