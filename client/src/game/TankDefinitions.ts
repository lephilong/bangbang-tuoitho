/**
 * Định nghĩa các loại Tank — Hệ thống 4 Skill (Q, W, E, R)
 * CHỈ SỐ CHUẨN GỐC BANG BANG (Hệ số lớn)
 */

export interface SkillInfo {
  name: string;
  description: string;
  cooldown: number;  // ms
  key: string;       // "Q" | "SPACE" | "E" | "R"
  type?: string;     // Mã định danh vật lý của Server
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
  trieuvan: {
    id: "trieuvan", name: "Triệu Vân", role: "fighter",
    description: "Thường Sơn Triệu Tử Long. Bạch Long Thương vạn người không địch nổi, dũng mãnh giữa muôn vòng binh.",
    hp: 2900, damage: 290, penetration: 55, physicalArmor: 130, energyShield: 80,
    speed: 155, shootCooldown: 400, bulletSpeed: 800, range: 400,
    skillQ: { 
      type: "tv_q", name: "Long Đảm", 
      description: "Tăng 40% Tốc đánh và 30% Tốc chạy trong 5s.", 
      cooldown: 12000, key: "Q" 
    },
    skillSpace: { 
      type: "tv_space", name: "Long Nha Đột", 
      description: "Cầm thương lướt tới đâm liên hoàn (x3 ST) xuyên qua kẻ địch.", 
      cooldown: 8000, key: "SPACE" 
    },
    skillE: { 
      type: "tv_e", name: "Phá Quân", 
      description: "Vung thương tạo lốc xoáy hất văng mọi kẻ địch xung quanh.", 
      cooldown: 10000, key: "E" 
    },
    skillR: { 
      type: "tv_r", name: "Chân Long Xuất Thế", 
      description: "Phóng Bạch Long càn quét chiến trường gây sát thương cực lớn.", 
      cooldown: 25000, key: "R" 
    },
    skillEName: "Phá Quân", skillEDescription: "Hất tung", skillECooldown: 10000,
    bodyColor: "#eeeeee", turretColor: "#ffffff", accentColor: "#00bcd4",
  },

  gundam: {
    id: "gundam", name: "Gundam", role: "marksman",
    description: "Chiến giáp không gian. Sở hữu hệ thống pháo chùm và phản lực siêu tốc.",
    hp: 2500, damage: 320, penetration: 60, physicalArmor: 90, energyShield: 120,
    speed: 160, shootCooldown: 300, bulletSpeed: 1100, range: 450,
    skillQ: { 
      type: "gundam_q", name: "Động Cơ Phản Lực (Bị động)", 
      description: "Có thể tăng tốc tạm thời.", 
      cooldown: 8000, key: "Q" 
    },
    skillSpace: { 
      type: "gundam_space", name: "Pháo Hạt Hủy Diệt", 
      description: "Tụ năng lượng và phóng ra một Hành lang Laser khổng lồ xuyên thấu bay theo đường thẳng, càn quét toàn bộ kẻ thù dính phải với 350% Sát thương.", 
      cooldown: 25000, key: "SPACE" 
    },
    skillE: { 
      type: "gundam_e", name: "Tên Lửa Tự Động", 
      description: "Thả ra 6 quả tên lửa bám dí theo kẻ địch do người chơi nhắm vào.", 
      cooldown: 12000, key: "E" 
    },
    skillR: { 
      type: "gundam_r", name: "Hệ Thống Đẩy", 
      description: "Kích hoạt hệ thống đẩy sau lưng, tăng 50% Tốc độ di chuyển trong vòng 4 giây.", 
      cooldown: 15000, key: "R" 
    },
    skillEName: "Lưỡi Kiếm Hạt Nhân", skillEDescription: "Lướt chém 200% ST", skillECooldown: 10000,
    bodyColor: "#ffffff", turretColor: "#1565c0", accentColor: "#ffca28",
  },

  quancong: {
    id: "quancong", name: "Quan Công", role: "fighter",
    description: "Võ thánh lừng lẫy thiên hạ. Thanh Long Yển Nguyệt Đao uy chấn tứ phương, dũng mãnh vô song.",
    hp: 3100, damage: 280, penetration: 50, physicalArmor: 140, energyShield: 80,
    speed: 145, shootCooldown: 500, bulletSpeed: 750, range: 380,
    skillQ: { 
      type: "quancong_vo_thanh",
      name: "Võ Thánh Yểm Hộ", 
      description: "Hào quang võ thánh kích phát. Tăng 60% Giáp và 30% tốc chạy trong 5s. Miễn nhiễm làm chậm.", 
      cooldown: 12000, 
      key: "Q" 
    },
    skillSpace: { 
      type: "quancong_space",
      name: "Thanh Long Cuồng Nộ", 
      description: "Vung đao xoay tròn điên cuồng xung quanh bản thân trong 3s, mỗi 0.5s gây 150% Công Thường cho địch đứng gần và tăng 40% Tốc Di Chuyển.", 
      cooldown: 28000, 
      key: "SPACE" 
    },
    skillE: { 
      type: "quancong_e",
      name: "Thanh Long Trảm", 
      description: "Lướt tới một đoạn ngắn, chém mạnh xuống đất gây 200% ST và Choáng địch 1.5s.", 
      cooldown: 10000, 
      key: "E" 
    },
    skillR: { 
      type: "quancong_r",
      name: "Đao Khí Xuyên Không", 
      description: "Phóng 3 vạch đao khí từ đao ra phía trước, mỗi mạch gây 160% ST thấu xuyên.", 
      cooldown: 15000, 
      key: "R" 
    },
    skillEName: "Thanh Long Trảm", skillEDescription: "Chém choáng 1.5s", skillECooldown: 10000,
    bodyColor: "#006600", turretColor: "#003300", accentColor: "#00ff00",
  },

