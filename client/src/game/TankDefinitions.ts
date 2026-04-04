/**
 * Định nghĩa các loại Tank — Hệ thống 4 Skill (Q, W, E, R)
 * CHỈ SỐ CHUẨN GỐC BANG BANG (Hệ số lớn)
 */

export interface SkillInfo {
  name: string;
  description: string;
  cooldown: number;  // ms
  key: string;       // "Q" | "SPACE" | "E" | "R"
}

export interface TankDefinition {
  id: string;
  name: string;
  role: string;
  description: string;
  // === CHỈ SỐ CHIẾN ĐẤU CHUẨN GỐC ===
  hp: number;              // MÁU
  damage: number;          // CÔNG (Sức tấn công)
  penetration: number;     // XUYÊN (Xuyên giáp)
  physicalArmor: number;   // GIÁP VL (Giáp vật lý)
  energyShield: number;    // KHIÊN NL (Khiên năng lượng)
  speed: number;           // DI CHUYỂN
  shootCooldown: number;   // TỐC ĐỘ BẮN (ms giữa các phát — số nhỏ = bắn nhanh)
  bulletSpeed: number;     // TỐC ĐẠN
  range: number;           // TẦM BẮN
  // 4 Skills
  skillQ: SkillInfo;
  skillSpace: SkillInfo;
  skillE: SkillInfo;
  skillR: SkillInfo;
  // Legacy (backward compat)
  skillEName: string;
  skillEDescription: string;
  skillECooldown: number;
  // Màu sắc
  bodyColor: string;
  turretColor: string;
  accentColor: string;
}

