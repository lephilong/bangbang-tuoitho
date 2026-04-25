import { Router } from "express";
import { db } from "../database/Database";

export const leaderboardRouter = Router();

leaderboardRouter.get("/", (req, res) => {
  // Trả về top 50 người chơi
  const allUsers = db.getAllUsers();

  // Xếp hạng theo Cấp độ (Tiếp theo là Bạc, rồi số lượng xe tăng)
  const sortedUsers = [...allUsers].sort((a, b) => {
    if (b.level !== a.level) return b.level - a.level;
    if (b.silver !== a.silver) return b.silver - a.silver;
    return b.ownedTanks.length - a.ownedTanks.length;
  });

  const top50 = sortedUsers.slice(0, 50).map(u => ({
    username: u.username,
    displayName: u.displayName,
    level: u.level,
    silver: u.silver,
    rank: u.rank,
    tanks: u.ownedTanks.length
  }));

  res.json({
    success: true,
    leaderboard: top50
  });
});
