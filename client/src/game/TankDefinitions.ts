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
      type: "kurumi_quang_am",
      name: "Viên Đạn Quang Ám", 
      description: "Đạn xuyên thấu (260% Công). Kích hoạt ngẫu nhiên Tăng tốc/Làm chậm/Hồi máu.", 
      cooldown: 5000, 
      key: "E" 
    },
    skillR: { 
      type: "kurumi_phan_than",
      name: "Phân Thân Tinh Linh", 
      description: "Triệu hồi phân thân kế thừa 100% HP, nổ gây ST Xung quanh khi hết 8s.", 
      cooldown: 12000, 
      key: "R" 
    },
    skillEName: "Viên Đạn Quang Ám", skillEDescription: "Đạn xuyên thấu 260% Công", skillECooldown: 5000,
    bodyColor: "#111111", turretColor: "#990000", accentColor: "#ff3300",
  },
  naruto: {
    id: "naruto", name: "Cửu Vĩ Naruto", role: "dps",
    description: "Ninja huyền thoại. Sử dụng Rasen, Phân Thân và Phong Độn Rasengan để hủy diệt kẻ thù.",
    hp: 2200, damage: 250, penetration: 35, physicalArmor: 80, energyShield: 60,
    speed: 160, shootCooldown: 500, bulletSpeed: 700, range: 450,
    skillQ: { 
      type: "naruto_chakra",
      name: "Chakra", 
      description: "Hồi 50 Chakra và tăng 100% tốc độ di chuyển", 
      cooldown: 15000, 
      key: "Q" 
    },
    skillSpace: { 
      type: "naruto_rasen_shuriken",
      name: "Phong Độn·Rasengan", 
      description: "Tụ lực 0.5s ném Rasengan (350% ST), câm lặng 1s. Kẻ địch trong vùng chịu 50% ST/0.5s + giảm 50% tốc chạy. Tăng 50% ST Công Thường lên mục tiêu.", 
      cooldown: 25000, 
      key: "SPACE" 
    },
    skillE: { 
      type: "naruto_phan_than_dan",
      name: "Đạn Tứ Phân Thân", 
      description: "Giảm 50% ST nhận vào (2.5s). 4 đòn công tiếp theo thành [Phân Thân Liên Đạn] xuyên thấu, giảm tốc mục tiêu 25% (1.5s). Trúng 4 lần hất bay 1s + 10% ST sinh lực.", 
      cooldown: 8000, 
      key: "E" 
    },
    skillR: { 
      type: "naruto_rasen",
      name: "Rasen", 
      description: "Lướt tới mục tiêu (196% ST), định thân 1s, nảy lùi lại, tăng 50% tốc độ (3s).", 
      cooldown: 8000, 
      key: "R" 
    },
    skillEName: "Rasen", skillEDescription: "Lướt tới & định thân 1s", skillECooldown: 8000,
    bodyColor: "#ff8f00", turretColor: "#e65100", accentColor: "#ffb74d",
  },

  blackpanther: {
    id: "blackpanther", name: "Black Panther", role: "fighter",
    description: "Báo Đen — Xông vào xé nát, thoắt ẩn thoắt hiện. Sát thủ cận chiến.",
    hp: 2801, damage: 245, penetration: 45, physicalArmor: 119, energyShield: 76,
    speed: 160, shootCooldown: 350, bulletSpeed: 600, range: 336,
    skillQ: { type: "bp_xuyen_giap", name: "Xuyên Giáp", description: "Bắn xuyên thấu x3 DMG", cooldown: 8000, key: "Q" },
    skillSpace: { type: "bp_vua_san_ban", name: "Vua Săn Bắn", description: "Biến mất → 7 đòn (272%→438% DMG + đẩy lùi)", cooldown: 25000, key: "SPACE" },
    skillE: { type: "bp_tap_kich", name: "Tập Kích", description: "Xung kích 2 lần (125%→165% DMG)", cooldown: 8000, key: "E" },
    skillR: { type: "bp_cuong_no", name: "Cuồng Nộ", description: "Dash 145% DMG → nhảy lùi → 5 đạn 194% DMG", cooldown: 6000, key: "R" },
    skillEName: "Cuồng Nộ", skillEDescription: "Dash + 5 đạn", skillECooldown: 6000,
    bodyColor: "#1a1a2e", turretColor: "#0d0d1a", accentColor: "#7c4dff",
  },
};

export const TANK_LIST = Object.values(TANK_DEFINITIONS);
