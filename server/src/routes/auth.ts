import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { db } from "../database/Database";

const JWT_SECRET = "bangbang-tuoitho-secret-2024";
const router = Router();

/** Đăng ký */
router.post("/register", async (req: Request, res: Response) => {
  try {
    const { username, password, displayName } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: "Thiếu username hoặc password" });
    }
    if (username.length < 3 || username.length > 20) {
      return res.status(400).json({ error: "Username phải 3-20 ký tự" });
    }
    if (password.length < 4) {
      return res.status(400).json({ error: "Password phải ít nhất 4 ký tự" });
    }

    // Check trùng
    if (db.findUserByUsername(username)) {
      return res.status(409).json({ error: "Username đã tồn tại" });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);
    const user = db.createUser(username, passwordHash, displayName || username);

    // Tạo JWT token
    const token = jwt.sign({ userId: user.id, username: user.username }, JWT_SECRET, { expiresIn: "7d" });

    console.log(`📝 Đăng ký mới: ${username}`);

    return res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        level: user.level,
        rank: user.rank,
        coins: user.coins,
        diamonds: user.diamonds,
        silver: user.silver,
        energy: user.energy,
        inventory: user.inventory,
        ownedTanks: user.ownedTanks,
        selectedTank: user.selectedTank,
        totalKills: user.totalKills,
        totalDeaths: user.totalDeaths,
      },
    });
  } catch (err) {
    return res.status(500).json({ error: "Lỗi server" });
  }
});

/** Đăng nhập */
router.post("/login", async (req: Request, res: Response) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: "Thiếu username hoặc password" });
    }

    const user = db.findUserByUsername(username);
    if (!user) {
      return res.status(401).json({ error: "Sai username hoặc password" });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: "Sai username hoặc password" });
    }

    // Cập nhật last login
    db.updateUser(user.id, { lastLogin: Date.now() });

    const token = jwt.sign({ userId: user.id, username: user.username }, JWT_SECRET, { expiresIn: "7d" });

    console.log(`🔑 Đăng nhập: ${username}`);

    return res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        level: user.level,
        rank: user.rank,
        coins: user.coins,
        diamonds: user.diamonds,
        silver: user.silver,
        energy: user.energy,
        inventory: user.inventory,
        ownedTanks: user.ownedTanks,
        selectedTank: user.selectedTank,
        totalKills: user.totalKills,
        totalDeaths: user.totalDeaths,
        totalGames: user.totalGames,
        wins: user.wins,
        exp: user.exp,
      },
    });
  } catch (err) {
    return res.status(500).json({ error: "Lỗi server" });
  }
});

/** Lấy thông tin user (cần token) */
router.get("/profile", (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: "Chưa đăng nhập" });

    const token = authHeader.replace("Bearer ", "");
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    const user = db.findUserById(decoded.userId);

    if (!user) return res.status(404).json({ error: "User not found" });

    return res.json({
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      level: user.level,
      exp: user.exp,
      rank: user.rank,
      coins: user.coins,
      diamonds: user.diamonds,
      silver: user.silver,
      energy: user.energy,
      inventory: user.inventory,
      ownedTanks: user.ownedTanks,
      selectedTank: user.selectedTank,
      totalKills: user.totalKills,
      totalDeaths: user.totalDeaths,
      totalGames: user.totalGames,
      wins: user.wins,
    });
  } catch (err) {
    return res.status(401).json({ error: "Token không hợp lệ" });
  }
});

/** Bảng xếp hạng */
router.get("/leaderboard", (req: Request, res: Response) => {
  const leaderboard = db.getLeaderboard(20);
  return res.json(leaderboard);
});

/** Mua tank */
router.post("/buy-tank", (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: "Chưa đăng nhập" });

    const token = authHeader.replace("Bearer ", "");
    const decoded = jwt.verify(token, JWT_SECRET) as any;

    const { tankId, price } = req.body;
    const success = db.buyTank(decoded.userId, tankId, price);

    if (success) {
      const user = db.findUserById(decoded.userId)!;
      return res.json({ success: true, coins: user.coins, ownedTanks: user.ownedTanks });
    } else {
      return res.status(400).json({ error: "Không đủ vàng hoặc đã sở hữu" });
    }
  } catch (err) {
    return res.status(401).json({ error: "Token không hợp lệ" });
  }
});

export { router as authRouter, JWT_SECRET };
