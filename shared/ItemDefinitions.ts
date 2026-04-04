/**
 * ItemDefinitions.ts
 * Nơi định nghĩa toàn bộ dữ liệu tĩnh (Static Data) của các Vật phẩm trong game Bang Bang.
 * Dùng chung cho cả Server tính toán chỉ số và Client hiển thị hình ảnh.
 */

export type ItemType = "currency" | "material" | "equipment" | "blueprint" | "chest";
export type EquipSlot = "turret" | "armor" | "treads" | "engine" | "radar" | "core" | "none";
export type ItemRarity = "white" | "green" | "blue" | "purple" | "orange" | "red";

export interface ItemStats {
  damage?: number;
  hp?: number;
  speed?: number;
  cooldownReduction?: number; // % giảm hồi chiêu
}

export interface ItemDefinition {
  id: string;
  name: string;
  type: ItemType;
  rarity: ItemRarity;
  description: string;
  
  // Dành riêng cho trang bị
  equipSlot?: EquipSlot;
  baseStats?: ItemStats;
  maxEnhancement?: number; // Số + tối đa (Vd: +15)

  // Kinh tế
  buyPrice?: { type: "gold" | "silver" | "coupon", amount: number }; // Giá mua trong shop
  sellPrice?: number; // Số Bạc (Silver) nhận được khi bán
  
  iconUrl?: string;
}

export const ITEM_DATABASE: Record<string, ItemDefinition> = {
  // ==========================================
  // TIỀN TỆ (Currencies)
  // ==========================================
  "cur_silver": {
    id: "cur_silver",
    name: "Bạc",
    type: "currency",
    rarity: "white",
    description: "Khối bạc vụn nhặt được từ phế liệu. Dùng để cường hóa trang bị.",
  },
  "cur_gold": {
    id: "cur_gold",
    name: "Vàng",
    type: "currency",
    rarity: "green",
    description: "Đồng tiền trao đổi chính của Liên Minh. Dùng mua xe tăng và thăng cấp.",
  },

  // ==========================================
  // NGUYÊN LIỆU (Materials)
  // ==========================================
  "mat_crystal_1": {
    id: "mat_crystal_1",
    name: "Pha Lê Phổ Thông",
    type: "material",
    rarity: "white",
    description: "Năng lượng yếu ớt. Nguyên liệu thiết yếu để tiến hóa xe tăng từ Trắng lên Xanh Lá.",
    buyPrice: { type: "silver", amount: 2000 },
    sellPrice: 500,
  },
  "mat_crystal_2": {
    id: "mat_crystal_2",
    name: "Pha Lê Ưu Tú",
    type: "material",
    rarity: "green",
    description: "Phát ra tia sáng xanh lục. Dùng để tiến hóa xe tăng lên Lam.",
    buyPrice: { type: "silver", amount: 10000 },
    sellPrice: 2000,
  },
  "mat_core_fire": {
    id: "mat_core_fire",
    name: "Lõi Năng Lượng Đỏ",
    type: "material",
    rarity: "blue",
    description: "Nguyên liệu tiến cấp dành riêng cho các dòng Xe Tăng Hỏa Lực (DPS).",
    buyPrice: { type: "gold", amount: 50 },
    sellPrice: 5000,
  },

  // ==========================================
  // TRANG BỊ CƠ BẢN (Equipments)
  // ==========================================
  // 1. TURRET (Nòng Pháo - Tăng Đam)
  "eq_turret_novice": {
    id: "eq_turret_novice",
    name: "Nòng Pháo Gỉ Sét",
    type: "equipment",
    equipSlot: "turret",
    rarity: "white",
    description: "Nòng pháo cũ kĩ, bắn được là hên rồi.",
    baseStats: { damage: 2 },
    maxEnhancement: 5,
    buyPrice: { type: "silver", amount: 5000 },
    sellPrice: 1000,
  },
  "eq_turret_elite": {
    id: "eq_turret_elite",
    name: "Nòng Pháo Laser Xanh",
    type: "equipment",
    equipSlot: "turret",
    rarity: "blue",
    description: "Nòng pháo gia công từ năng lượng hạt nhân. Sát thương vượt trội.",
    baseStats: { damage: 15 },
    maxEnhancement: 10,
    buyPrice: { type: "gold", amount: 120 },
    sellPrice: 25000,
  },

  // 2. ARMOR (Thiết giáp - Tăng Máu)
  "eq_armor_novice": {
    id: "eq_armor_novice",
    name: "Giáp Sắt Vụn",
    type: "equipment",
    equipSlot: "armor",
    rarity: "white",
    description: "Gắn vài tấm nhôm cho đẹp đội hình.",
    baseStats: { hp: 20 },
    maxEnhancement: 5,
    buyPrice: { type: "silver", amount: 5000 },
    sellPrice: 1000,
  },
  "eq_armor_elite": {
    id: "eq_armor_elite",
    name: "Thiết Giáp Titan",
    type: "equipment",
    equipSlot: "armor",
    rarity: "blue",
    description: "Đỡ được cả đạn pháo cực đại.",
    baseStats: { hp: 150 },
    maxEnhancement: 10,
    buyPrice: { type: "gold", amount: 150 },
    sellPrice: 30000,
  },

  // 3. ENGINE (Động cơ - Tăng Tốc)
  "eq_engine_novice": {
    id: "eq_engine_novice",
    name: "Động Cơ Dầu",
    type: "equipment",
    equipSlot: "engine",
    rarity: "white",
    description: "Chạy kêu lạch cạch lạch cạch.",
    baseStats: { speed: 5 },
    maxEnhancement: 5,
  },

  // ==========================================
  // RƯƠNG (Chests - Gacha)
  // ==========================================
  "chest_random_tank": {
    id: "chest_random_tank",
    name: "Rương Sắt Khởi Đầu",
    type: "chest",
    rarity: "purple",
    description: "Mở ra ngẫu nhiên 1 bản vẽ hoặc xe tăng cơ bản. 5% tỉ lệ ra xe ngon.",
    buyPrice: { type: "coupon", amount: 50 },
  }
};

/** Lấy thông tin thuộc tính của Item */
export function getItem(itemId: string): ItemDefinition | undefined {
  return ITEM_DATABASE[itemId];
}