  ichigo: {
    id: "ichigo", name: "Ichigo Kurosaki", role: "assassin",
    description: "Tử thần thực tập. Sử dụng đại kiếm Trảm Phách Đao và sức mạnh Bankai càn quét kẻ địch.",
    hp: 2400, damage: 300, penetration: 40, physicalArmor: 90, energyShield: 50,
    speed: 155, shootCooldown: 400, bulletSpeed: 800, range: 400,
    skillQ: { 
      type: "ichigo_thuan_bo",
      name: "Thuấn Bộ (Shunpo)", 
      description: "Lướt tới phía trước 1 đoạn ngắn, xóa bỏ làm chậm và tăng 30% tốc độ di chuyển trong 2s.", 
      cooldown: 8000, 
      key: "Q" 
    },
    skillSpace: { 
      type: "ichigo_bankai",
      name: "Bankai: Tensa Zangetsu", 
      description: "Giải phóng sức mạnh Bankai. Tăng 50% Công và 20% Tốc chạy trong 10s. Đòn đánh thường biến thành Nguyệt Nha (Getsuga) xuyên mục tiêu.", 
      cooldown: 35000, 
      key: "SPACE" 
    },
    skillE: { 
      type: "ichigo_getsuga",
      name: "Nguyệt Nha Thiên Xung", 
      description: "Phóng ra một luồng kiếm khí khổng lồ gây 280% ST vật lý và hất tung kẻ địch trúng phải.", 
      cooldown: 12000, 
      key: "E" 
    },
    skillR: { 
      type: "ichigo_tram_kich",
      name: "Trảm Kích Liên Hoàn", 
      description: "Lao vào mục tiêu chém 3 nhát liên tiếp, mỗi nhát gây 120% ST Công Cơ Bản.", 
      cooldown: 10000, 
      key: "R" 
    },
    skillEName: "Nguyệt Nha Thiên Xung", skillEDescription: "Phóng kiếm khí khổng lồ", skillECooldown: 12000,
    bodyColor: "#000000", turretColor: "#222222", accentColor: "#ff0000",
  },

