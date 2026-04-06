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
  naruto: {
    id: "naruto",
    name: "Cửu Vĩ Naruto",
    role: "dps",
    description: "Ninja huyền thoại. Sử dụng Rasen, Phân Thân và Phong Độn Rasengan để hủy diệt kẻ thù.",
    hp: 2200,
    speed: 160,
    damage: 250,
    shootCooldown: 500,
    bulletSpeed: 700,
    skillEName: "Rasen",
    skillEDescription: "Lướt tới & định thân 1s",
    skillECooldown: 8000,
    bodyColor: "#ff8f00",
    turretColor: "#e65100",
    accentColor: "#ffb74d",
  },
  kurumi: {
    id: "kurumi",
    name: "Kurumi",
    role: "dps",
    description: "Thao túng thời gian, triệu hồi phân thân.",
    hp: 2101,
    speed: 145,
    damage: 275,
    shootCooldown: 250,
    bulletSpeed: 750,
    skillEName: "Viên Đạn Quang Ám",
    skillEDescription: "Đạn xuyên thấu (260% Công)",
    skillECooldown: 5000,
    bodyColor: "#111111",
    turretColor: "#990000",
    accentColor: "#ff3300",
  },

};

export const TANK_LIST = Object.values(TANK_DEFINITIONS);
