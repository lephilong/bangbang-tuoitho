import { Router } from "express";
import { db } from "../database/Database";

export const inventoryRouter = Router();

// Loot Tables cho các loại hòm
const LOOT_TABLES: Record<string, { id: string, name: string, type: "tank" | "item", weight: number }[]> = {
  "hop_truyen_tranh": [
    { id: "tank_ninja", name: "Tank Ninja (Naruto)", type: "tank", weight: 2 }, // 2% 
    { id: "tank_bomber", name: "Tank Oanh Tạc", type: "tank", weight: 8 },      // 8%
    { id: "mat_vang", name: "Mảnh Vàng", type: "item", weight: 20 },            // 20%
    { id: "mat_bac", name: "Mảnh Bạc", type: "item", weight: 30 },              // 30%
    { id: "mat_lua", name: "Mảnh Lửa", type: "item", weight: 40 },              // 40%
  ],
  "hop_sasuke": [
    { id: "tank_assassin", name: "Tank Sát Thủ (Sasuke)", type: "tank", weight: 3 },
    { id: "mat_vang", name: "Mảnh Vàng", type: "item", weight: 37 },
    { id: "mat_bac", name: "Mảnh Bạc", type: "item", weight: 60 },
  ],
  "hop_joker": [
    { id: "tank_bomber", name: "Tank Joker", type: "tank", weight: 5 },
    { id: "mat_bac", name: "Mảnh Bạc", type: "item", weight: 95 },
  ]
};

function rollLoot(boxId: string) {
  const table = LOOT_TABLES[boxId];
  if (!table) return null;

  const totalWeight = table.reduce((sum, item) => sum + item.weight, 0);
  let random = Math.random() * totalWeight;

  for (const item of table) {
    if (random < item.weight) {
      return item;
    }
    random -= item.weight;
  }
  return table[table.length - 1]; // Fallback an toàn
}

inventoryRouter.post("/open", (req, res) => {
  const { username, boxId } = req.body;

  if (!username || !boxId) {
    return res.status(400).json({ success: false, error: "Missing parameters" });
  }

  const user = db.findUserByUsername(username);
  if (!user) {
    return res.status(404).json({ success: false, error: "User not found" });
  }

  // Kiểm tra xem người dùng có hộp này không
  if (!user.inventory[boxId] || user.inventory[boxId] <= 0) {
    return res.status(400).json({ success: false, error: "Bạn không sở hữu hộp này!" });
  }

  // Lấy bảng loot
  if (!LOOT_TABLES[boxId]) {
    return res.status(400).json({ success: false, error: "Hộp này không thể mở hoặc chưa có dữ liệu gacha." });
  }

  // Trừ hộp
  user.inventory[boxId] -= 1;
  if (user.inventory[boxId] === 0) {
    delete user.inventory[boxId];
  }

  // Quay đồ
  const reward = rollLoot(boxId);
  if (!reward) {
    return res.status(500).json({ success: false, error: "Lỗi hệ thống khi quay đồ." });
  }

  // Cộng phần thưởng
  let isJackpot = false;
  if (reward.type === "tank") {
    if (!user.ownedTanks.includes(reward.id)) {
      user.ownedTanks.push(reward.id);
    } else {
      // Đã có tank này, bù bằng 2000 Bạc
      user.silver += 2000;
      reward.name += " (Đã sở hữu, đền bù 2000 Bạc)";
    }
    isJackpot = true; // Thông báo kênh VIP nếu ra tank
  } else {
    if (!user.inventory[reward.id]) user.inventory[reward.id] = 0;
    user.inventory[reward.id] += 1;
  }

  db.save();

  return res.json({
    success: true,
    reward: reward,
    isJackpot: isJackpot,
    updatedUser: {
      coins: user.coins,
      silver: user.silver,
      diamonds: user.diamonds,
      inventory: user.inventory,
      ownedTanks: user.ownedTanks
    }
  });
});
