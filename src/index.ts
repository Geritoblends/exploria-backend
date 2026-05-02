import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import playerActivityRoutes from "./routes/player-activity.routes";
import conversionRoutes from "./routes/conversion.routes";
import popularityRoutes from "./routes/popularity.routes";
import playerRoutes from "./routes/player.routes";
import sessionRoutes from "./routes/session.routes";
import runRoutes from "./routes/run.routes";
import economyRoutes from "./routes/economy.routes";
import adminRoutes from "./routes/admin.routes";

const app = express();
const PORT = process.env.PORT || 4000;

app.use(
	cors({
		origin: process.env.FRONTEND_URL || "http://localhost:3000",
		credentials: true,
	}),
);
app.use(express.json());
app.use(cookieParser());

app.use("/api/admin", adminRoutes);
app.use("/api/players", playerRoutes);
app.use("/api/sessions", sessionRoutes);
app.use("/api/runs", runRoutes);
app.use("/api/economy", economyRoutes);
app.use("/api/player-activity", playerActivityRoutes);
app.use("/api/conversion", conversionRoutes);
app.use("/api/popularity", popularityRoutes);

app.get("/health", (_req, res) => {
	res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
	console.log(`Server running at http://localhost:${PORT}`);
});