export const TANK_DEFINITIONS: Record<string, TankDefinition> = {
  warrior: {
    id: "warrior", name: "Chiến Binh", role: "tank",
    description: "Bền bỉ, giáp dày. 4 kỹ năng phòng thủ mạnh mẽ.",
    hp: 3200, damage: 180, penetration: 30, physicalArmor: 160, energyShield: 100,
    speed: 140, shootCooldown: 400, bulletSpeed: 500, range: 280,
    skillQ: { name: "Đâm Khiên", description: "Lao ngắn + gây choáng kẻ địch", cooldown: 6000, key: "Q" },
    skillSpace: { name: "Tường Sắt", description: "Hồi 400 HP + giảm DMG nhận 3s", cooldown: 10000, key: "SPACE" },
    skillE: { name: "Khiên Sắt", description: "Hồi 250 HP cho bản thân", cooldown: 8000, key: "E" },
    skillR: { name: "Pháo Đài", description: "Bất tử 3s + bắn tự động 360°", cooldown: 25000, key: "R" },
    skillEName: "Khiên Sắt", skillEDescription: "Hồi 250 HP", skillECooldown: 8000,
    bodyColor: "#3f51b5", turretColor: "#283593", accentColor: "#7986cb",
  },
  assassin: {
    id: "assassin", name: "Sát Thủ", role: "dps",
    description: "Nhanh nhẹn, sát thương cao. Combo lướt + ẩn thân.",
    hp: 1800, damage: 320, penetration: 50, physicalArmor: 65, energyShield: 45,
    speed: 200, shootCooldown: 250, bulletSpeed: 700, range: 320,
    skillQ: { name: "Phi Thân", description: "Lướt nhanh về hướng di chuyển", cooldown: 4000, key: "Q" },
    skillSpace: { name: "Bom Khói", description: "Tàng hình 2s, tăng 30% tốc độ", cooldown: 10000, key: "SPACE" },
    skillE: { name: "Đâm Sau Lưng", description: "Phát bắn tiếp theo x3 DMG", cooldown: 6000, key: "E" },
    skillR: { name: "Vũ Điệu Bóng Tối", description: "3 lần dash liên tiếp gây DMG", cooldown: 20000, key: "R" },
    skillEName: "Phi Thân", skillEDescription: "Lướt nhanh", skillECooldown: 4000,
    bodyColor: "#d32f2f", turretColor: "#b71c1c", accentColor: "#ef5350",
  },
  support: {
    id: "support", name: "Hỗ Trợ", role: "support",
    description: "Hồi máu, buff đồng đội. Trụ cột của team.",
    hp: 2600, damage: 150, penetration: 20, physicalArmor: 110, energyShield: 130,
    speed: 155, shootCooldown: 350, bulletSpeed: 550, range: 300,
    skillQ: { name: "Hồi Phục", description: "Hồi 350 HP cho bản thân", cooldown: 6000, key: "Q" },
    skillSpace: { name: "Hào Quang", description: "Hồi 200 HP cho đồng đội gần", cooldown: 10000, key: "SPACE" },
    skillE: { name: "Trường Chậm", description: "Làm chậm kẻ địch trong vùng", cooldown: 8000, key: "E" },
    skillR: { name: "Hồi Sinh", description: "Bất tử 2s + hồi đầy HP", cooldown: 30000, key: "R" },
    skillEName: "Hồi Phục", skillEDescription: "Hồi 350 HP", skillECooldown: 6000,
    bodyColor: "#2e7d32", turretColor: "#1b5e20", accentColor: "#66bb6a",
  },
  sniper: {
    id: "sniper", name: "Xạ Thủ", role: "dps",
    description: "Bắn xa, damage cực cao. Một phát chí mạng.",
    hp: 1500, damage: 450, penetration: 65, physicalArmor: 50, energyShield: 40,
    speed: 145, shootCooldown: 800, bulletSpeed: 900, range: 500,
    skillQ: { name: "Tập Trung", description: "Phát bắn tiếp theo x2 DMG", cooldown: 7000, key: "Q" },
    skillSpace: { name: "Ngụy Trang", description: "Giảm kích thước + khó thấy 3s", cooldown: 10000, key: "SPACE" },
    skillE: { name: "Đạn Xuyên", description: "Đạn xuyên qua 2 mục tiêu", cooldown: 8000, key: "E" },
    skillR: { name: "Headshot", description: "1 phát x5 DMG, không thể né", cooldown: 25000, key: "R" },
    skillEName: "Tập Trung", skillEDescription: "x2 DMG", skillECooldown: 7000,
    bodyColor: "#5c6bc0", turretColor: "#3949ab", accentColor: "#9fa8da",
  },
  bomber: {
    id: "bomber", name: "Oanh Tạc", role: "tank",
    description: "Chậm nhưng đạn to, tàn phá diện rộng.",
    hp: 3000, damage: 280, penetration: 55, physicalArmor: 145, energyShield: 80,
    speed: 120, shootCooldown: 600, bulletSpeed: 400, range: 250,
    skillQ: { name: "Bom Chùm", description: "Bắn 5 viên đạn tỏa ra", cooldown: 6000, key: "Q" },
    skillSpace: { name: "Đặt Mìn", description: "Đặt mìn tại vị trí, nổ khi địch đến", cooldown: 10000, key: "SPACE" },
    skillE: { name: "Lửa Napalm", description: "Tạo vùng lửa gây DMG liên tục", cooldown: 8000, key: "E" },
    skillR: { name: "Thảm Bom", description: "Rải 10 đạn ngẫu nhiên quanh vùng", cooldown: 25000, key: "R" },
    skillEName: "Bom Chùm", skillEDescription: "5 viên tỏa ra", skillECooldown: 6000,
    bodyColor: "#f4511e", turretColor: "#bf360c", accentColor: "#ff8a65",
  },
  kurumi: {
    id: "kurumi", name: "Kurumi", role: "dps",
    description: "Thao túng thời gian, triệu hồi phân thân và kiểm soát chiến trường chớp nhoáng.",
    hp: 2101, damage: 275, penetration: 15, physicalArmor: 85, energyShield: 71,
    speed: 145, shootCooldown: 250, bulletSpeed: 750, range: 480,
    skillQ: { 
      name: "Đạn Ngưng Đọng", 
      description: "Bắn đạn thời gian trói chân kẻ địch.", 
      cooldown: 8000, 
      key: "Q" 
    },
    skillSpace: { 
      name: "Kết Giới Thời Gian", 
      description: "Tạo kết giới làm chậm mọi thứ của địch và Im Lặng 0.5s.", 
      cooldown: 30000, 
      key: "SPACE" 
    },
    skillE: { 
      name: "Viên Đạn Quang Ám", 
      description: "Đạn xuyên thấu (260% Công). Kích hoạt ngẫu nhiên Tăng tốc/Làm chậm/Hồi máu.", 
      cooldown: 5000, 
      key: "E" 
    },
    skillR: { 
      name: "Phân Thân Tinh Linh", 
      description: "Triệu hồi phân thân kế thừa 100% HP, nổ gây ST Xung quanh khi hết 8s.", 
      cooldown: 12000, 
      key: "R" 
    },
    skillEName: "Viên Đạn Quang Ám", skillEDescription: "Đạn xuyên thấu 260% Công", skillECooldown: 5000,
    bodyColor: "#111111", turretColor: "#990000", accentColor: "#ff3300",
  },
  ninja: {
    id: "ninja", name: "Ninja", role: "dps",
    description: "Bắn cực nhanh, linh hoạt. Teleport + phân thân.",
    hp: 1400, damage: 120, penetration: 35, physicalArmor: 55, energyShield: 60,
    speed: 210, shootCooldown: 150, bulletSpeed: 650, range: 290,
    skillQ: { name: "Tàng Hình", description: "Dịch chuyển về hướng nòng pháo", cooldown: 5000, key: "Q" },
    skillSpace: { name: "Phi Tiêu Bão", description: "Bắn 8 đạn tỏa 360°", cooldown: 8000, key: "SPACE" },
    skillE: { name: "Phân Thân", description: "Tạo bản sao đánh lạc hướng 3s", cooldown: 10000, key: "E" },
    skillR: { name: "Vũ Điệu Tử Thần", description: "Xoay bắn 360° liên tục 2s", cooldown: 20000, key: "R" },
    skillEName: "Tàng Hình", skillEDescription: "Teleport", skillECooldown: 5000,
    bodyColor: "#4a148c", turretColor: "#311b92", accentColor: "#b388ff",
  },
  blackpanther: {
    id: "blackpanther", name: "Black Panther", role: "fighter",
    description: "Báo Đen — Xông vào xé nát, thoắt ẩn thoắt hiện. Sát thủ cận chiến.",
    hp: 2801, damage: 245, penetration: 45, physicalArmor: 119, energyShield: 76,
    speed: 160, shootCooldown: 350, bulletSpeed: 600, range: 336,
    skillQ: { name: "Xuyên Giáp", description: "Bắn xuyên thấu x3 DMG", cooldown: 8000, key: "Q" },
    skillSpace: { name: "Vua Săn Bắn", description: "Biến mất → 7 đòn (272%→438% DMG + đẩy lùi)", cooldown: 25000, key: "SPACE" },
    skillE: { name: "Tập Kích", description: "Xung kích 2 lần (125%→165% DMG)", cooldown: 8000, key: "E" },
    skillR: { name: "Cuồng Nộ", description: "Dash 145% DMG → nhảy lùi → 5 đạn 194% DMG", cooldown: 6000, key: "R" },
    skillEName: "Cuồng Nộ", skillEDescription: "Dash + 5 đạn", skillECooldown: 6000,
    bodyColor: "#1a1a2e", turretColor: "#0d0d1a", accentColor: "#7c4dff",
  },
};

export const TANK_LIST = Object.values(TANK_DEFINITIONS);
