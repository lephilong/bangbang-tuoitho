import { Router } from "express";
import { db } from "../database/Database";

export const inventoryRouter = Router();

// Loot Tables cho các loại hòm
const LOOT_TABLES: Record<string, { id: string, name: string, type: "tank" | "item", weight: number }[]> = {
  "hop_truyen_tranh": [
    { id: "tank_ninja", name: "Tank Ninja (Naruto)", type: "tank", weight: 2 },
    { id: "tank_bomber", name: "Tank Oanh Tạc", type: "tank", weight: 8 },
    { id: "mat_vang", name: "Mảnh Vàng", type: "item", weight: 20 },
    { id: "mat_bac", name: "Mảnh Bạc", type: "item", weight: 30 },
    { id: "mat_lua", name: "Mảnh Lửa", type: "item", weight: 40 },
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

// === LOOT TABLE CHO TRỨNG TANK ===
const EGG_LOOT_TABLES: Record<string, {
  tankId: string,
  tankName: string,
  tankImage: string,
  fragmentId: string,
  fragmentName: string,
  fragmentsNeeded: number,
  rewards: { id: string, name: string, icon: string, type: "fragment" | "material" | "tank", minQty: number, maxQty: number, weight: number }[]
}> = {
  "egg_blackpanther": {
    tankId: "blackpanther",
    tankName: "Black Panther",
    tankImage: "/assets/BlackPantherbg.png",
    fragmentId: "manh_blackpanther",
    fragmentName: "Mảnh Black Panther",
    fragmentsNeeded: 100,
    rewards: [
      { id: "blackpanther", name: "Tank Black Panther", icon: "🐆", type: "tank", minQty: 1, maxQty: 1, weight: 3 },
      { id: "manh_blackpanther", name: "Mảnh Black Panther", icon: "🔮", type: "fragment", minQty: 5, maxQty: 20, weight: 30 },
      { id: "thuy_tinh_moonlight", name: "Thủy Tinh Moonlight", icon: "🌙", type: "material", minQty: 50, maxQty: 200, weight: 25 },
      { id: "thach_anh_mat_troi", name: "Thạch Anh Mặt Trời", icon: "☀️", type: "material", minQty: 50, maxQty: 200, weight: 25 },
      { id: "mat_vang", name: "Mảnh Vàng", icon: "🌟", type: "material", minQty: 30, maxQty: 150, weight: 17 },
    ]
  },
  "egg_kurumi": {
    tankId: "kurumi",
    tankName: "Kurumi Tokisaki",
    tankImage: "/assets/Kurumi.png",
    fragmentId: "manh_kurumi",
    fragmentName: "Mảnh Kurumi",
    fragmentsNeeded: 100,
    rewards: [
      { id: "kurumi", name: "Tank Kurumi", icon: "⏳", type: "tank", minQty: 1, maxQty: 1, weight: 3 },
      { id: "manh_kurumi", name: "Mảnh Kurumi", icon: "🔮", type: "fragment", minQty: 5, maxQty: 20, weight: 30 },
      { id: "thuy_tinh_moonlight", name: "Thủy Tinh Moonlight", icon: "🌙", type: "material", minQty: 50, maxQty: 200, weight: 25 },
      { id: "thach_anh_mat_troi", name: "Thạch Anh Mặt Trời", icon: "☀️", type: "material", minQty: 50, maxQty: 200, weight: 25 },
      { id: "mat_vang", name: "Mảnh Vàng", icon: "🌟", type: "material", minQty: 30, maxQty: 150, weight: 17 },
    ]
  },
  "egg_naruto": {
    tankId: "naruto",
    tankName: "Cửu Vĩ Naruto",
    tankImage: "/assets/Naruto.png",
    fragmentId: "manh_naruto",
    fragmentName: "Mảnh Naruto",
    fragmentsNeeded: 100,
    rewards: [
      { id: "naruto", name: "Tank Cửu Vĩ Naruto", icon: "🦊", type: "tank", minQty: 1, maxQty: 1, weight: 1 },
      { id: "manh_naruto", name: "Mảnh Naruto", icon: "🍃", type: "fragment", minQty: 1, maxQty: 2, weight: 32 },
      { id: "thuy_tinh_moonlight", name: "Thủy Tinh Moonlight", icon: "🌙", type: "material", minQty: 50, maxQty: 200, weight: 25 },
      { id: "thach_anh_mat_troi", name: "Thạch Anh Mặt Trời", icon: "☀️", type: "material", minQty: 50, maxQty: 200, weight: 25 },
      { id: "mat_vang", name: "Mảnh Vàng", icon: "🌟", type: "material", minQty: 30, maxQty: 150, weight: 17 },
    ]
  }
};

function rollLoot(boxId: string) {
  const table = LOOT_TABLES[boxId];
  if (!table) return null;
  const totalWeight = table.reduce((sum, item) => sum + item.weight, 0);
  let random = Math.random() * totalWeight;
  for (const item of table) {
    if (random < item.weight) return item;
    random -= item.weight;
  }
  return table[table.length - 1];
}

/** Quay 1 phần thưởng từ trứng tank */
function rollEggReward(eggId: string, ownedTanks: string[]) {
  const table = EGG_LOOT_TABLES[eggId];
  if (!table) return null;

  // Nếu đã sở hữu tank, loại bỏ phần thưởng tank ra khỏi pool
  let pool = table.rewards;
  if (ownedTanks.includes(table.tankId)) {
    pool = pool.filter(r => r.type !== "tank");
  }

  const totalWeight = pool.reduce((sum, r) => sum + r.weight, 0);
  let random = Math.random() * totalWeight;

  for (const reward of pool) {
    if (random < reward.weight) {
      const qty = reward.minQty + Math.floor(Math.random() * (reward.maxQty - reward.minQty + 1));
      return { ...reward, qty };
    }
    random -= reward.weight;
  }
  const fallback = pool[pool.length - 1];
  return { ...fallback, qty: fallback.minQty };
}

// === MỞ HỘP THƯỜNG ===
inventoryRouter.post("/open", (req, res) => {
  const { username, boxId } = req.body;
  if (!username || !boxId) return res.status(400).json({ success: false, error: "Missing parameters" });

  const user = db.findUserByUsername(username);
  if (!user) return res.status(404).json({ success: false, error: "User not found" });
  if (!user.inventory[boxId] || user.inventory[boxId] <= 0) return res.status(400).json({ success: false, error: "Bạn không sở hữu hộp này!" });
  if (!LOOT_TABLES[boxId]) return res.status(400).json({ success: false, error: "Hộp này không thể mở." });

  user.inventory[boxId] -= 1;
  if (user.inventory[boxId] === 0) delete user.inventory[boxId];

  const reward = rollLoot(boxId);
  if (!reward) return res.status(500).json({ success: false, error: "Lỗi hệ thống." });

  let isJackpot = false;
  if (reward.type === "tank") {
    if (!user.ownedTanks.includes(reward.id)) {
      user.ownedTanks.push(reward.id);
    } else {
      user.silver += 2000;
      reward.name += " (Đã sở hữu, đền bù 2000 Bạc)";
    }
    isJackpot = true;
  } else {
    if (!user.inventory[reward.id]) user.inventory[reward.id] = 0;
    user.inventory[reward.id] += 1;
  }

  db.save();
  return res.json({
    success: true, reward, isJackpot,
    updatedUser: { coins: user.coins, silver: user.silver, diamonds: user.diamonds, inventory: user.inventory, ownedTanks: user.ownedTanks }
  });
});

// === MỞ TRỨNG TANK — Gacha 3 phần thưởng cùng lúc ===
inventoryRouter.post("/open-egg", (req, res) => {
  const { username, eggId } = req.body;
  if (!username || !eggId) return res.status(400).json({ success: false, error: "Missing parameters" });

  const user = db.findUserByUsername(username);
  if (!user) return res.status(404).json({ success: false, error: "User not found" });

  const eggTable = EGG_LOOT_TABLES[eggId];
  if (!eggTable) return res.status(400).json({ success: false, error: "Trứng không hợp lệ!" });

  const quantity = req.body.quantity || 1;
  if (quantity < 1) return res.status(400).json({ success: false, error: "Invalid quantity" });

  const currentEggs = user.inventory[eggId] || 0;
  if (currentEggs < quantity) return res.status(400).json({ success: false, error: "Không đủ trứng để mở!" });

  user.inventory[eggId] -= quantity;
  if (user.inventory[eggId] <= 0) delete user.inventory[eggId];

  // Quay 3 phần thưởng * quantity lần
  const aggregatedRewards: Record<string, any> = {};
  let gotTank = false;
  let gotTankName = "";

  for (let q = 0; q < quantity; q++) {
    for (let i = 0; i < 3; i++) {
      const reward = rollEggReward(eggId, user.ownedTanks);
      if (!reward) continue;

      if (reward.type === "tank") {
        if (!user.ownedTanks.includes(reward.id)) {
          user.ownedTanks.push(reward.id);
          gotTank = true;
          gotTankName = reward.name;
        }
      } else {
        if (!user.inventory[reward.id]) user.inventory[reward.id] = 0;
        user.inventory[reward.id] += reward.qty;
      }

      // Aggregate for UI
      if (!aggregatedRewards[reward.id]) {
        aggregatedRewards[reward.id] = { id: reward.id, name: reward.name, icon: reward.icon, type: reward.type, qty: 0 };
      }
      aggregatedRewards[reward.id].qty += reward.qty || 1;
    }
  }

  const rewards = Object.values(aggregatedRewards);

  // Tự động ghép 100 mảnh → nhận tank
  let autoUnlocked = false;
  let autoUnlockedTankName = "";
  const fragCount = user.inventory[eggTable.fragmentId] || 0;
  if (fragCount >= eggTable.fragmentsNeeded && !user.ownedTanks.includes(eggTable.tankId)) {
    user.inventory[eggTable.fragmentId] -= eggTable.fragmentsNeeded;
    if (user.inventory[eggTable.fragmentId] <= 0) delete user.inventory[eggTable.fragmentId];
    user.ownedTanks.push(eggTable.tankId);
    autoUnlocked = true;
    autoUnlockedTankName = eggTable.tankName;
  }

  db.save();

  return res.json({
    success: true, rewards, gotTank, gotTankName,
    autoUnlocked, autoUnlockedTankName,
    tankImage: eggTable.tankImage,
    fragmentCount: user.inventory[eggTable.fragmentId] || 0,
    fragmentsNeeded: eggTable.fragmentsNeeded,
    updatedUser: { coins: user.coins, silver: user.silver, diamonds: user.diamonds, inventory: user.inventory, ownedTanks: user.ownedTanks }
  });
});

// === GHÉP MẢNH TANK ===
inventoryRouter.post("/merge", (req, res) => {
  const { username, fragmentId } = req.body;
  if (!username || !fragmentId) return res.status(400).json({ success: false, error: "Missing parameters" });

  const user = db.findUserByUsername(username);
  if (!user) return res.status(404).json({ success: false, error: "User not found" });

  // Xác định tankId tương ứng với fragmentId
  // Format: manh_XYZ -> XYZ
  if (!fragmentId.startsWith("manh_")) {
     return res.status(400).json({ success: false, error: "Vật phẩm này không phải là mảnh Tank!" });
  }

  const targetTankId = fragmentId.replace("manh_", "");
  
  if (user.ownedTanks.includes(targetTankId)) {
     return res.status(400).json({ success: false, error: "Bạn đã sở hữu Tank này rồi!" });
  }

  const ownedFrags = user.inventory[fragmentId] || 0;
  if (ownedFrags < 100) {
     return res.status(400).json({ success: false, error: `Cần 100 mảnh, bạn chỉ có ${ownedFrags} mảnh!` });
  }

  // Tiền hành ghép
  user.inventory[fragmentId] -= 100;
  if (user.inventory[fragmentId] <= 0) delete user.inventory[fragmentId];
  
  user.ownedTanks.push(targetTankId);
  db.save();

  return res.json({
    success: true,
    tankId: targetTankId,
    message: "Ghép thành công Tank Vĩnh Viễn!",
    updatedUser: { coins: user.coins, silver: user.silver, diamonds: user.diamonds, inventory: user.inventory, ownedTanks: user.ownedTanks }
  });
});

// === SỬ DỤNG VẬT PHẨM ===
inventoryRouter.post("/use", (req, res) => {
  const { username, itemId, quantity } = req.body;
  if (!username || !itemId || !quantity) return res.status(400).json({ success: false, error: "Missing parameters" });

  const user = db.findUserByUsername(username);
  if (!user) return res.status(404).json({ success: false, error: "User not found" });

  const owned = user.inventory[itemId] || 0;
  if (owned < quantity) return res.status(400).json({ success: false, error: "Không đủ vật phẩm!" });

  user.inventory[itemId] -= quantity;
  if (user.inventory[itemId] <= 0) delete user.inventory[itemId];
  db.save();

  return res.json({
    success: true,
    updatedUser: { coins: user.coins, silver: user.silver, diamonds: user.diamonds, inventory: user.inventory, ownedTanks: user.ownedTanks }
  });
});