  zoro: {
    id: "zoro", name: "Zoro", role: "assassin",
    description: "Bộ chiêu thức Tam Kiếm Phái. Khả năng sốc sát thương cận chiến cực khủng.",
    hp: 2300, damage: 320, penetration: 80, physicalArmor: 110, energyShield: 60,
    speed: 165, shootCooldown: 320, bulletSpeed: 850, range: 400,
    skillQ: { 
      type: "zoro_q", name: "Nhị Dao Lưu", 
      description: "Tăng 50% Tốc đánh và 30% sát thương đạn trong 5s.", 
      cooldown: 12000, key: "Q" 
    },
    skillSpace: { 
      type: "zoro_space", name: "Quỷ Trảm", 
      description: "Lướt tới một đoạn ngắn, vung kiếm chém gây 250% ST cho địch trên đường đi.", 
      cooldown: 8000, key: "SPACE" 
    },
    skillE: { 
      type: "zoro_e", name: "Bách Bát Phiền Não", 
      description: "Phóng ra sóng kiếm khí gây 150% ST và Choáng.", 
      cooldown: 12000, key: "E" 
    },
    skillR: { 
      type: "zoro_r", name: "Cửu Sơn Bát Hải", 
      description: "Biến thành quỷ thần xoáy vòng quét sạch xung quanh gây 300% ST.", 
      cooldown: 28000, key: "R" 
    },
    skillEName: "Bách Bát Phiền Não", skillEDescription: "Phóng sóng kiếm khí", skillECooldown: 12000,
    bodyColor: "#1b5e20", turretColor: "#2e7d32", accentColor: "#b2ff59",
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
  phuonghoanglua: {
    id: "phuonghoanglua", name: "Phượng Hoàng Lửa", role: "dps",
    description: "Sinh vật huyền thoại bất tử. Thông thạo sức mạnh hệ hỏa, có thể tái sinh từ đống tro tàn thiêu rụi kẻ địch.",
    hp: 2100, damage: 240, penetration: 40, physicalArmor: 60, energyShield: 110,
    speed: 160, shootCooldown: 500, bulletSpeed: 700, range: 450,
    skillQ: { 
      type: "phl_q",
      name: "Tường Lửa", 
      description: "Thả vệt lửa thiêu đốt kẻ địch.", 
      cooldown: 8000, 
      key: "Q" 
    },
    skillSpace: { 
      type: "phl_space",
      name: "Đạn Lửa Cực Đại", 
      description: "Bắn ra chùm cầu lửa xuyên thấu.", 
      cooldown: 15000, 
      key: "SPACE" 
    },
    skillE: { 
      type: "phl_e",
      name: "Lướt Lửa", 
      description: "Lướt nhanh tốc độ.", 
      cooldown: 6000, 
      key: "E" 
    },
    skillR: { 
      type: "phl_r",
      name: "Phượng Hoàng Thức Tỉnh", 
      description: "Mưa lửa thiên thạch rới xuống.", 
      cooldown: 25000, 
      key: "R" 
    },
    skillEName: "Lướt Lửa", skillEDescription: "Lướt tới", skillECooldown: 6000,
    bodyColor: "#ff0000", turretColor: "#cc0000", accentColor: "#ff9900",
  },

  lubo: {
    id: "lubo", name: "Lữ Bố", role: "fighter",
    description: "Chiến thần vô song. Cầm Phương Thiên Họa Kích tung hoành ngang dọc, sát thương vật lý cực khủng.",
    hp: 3500, damage: 280, penetration: 55, physicalArmor: 150, energyShield: 80,
    speed: 170, shootCooldown: 600, bulletSpeed: 650, range: 400,
    skillQ: { 
      type: "lb_q",
      name: "Chiến Ý", 
      description: "Gầm thét tăng 50% Sát thương và 20% Hấp huyết trong 5s.", 
      cooldown: 18000, 
      key: "Q" 
    },
    skillSpace: { 
      type: "lb_space",
      name: "Phương Thiên Kích", 
      description: "Phóng 5 mũi kích đâm xuyên thẳng về trước gây trọng thương.", 
      cooldown: 12000, 
      key: "SPACE" 
    },
    skillE: { 
      type: "lb_e",
      name: "Vô Song Trảm", 
      description: "Lướt tới chém xoáy gây choáng 1.5s và ST khu vực nhỏ.", 
      cooldown: 7000, 
      key: "E" 
    },
    skillR: { 
      type: "lb_r",
      name: "Chiến Thần Giáng Lâm", 
      description: "Nện kích cực mạnh xuống đất tạo kình lực nổ tung 200% ST và hất tung mục tiêu.", 
      cooldown: 28000, 
      key: "R" 
    },
    skillEName: "Vô Song", skillEDescription: "Lướt chém", skillECooldown: 7000,
    bodyColor: "#8b0000", turretColor: "#590000", accentColor: "#ff4d4d",
  },

  thachsanh: {
    id: "thachsanh", name: "Thạch Sanh", role: "fighter",
    description: "Nhân vật cổ tích truyền thuyết, mạnh mẽ phi thường. Cầm Rìu Thần và Nỏ Liên Châu bảo vệ dân lành.",
    hp: 2900, damage: 220, penetration: 30, physicalArmor: 130, energyShield: 50,
    speed: 155, shootCooldown: 400, bulletSpeed: 600, range: 450,
    skillQ: { 
      type: "ts_q",
      name: "Thạch Thuẫn", 
      description: "Giảm 50% sát thương nhận vào và miễn nhiễm khống chế trong 4s.", 
      cooldown: 18000, 
      key: "Q" 
    },
    skillSpace: { 
      type: "ts_space",
      name: "Nỏ Thần Liên Châu", 
      description: "Bắn xả 8 mũi tên nỏ thần liên tục về hướng chỉ định.", 
      cooldown: 15000, 
      key: "SPACE" 
    },
    skillE: { 
      type: "ts_e",
      name: "Phóng Rìu", 
      description: "Ném Rìu Thần xuyên thủng mục tiêu rồi quay lại (Boomerang).", 
      cooldown: 5000, 
      key: "E" 
    },
    skillR: { 
      type: "ts_r",
      name: "Đàn Thần Thôi Miên", 
      description: "Khảy đàn tạo sóng âm làm kẻ thù xung quanh choáng váng trong 2 giây.", 
      cooldown: 25000, 
      key: "R" 
    },
    skillEName: "Phóng Rìu", skillEDescription: "Ném Rìu Boomerang", skillECooldown: 5000,
    bodyColor: "#006600", turretColor: "#ffcc00", accentColor: "#663300",
  }
};

export const TANK_LIST = Object.values(TANK_DEFINITIONS);
