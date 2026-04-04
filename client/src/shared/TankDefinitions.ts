/**
 * Định nghĩa các loại Tank trong game
 * Mỗi tank có stats và skill riêng biệt
 */

export interface TankDefinition {
  id: string;
  name: string;
  role: string;        // "tank" | "dps" | "support"
  description: string;
  hp: number;
  speed: number;
  damage: number;
  shootCooldown: number;   // ms giữa mỗi phát bắn
  bulletSpeed: number;
  skillEName: string;
  skillEDescription: string;
  skillECooldown: number;  // ms
  // Màu sắc để render
  bodyColor: string;
  turretColor: string;
  accentColor: string;
}

export const TANK_DEFINITIONS: Record<string, TankDefinition> = {
  warrior: {
    id: "warrior",
    name: "Chiến Binh",
    role: "tank",
    description: "Bền bỉ, giáp dày. Kỹ năng Khiên giảm sát thương.",
    hp: 150,
    speed: 150,
    damage: 8,
    shootCooldown: 400,
    bulletSpeed: 500,
    skillEName: "Khiên Sắt",
    skillEDescription: "Giảm 50% sát thương nhận vào trong 3 giây",
    skillECooldown: 8000,
    bodyColor: "#3f51b5",
    turretColor: "#283593",
    accentColor: "#7986cb",
  },
  assassin: {
    id: "assassin",
    name: "Sát Thủ",
    role: "dps",
    description: "Nhanh nhẹn, sát thương cao. Kỹ năng Dash lướt nhanh.",
    hp: 80,
    speed: 250,
    damage: 15,
    shootCooldown: 250,
    bulletSpeed: 700,
    skillEName: "Phi Thân",
    skillEDescription: "Lướt nhanh về hướng di chuyển",
    skillECooldown: 4000,
    bodyColor: "#d32f2f",
    turretColor: "#b71c1c",
    accentColor: "#ef5350",
  },
  support: {
    id: "support",
    name: "Hỗ Trợ",
    role: "support",
    description: "Cân bằng. Kỹ năng hồi máu cho bản thân.",
    hp: 120,
    speed: 180,
    damage: 10,
    shootCooldown: 350,
    bulletSpeed: 550,
    skillEName: "Hồi Phục",
    skillEDescription: "Hồi 30 HP cho bản thân",
    skillECooldown: 6000,
    bodyColor: "#2e7d32",
    turretColor: "#1b5e20",
    accentColor: "#66bb6a",
  },
};

export const TANK_LIST = Object.values(TANK_DEFINITIONS);
