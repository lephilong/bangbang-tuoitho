import fs from "fs";
import path from "path";

/**
 * Database đơn giản dùng JSON file
 * Prototype — sẽ migrate sang PostgreSQL khi deploy
 */

export interface UserRecord {
  id: string;
  username: string;
  passwordHash: string;
  displayName: string;
  createdAt: number;
  lastLogin: number;
  // Stats
  totalKills: number;
  totalDeaths: number;
  totalGames: number;
  wins: number;
  // Economy
  coins: number;
  diamonds: number;
  silver: number;
  energy: number;
  // Progression
  level: number;
  exp: number;
  rank: string;       // "Bronze" | "Silver" | "Gold" | "Platinum" | "Diamond"
  // Inventory
  inventory: Record<string, number>;
  ownedTanks: string[];  // ["warrior", "assassin", ...]
  selectedTank: string;
}

interface Database {
  users: UserRecord[];
}

const DB_PATH = path.join(__dirname, "../../data/database.json");

class JsonDatabase {
  private data: Database = { users: [] };

  constructor() {
    this.load();
  }

  private load() {
    try {
      const dir = path.dirname(DB_PATH);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

      if (fs.existsSync(DB_PATH)) {
        const raw = fs.readFileSync(DB_PATH, "utf-8");
        this.data = JSON.parse(raw);
        console.log(`📦 Database loaded: ${this.data.users.length} users`);
      } else {
        this.save();
        console.log("📦 Database created (empty)");
      }
    } catch (err) {
      console.error("❌ DB load error:", err);
      this.data = { users: [] };
    }
  }

  save() {
    try {
      const dir = path.dirname(DB_PATH);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(DB_PATH, JSON.stringify(this.data, null, 2));
    } catch (err) {
      console.error("❌ DB save error:", err);
    }
  }

  // === USER OPERATIONS ===

  getAllUsers(): UserRecord[] {
    return this.data.users;
  }

  findUserByUsername(username: string): UserRecord | undefined {
    return this.data.users.find(u => u.username.toLowerCase() === username.toLowerCase());
  }

  findUserById(id: string): UserRecord | undefined {
    return this.data.users.find(u => u.id === id);
  }

  createUser(username: string, passwordHash: string, displayName: string): UserRecord {
    const user: UserRecord = {
      id: `user_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
      username,
      passwordHash,
      displayName,
      createdAt: Date.now(),
      lastLogin: Date.now(),
      totalKills: 0,
      totalDeaths: 0,
      totalGames: 0,
      wins: 0,
      coins: 500,       // Vàng khởi đầu
      diamonds: 10,     // Kim cương khởi đầu
      silver: 20000,    // 2 Tịch Bạc cơ bản
      energy: 120,
      level: 1,
      exp: 0,
      rank: "Bronze",
      inventory: {
        "mat_crystal_1": 10,
        "eq_turret_novice": 1
      },
      ownedTanks: ["blackpanther", "warrior", "assassin", "support"],  // Black panther luôn miễn phí để ae test
      selectedTank: "blackpanther",
    };

    this.data.users.push(user);
    this.save();
    return user;
  }

  updateUser(id: string, updates: Partial<UserRecord>) {
    const user = this.findUserById(id);
    if (user) {
      Object.assign(user, updates);
      this.save();
    }
  }

  /** Cập nhật stats sau trận đấu */
  updateAfterGame(userId: string, kills: number, deaths: number, won: boolean) {
    const user = this.findUserById(userId);
    if (!user) return;

    user.totalKills += kills;
    user.totalDeaths += deaths;
    user.totalGames++;
    if (won) user.wins++;

    // EXP = 10 * kills + 5 * (win bonus)
    const expGain = kills * 10 + (won ? 50 : 10);
    user.exp += expGain;

    // Level up: 100 EXP mỗi level
    while (user.exp >= user.level * 100) {
      user.exp -= user.level * 100;
      user.level++;
      user.coins += 100;  // Thưởng level up
    }

    // Rank theo level
    if (user.level >= 30) user.rank = "Diamond";
    else if (user.level >= 20) user.rank = "Platinum";
    else if (user.level >= 12) user.rank = "Gold";
    else if (user.level >= 5) user.rank = "Silver";
    else user.rank = "Bronze";

    // Coins: 2 coin/kill, 20 coin/win
    user.coins += kills * 2 + (won ? 20 : 5);

    user.lastLogin = Date.now();
    this.save();
  }

  /** Mua tank */
  buyTank(userId: string, tankId: string, price: number): boolean {
    const user = this.findUserById(userId);
    if (!user) return false;
    if (user.ownedTanks.includes(tankId)) return false;
    if (user.coins < price) return false;

    user.coins -= price;
    user.ownedTanks.push(tankId);
    this.save();
    return true;
  }

  getLeaderboard(limit: number = 10): Partial<UserRecord>[] {
    return [...this.data.users]
      .sort((a, b) => b.totalKills - a.totalKills)
      .slice(0, limit)
      .map(u => ({
        displayName: u.displayName,
        totalKills: u.totalKills,
        totalDeaths: u.totalDeaths,
        level: u.level,
        rank: u.rank,
        wins: u.wins,
      }));
  }
}

export const db = new JsonDatabase();
