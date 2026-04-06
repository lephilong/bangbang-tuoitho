import express from "express";
import cors from "cors";
import { Server } from "colyseus";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { monitor } from "@colyseus/monitor";
import { BattleRoom } from "./rooms/BattleRoom";
import { authRouter } from "./routes/auth";
import { shopRouter } from "./routes/shop";
import { inventoryRouter } from "./routes/inventory";
import http from "http";

const PORT = Number(process.env.PORT || 2567);

const app = express();
app.use(cors());
app.use(express.json());

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", game: "Bang Bang Tuổi Thơ", uptime: process.uptime() });
});

// Auth API
app.use("/api/auth", authRouter);

// Shop API
app.use("/api/shop", shopRouter);

// Inventory API
app.use("/api/inventory", inventoryRouter);

import { leaderboardRouter } from "./routes/leaderboard";
app.use("/api/leaderboard", leaderboardRouter);

// Colyseus Monitor
app.use("/monitor", monitor());

const server = http.createServer(app);

const gameServer = new Server({
  transport: new WebSocketTransport({ server }),
});
import { LobbyRoom } from "./rooms/LobbyRoom";

gameServer.define("battle", BattleRoom);
gameServer.define("global_lobby", LobbyRoom);

gameServer.listen(PORT).then(() => {
  console.log(`
  ╔══════════════════════════════════════════════╗
  ║   🎮 BANG BANG TUỔI THƠ — Game Server v0.7  ║
  ║   🌐 WebSocket: ws://localhost:${PORT}         ║
  ║   🔑 Auth API: http://localhost:${PORT}/api/auth ║
  ║   📊 Monitor:  http://localhost:${PORT}/monitor  ║
  ╚══════════════════════════════════════════════╝
  `);
});
