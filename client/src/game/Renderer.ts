import { TANK_DEFINITIONS } from "./TankDefinitions";

// Assets đồ hoạ
const ASSETS = {
  blackpanther: {
    body: new Image(),
    turret: new Image(),
    bullet: new Image()
  },
  kurumi: {
    body: new Image(),
    turret: new Image(),
    bullet: new Image()
  },
  naruto: {
    body: new Image(),
    turret: new Image(),
    bullet: new Image()
  },
  ichigo: {
    body: new Image(),
    turret: new Image(),
    bullet: new Image()
  },
  quancong: {
    body: new Image(),
    turret: new Image(),
    bullet: new Image()
  },
  gundam: {
    body: new Image(),
    turret: new Image(),
    bullet: new Image()
  },
  zoro: {
    body: new Image(),
    turret: new Image(),
    bullet: new Image()
  },
  phuonghoanglua: {
    body: new Image(),
    turret: new Image(),
    bullet: new Image()
  },
  lubo: {
    body: new Image(),
    turret: new Image(),
    bullet: new Image()
  },
  trieuvan: {
    body: new Image(),
    turret: new Image(),
    bullet: new Image()
  },
  thachsanh: {
    body: new Image(),
    turret: new Image(),
    bullet: new Image()
  }
};
ASSETS.blackpanther.body.src = "/assets/bp_body.png";
ASSETS.blackpanther.turret.src = "/assets/bp_turret.png";
ASSETS.blackpanther.bullet.src = "/assets/bp_bullet.svg";

ASSETS.kurumi.body.src = "/assets/Kurumi_body.png";
ASSETS.kurumi.turret.src = "/assets/Kurumi_turret.png";
ASSETS.kurumi.bullet.src = "/assets/bullet_Kurumi.png";

ASSETS.naruto.body.src = "/assets/Naruto_body.png";
ASSETS.naruto.turret.src = "/assets/Naruto_turret.png";

ASSETS.ichigo.body.src = "/assets/ichi.png";
ASSETS.ichigo.turret.src = "/assets/ichi.png";
ASSETS.ichigo.bullet.src = "/assets/ichigo_bullet.png";

ASSETS.quancong.body.src = "/assets/qc.png";
ASSETS.quancong.turret.src = "/assets/qc.png";
ASSETS.quancong.bullet.src = "/assets/dan_qc.png";

ASSETS.gundam.body.src = "/assets/gundam_body.png";
ASSETS.gundam.turret.src = "/assets/gundam_turret.png";
ASSETS.gundam.bullet.src = "/assets/bp_bullet.svg"; // Fallback cho đạn thường nếu ko có ảnh riêng

ASSETS.zoro.body.src = "/assets/Zoro.png";
ASSETS.zoro.turret.src = "/assets/Zoro.png";
ASSETS.zoro.bullet.src = "/assets/bp_bullet.svg"; // Fallback

ASSETS.phuonghoanglua.body.src = "/assets/phl.png";
ASSETS.phuonghoanglua.turret.src = "/assets/phl.png";
ASSETS.phuonghoanglua.bullet.src = "/assets/bp_bullet.svg"; // Fallback

ASSETS.lubo.body.src = "/assets/lb.png";
ASSETS.lubo.turret.src = "/assets/lb.png";
ASSETS.lubo.bullet.src = "/assets/bp_bullet.svg"; // Fallback

ASSETS.thachsanh.body.src = "/assets/ts.png";
ASSETS.thachsanh.turret.src = "/assets/ts.png";
ASSETS.thachsanh.bullet.src = "/assets/bp_bullet.svg"; // Fallback

ASSETS.trieuvan.body.src = "/assets/tv.png";
ASSETS.trieuvan.turret.src = "/assets/tv.png";
ASSETS.trieuvan.bullet.src = "/assets/bp_bullet.svg"; // Fallback

/**
 * Renderer v3 — Camera System + Power-ups + Invincibility VFX
 * Camera follows local player with smooth lerp on 3200x1800 map
 */

interface Particle {
  x: number; y: number;
  vx: number; vy: number;
  life: number; maxLife: number;
  color: string; size: number;
}

interface Explosion {
  x: number; y: number;
  startTime: number; duration: number;
  particles: Particle[];
}

// === SKILL VFX SYSTEM ===
interface SkillVFX {
  type: string;
  x: number; y: number;
  angle: number;
  startTime: number;
  duration: number;
  data?: any;
}

// === KILLSTREAK SYSTEM ===
interface KillstreakNotif {
  text: string;
  color: string;
  startTime: number;
  duration: number;
}

// === IMPACT VFX ===
interface ImpactVFX {
  x: number; y: number;
  startTime: number;
  color: string;
  size: number;
}

// === TRAIL PARTICLE ===
interface TrailParticle {
  x: number; y: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

// === DAMAGE POPUP ===
interface DamagePopup {
  x: number; y: number;
  val: number;
  isCrit: boolean;
  isHeal: boolean;
  startTime: number;
}

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private canvas: HTMLCanvasElement;
  private explosions: Explosion[] = [];
  private muzzleFlashes: { x: number; y: number; time: number }[] = [];
  private skillVFXs: SkillVFX[] = [];
  private killstreakNotifs: KillstreakNotif[] = [];
  private impacts: ImpactVFX[] = [];
  private trails: TrailParticle[] = [];
  private popups: DamagePopup[] = [];
  // Camera
  cameraX: number = 0;
  cameraY: number = 0;
  private cameraTargetX: number = 0;
  private cameraTargetY: number = 0;
  private mapWidth: number = 3200;
  private mapHeight: number = 1800;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d")!;
    // Resize canvas to fill window
    this.resize();
    window.addEventListener("resize", () => this.resize());
  }

  private resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  /** Cập nhật camera target — gọi mỗi frame */
  updateCamera(playerX: number, playerY: number, mapW: number, mapH: number) {
    this.mapWidth = mapW;
    this.mapHeight = mapH;
    this.cameraTargetX = playerX - this.canvas.width / 2;
    this.cameraTargetY = playerY - this.canvas.height / 2;

    // Clamp camera trong map
    this.cameraTargetX = Math.max(0, Math.min(mapW - this.canvas.width, this.cameraTargetX));
    this.cameraTargetY = Math.max(0, Math.min(mapH - this.canvas.height, this.cameraTargetY));

    // Smooth lerp (Tăng từ 0.1 lên 0.25 để camera bám mượt và đỡ bị trôi)
    this.cameraX += (this.cameraTargetX - this.cameraX) * 0.25;
    this.cameraY += (this.cameraTargetY - this.cameraY) * 0.25;
  }

  /** Chuyển screen coords → world coords (cho mouse input) */
  screenToWorld(sx: number, sy: number): { x: number; y: number } {
    return { x: sx + this.cameraX, y: sy + this.cameraY };
  }

  private getTankColors(tankType: string, isLocal: boolean) {
    const def = TANK_DEFINITIONS[tankType];
    if (def) {
      return { body: def.bodyColor, turret: def.turretColor, accent: def.accentColor, glow: def.accentColor };
    }
    return { body: "#3f51b5", turret: "#283593", accent: "#7986cb", glow: "#7986cb" };
  }

  private readonly GAME_MAP_BG: HTMLImageElement = (() => {
    const img = new Image();
    img.src = "/assets/netzone_music/images/map1.jpg";
    return img;
  })();

  clear() {
    const ctx = this.ctx;
    // Xóa màu nền xám cũ, giữ màu đen mặc định nếu map chưa load
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  /** Bắt đầu vẽ world (sau clear, trước UI) */
  beginWorldDraw() {
    this.ctx.save();
    this.ctx.translate(-this.cameraX, -this.cameraY);
    
    // Render Map Ảnh Bản Gốc
    if (this.GAME_MAP_BG.complete && this.GAME_MAP_BG.naturalWidth > 0) {
      this.ctx.drawImage(this.GAME_MAP_BG, 0, 0, this.mapWidth, this.mapHeight);
    } else {
      this.drawGrid();
    }
  }

  drawCaptureZone(x: number, y: number, radius: number, team: string, progress: number) {
    if (!this.isVisible(x, y, radius)) return;
    const ctx = this.ctx;
    
    ctx.save();
    ctx.globalAlpha = 0.5 + Math.sin(Date.now() / 300) * 0.2;
    
    let baseColor = "rgba(255, 255, 255, 0.2)";
    let progressColor = "rgba(255, 255, 255, 0.8)";

    if (team === "red") {
      baseColor = "rgba(244, 67, 54, 0.2)";
      progressColor = "rgba(244, 67, 54, 0.8)";
    } else if (team === "blue") {
      baseColor = "rgba(33, 150, 243, 0.2)";
      progressColor = "rgba(33, 150, 243, 0.8)";
    }

    // Outer Circle (Base)
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = baseColor;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = progressColor;
    ctx.stroke();

    // Inner Circle (Progress)
    ctx.beginPath();
    ctx.arc(x, y, radius * (progress / 100), 0, Math.PI * 2);
    ctx.fillStyle = progressColor;
    ctx.fill();
    
    // Core Radar Sweep
    const radarAngle = (Date.now() / 500) % (Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, radius, radarAngle, radarAngle + Math.PI / 4);
    ctx.lineTo(x, y);
    ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
    ctx.fill();

    ctx.restore();

    // Dòng chữ báo hiệu
    ctx.save();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 20px 'Segoe UI'";
    ctx.textAlign = "center";
    ctx.shadowColor = "#000";
    ctx.shadowBlur = 4;
    let txt = "CỨ ĐIỂM TRUNG TÂM";
    if (progress > 0) {
      if (team === "red") txt = `ĐỘI ĐỎ ĐANG CHIẾM ${progress.toFixed(0)}%`;
      if (team === "blue") txt = `ĐỘI XANH ĐANG CHIẾM ${progress.toFixed(0)}%`;
      if (progress >= 100) txt = team === "red" ? "CỨ ĐIỂM CỦA ĐỘI ĐỎ" : "CỨ ĐIỂM CỦA ĐỘI XANH";
    }
    ctx.fillText(txt, x, y - radius - 15);
    ctx.restore();
  }

  /** Kết thúc vẽ world */
  endWorldDraw() {
    this.ctx.restore();
  }

  private drawGrid() {
    const ctx = this.ctx;
    ctx.strokeStyle = "rgba(48, 54, 61, 0.3)";
    ctx.lineWidth = 0.5;
    const gridSize = 60;
    // Chỉ vẽ grid trong viewport
    const startX = Math.floor(this.cameraX / gridSize) * gridSize;
    const startY = Math.floor(this.cameraY / gridSize) * gridSize;
    const endX = this.cameraX + this.canvas.width + gridSize;
    const endY = this.cameraY + this.canvas.height + gridSize;

    for (let x = startX; x < endX; x += gridSize) {
      ctx.beginPath(); ctx.moveTo(x, this.cameraY); ctx.lineTo(x, endY); ctx.stroke();
    }
    for (let y = startY; y < endY; y += gridSize) {
      ctx.beginPath(); ctx.moveTo(this.cameraX, y); ctx.lineTo(endX, y); ctx.stroke();
    }
  }

  /** Kiểm tra object có nằm trong viewport không */
  private isVisible(x: number, y: number, margin: number = 50): boolean {
    return x > this.cameraX - margin && x < this.cameraX + this.canvas.width + margin &&
           y > this.cameraY - margin && y < this.cameraY + this.canvas.height + margin;
  }

  drawObstacle(x: number, y: number, w: number, h: number, type: string, hp: number) {
    if (!this.isVisible(x + w/2, y + h/2, Math.max(w, h))) return;
    const ctx = this.ctx;
    if (type === "wall") {
      // Tường đá gradient metallic
      const wGrad = ctx.createLinearGradient(x, y, x, y + h);
      wGrad.addColorStop(0, "#3a4048");
      wGrad.addColorStop(0.5, "#2d333b");
      wGrad.addColorStop(1, "#21262d");
      ctx.fillStyle = wGrad;
      this.roundRect(x, y, w, h, 3); ctx.fill();
      // Viền sáng trên
      ctx.strokeStyle = "#555d66"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, y + 0.5); ctx.lineTo(x + w, y + 0.5); ctx.stroke();
      // Viền tối dưới
      ctx.strokeStyle = "#161b22"; 
      ctx.beginPath(); ctx.moveTo(x, y + h - 0.5); ctx.lineTo(x + w, y + h - 0.5); ctx.stroke();
      // Gạch nổi nhẹ
      ctx.strokeStyle = "rgba(68,76,86,0.2)"; ctx.lineWidth = 0.5;
      for (let bx = x + 10; bx < x + w; bx += 15) {
        ctx.beginPath(); ctx.moveTo(bx, y + 2); ctx.lineTo(bx, y + h - 2); ctx.stroke();
      }
    } else if (type === "box") {
      const hpPct = hp / 50;
      const bGrad = ctx.createLinearGradient(x, y, x + w, y + h);
      bGrad.addColorStop(0, hpPct > 0.5 ? "#6d5e47" : "#9b5523");
      bGrad.addColorStop(1, hpPct > 0.5 ? "#4d3e27" : "#6b3503");
      ctx.fillStyle = bGrad;
      ctx.strokeStyle = "#a08565"; ctx.lineWidth = 2;
      this.roundRect(x, y, w, h, 5); ctx.fill();
      this.roundRect(x, y, w, h, 5); ctx.stroke();
      // Dây buộc chéo
      ctx.strokeStyle = "rgba(160,133,101,0.4)"; ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x+4, y+4); ctx.lineTo(x+w-4, y+h-4);
      ctx.moveTo(x+w-4, y+4); ctx.lineTo(x+4, y+h-4);
      ctx.stroke();
      // Highlight góc
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fillRect(x + 2, y + 2, w / 2, h / 3);
      if (hpPct < 1) {
        ctx.fillStyle = "rgba(0,0,0,0.7)"; ctx.fillRect(x, y-7, w, 4);
        const hGrad = ctx.createLinearGradient(x, y, x + w * hpPct, y);
        hGrad.addColorStop(0, hpPct > 0.5 ? "#66bb6a" : "#ff7043");
        hGrad.addColorStop(1, hpPct > 0.5 ? "#43a047" : "#e64a19");
        ctx.fillStyle = hGrad;
        this.roundRect(x, y-7, w * hpPct, 4, 2); ctx.fill();
      }
    } else if (type === "barrier_zone" || type === "kurumi_clock") {
      // === KẾT GIỚI THỜI GIAN / CHỜ TRIỆU HỒI — Vòng tròn đỏ với số La Mã ===
      const centerX = x;
      const centerY = y;
      const radius = w / 2;
      const time = Date.now() / 1000;
      const pulse = 0.85 + Math.sin(time * 3) * 0.15; // Nhấp nháy

      ctx.save();

      // Vùng nền đỏ mờ
      const grad = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius);
      grad.addColorStop(0, "rgba(220, 30, 30, 0.25)");
      grad.addColorStop(0.7, "rgba(180, 20, 20, 0.15)");
      grad.addColorStop(1, "rgba(120, 10, 10, 0.05)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Viền tròn đỏ sáng
      ctx.strokeStyle = `rgba(255, 50, 50, ${0.6 + Math.sin(time * 4) * 0.3})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius * pulse, 0, Math.PI * 2);
      ctx.stroke();

      // Viền tròn trong nhỏ hơn
      ctx.strokeStyle = "rgba(255, 100, 100, 0.3)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius * 0.7 * pulse, 0, Math.PI * 2);
      ctx.stroke();

      // Số La Mã xung quanh viền (như đồng hồ)
      const romanNumerals = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
      ctx.fillStyle = "rgba(255, 200, 200, 0.7)";
      ctx.font = "bold 14px serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        const nx = centerX + Math.cos(a) * radius * 0.85;
        const ny = centerY + Math.sin(a) * radius * 0.85;
        ctx.fillText(romanNumerals[i], nx, ny);
      }

      // Kim đồng hồ quay
      ctx.strokeStyle = "rgba(255, 220, 220, 0.6)";
      ctx.lineWidth = 2;
      const handAngle = time * 2; // Quay liên tục
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.lineTo(centerX + Math.cos(handAngle) * radius * 0.5, centerY + Math.sin(handAngle) * radius * 0.5);
      ctx.stroke();

      if (type === "kurumi_clock") {
        // Vẽ thêm biểu tượng tam giác đỏ cảnh báo triệu hồi ở tâm
        ctx.fillStyle = "rgba(255, 0, 0, 0.8)";
        ctx.strokeStyle = "#ffcc00";
        ctx.lineWidth = 2;
        const bounce = Math.sin(time * 6) * 5;
        ctx.beginPath();
        ctx.moveTo(centerX, centerY - 20 + bounce);
        ctx.lineTo(centerX - 15, centerY - 45 + bounce);
        ctx.lineTo(centerX + 15, centerY - 45 + bounce);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    } else if (type === "naruto_shuriken_zone") {
      // === RASENSHURIKEN VFX — Xoáy cam vàng khổng lồ ===
      const centerX = x;
      const centerY = y;
      const radius = w / 2;
      const time = Date.now() / 1000;
      const pulse = 0.9 + Math.sin(time * 5) * 0.1;

      ctx.save();

      // Vùng nền cam mờ
      const grad = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius);
      grad.addColorStop(0, "rgba(255, 160, 0, 0.35)");
      grad.addColorStop(0.5, "rgba(255, 120, 0, 0.2)");
      grad.addColorStop(1, "rgba(255, 80, 0, 0.05)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Viền tròn cam sáng
      ctx.strokeStyle = `rgba(255, 180, 0, ${0.7 + Math.sin(time * 6) * 0.3})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius * pulse, 0, Math.PI * 2);
      ctx.stroke();

      // Vẽ 4 cánh Shuriken xoay liên tục
      ctx.translate(centerX, centerY);
      ctx.rotate(time * 3); // Xoáy liên tục
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.rotate((Math.PI / 2) * i);
        ctx.fillStyle = `rgba(255, 200, 50, ${0.6 + Math.sin(time * 4) * 0.2})`;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(radius * 0.6, -15);
        ctx.lineTo(radius * 0.75, 0);
        ctx.lineTo(radius * 0.6, 15);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Tâm xoáy
      ctx.fillStyle = "rgba(255, 220, 100, 0.9)";
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 140, 0, 1)";
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  /** Vẽ power-up */
  drawPowerUp(x: number, y: number, type: string, active: boolean) {
    if (!active || !this.isVisible(x, y)) return;
    const ctx = this.ctx;
    const t = Date.now() / 500;
    const bob = Math.sin(t) * 3;

    // Glow
    const glowColors: Record<string, string> = {
      hp: "#4caf50", speed: "#2196f3", damage: "#ff5722", shield: "#ffd700"
    };
    const icons: Record<string, string> = {
      hp: "❤️", speed: "⚡", damage: "🗡️", shield: "🛡️"
    };
    const glowColor = glowColors[type] || "#fff";

    ctx.save();
    // Bỏ qua các bóng mờ do tốn quá nhiều GPU
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.beginPath(); ctx.arc(x, y + bob, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = glowColor + "40";
    ctx.beginPath(); ctx.arc(x, y + bob, 14, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = glowColor; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y + bob, 14, 0, Math.PI * 2); ctx.stroke();

    ctx.font = "14px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(icons[type] || "?", x, y + bob);
    ctx.restore();
  }

  /** Vẽ xe tăng kết hợp nội suy ảo Z-Axis (Altitude) */
  drawTank(
    x: number, y: number, altitude: number, turretAngle: number, bodyAngle: number,
    hp: number, maxHp: number, name: string,
    isLocal: boolean, colorIndex: number, alive: boolean,
    rage: number, skillECooldown: number, skillEMaxCooldown: number,
    tankType: string = "warrior", invincibleTimer: number = 0, isBoss: boolean = false
  ) {
    if (!alive) return;
    if (!this.isVisible(x, y)) return;
    const ctx = this.ctx;
    const colors = this.getTankColors(tankType, isLocal);
    const isInvincible = invincibleTimer > 0;

    ctx.save();
    ctx.translate(x, y);

    // BÓNG ĐEN TRƯỚT TRÊN MẶT ĐẤT LÚC XE NHẢY LÊN
    if (altitude > 0) {
      ctx.save();
      ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
      ctx.beginPath();
      const shadowScale = Math.max(0.4, 1 - (altitude / 100)); // Càng bay cao bóng càng nhỏ
      const baseShadowRx = isBoss ? 60 : 30;
      const baseShadowRy = isBoss ? 35 : 18;
      ctx.ellipse(0, 0, baseShadowRx * shadowScale, baseShadowRy * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Giật trục Z giả lập (Kéo ngược hình xe lên trên để bay lên không trung)
      ctx.translate(0, -altitude);
      // Khi bay gần máy ảnh (camera) thì sẽ thấy to ra (Perspective Ảo)
      const zoom = 1 + (altitude / 250);
      ctx.scale(zoom, zoom);
    }

    // Kích hoạt size Boss khổng lồ
    if (isBoss) {
      ctx.scale(2.5, 2.5);
    }

    // Hiệu ứng bất tử: nhấp nháy + shield ring
    if (isInvincible) {
      ctx.globalAlpha = 0.5 + Math.sin(Date.now() / 80) * 0.3;
      // Shield ring
      ctx.strokeStyle = "#ffd700";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }

    // Glow (local) - ĐÃ TỐI ƯU BỎ SHADOW BÓNG MỜ TỐN GPU
    // if (isLocal) { ctx.shadowColor = colors.glow; ctx.shadowBlur = 20; }

    if (tankType === "blackpanther" && ASSETS.blackpanther.body.complete && ASSETS.blackpanther.turret.complete) {
      // --- BLACK PANTHER: SPRITE RENDERING ---
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      // 1. Viền năng lượng tỏa ra cực ngầu (Đỏ cháy nếu là Boss)
      ctx.save();
      ctx.rotate(bodyAngle - Math.PI / 2);
      
      // Bóng tốn hiệu năng ĐÃ BỊ TẮT ĐỂ TỐI ƯU FPS (No shadow blur)
      
      ctx.globalAlpha = 0.3;
      ctx.drawImage(ASSETS.blackpanther.body, -52, -57, 104, 114);
      
      if (isBoss) {
        // Lớp Red Overlay cho Boss
        ctx.globalCompositeOperation = "source-atop";
        ctx.fillStyle = "rgba(255, 0, 0, 0.4)";
        ctx.fillRect(-52, -57, 104, 114);
        ctx.globalCompositeOperation = "source-over";
      }

      ctx.globalAlpha = 1.0;
      
      // Thân xe chính (sắc nét)
      ctx.drawImage(ASSETS.blackpanther.body, -50, -55, 100, 110); 
      ctx.restore();

      // Mặt nạ Báo Đen
      ctx.save();
      ctx.rotate(turretAngle - Math.PI / 2);
      // Removed ShadowBlur for optimization
      ctx.drawImage(ASSETS.blackpanther.turret, -25, -25, 50, 55); 
      if (isBoss) {
        ctx.globalCompositeOperation = "source-atop";
        ctx.fillStyle = "rgba(255, 23, 68, 0.4)";
        ctx.fillRect(-25, -25, 50, 55);
        ctx.globalCompositeOperation = "source-over";
      }
      
      ctx.restore();

    } else if (tankType === "kurumi" && ASSETS.kurumi.body.complete && ASSETS.kurumi.turret.complete) {
      // --- KURUMI: SPRITE RENDERING ---
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      ctx.save();
      ctx.rotate(bodyAngle + Math.PI / 2); // Ảnh gốc hướng lên, Canvas chuẩn hướng phải -> +90 độ
      
      // Đổ bóng 3D mờ cho thân xe
      ctx.shadowColor = "rgba(0,0,0,0.6)";
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 5;

      const scaleK = 0.18; // Tỉ lệ (Base Body: 512x441)
      const kbW = 512 * scaleK; const kbH = 441 * scaleK;
      ctx.drawImage(ASSETS.kurumi.body, -kbW/2, -kbH/2, kbW, kbH);
      ctx.restore();

      // Tháp pháo Kurumi
      ctx.save();
      ctx.rotate(turretAngle + Math.PI / 2);
      ctx.shadowColor = "rgba(0,0,0,0.3)";
      ctx.shadowBlur = 5;
      
      const ktW = 131 * scaleK; const ktH = 148 * scaleK;
      // Tâm xoay (Pivot) của nòng pháo Kurumi: dời xuống phía dưới một chút để nòng khớp với thân
      const pivotYO = 20 * scaleK; 
      ctx.drawImage(ASSETS.kurumi.turret, -ktW/2, -ktH/2 + pivotYO, ktW, ktH);
      ctx.restore();

    } else if (tankType === "naruto" && ASSETS.naruto.body.complete && ASSETS.naruto.turret.complete) {
      // --- NARUTO: SPRITE RENDERING ---
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      ctx.save();
      ctx.rotate(bodyAngle + Math.PI / 2);
      
      ctx.shadowColor = "rgba(0,0,0,0.7)";
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 5;

      const scaleN = 0.21; // Tỉ lệ (Base Body: 532x469)
      const nbW = 532 * scaleN; const nbH = 469 * scaleN;
      ctx.drawImage(ASSETS.naruto.body, -nbW/2, -nbH/2, nbW, nbH);
      ctx.restore();

      // Tháp pháo Naruto (Base Turret: 444x561)
      ctx.save();
      ctx.rotate(turretAngle + Math.PI / 2);
      ctx.shadowColor = "rgba(0,0,0,0.4)";
      ctx.shadowBlur = 6;
      
      const ntW = 444 * scaleN; const ntH = 561 * scaleN;
      // Nòng Naruto có lưỡi Rasengan nhô lên cực cao, tâm thân xe thường cách móng 180-200 pixel
      const pivotYOffset = 180 * scaleN; 
      ctx.drawImage(ASSETS.naruto.turret, -ntW/2, -ntH/2 + pivotYOffset, ntW, ntH);
      ctx.restore();

    } else if (tankType === "ichigo" && ASSETS.ichigo.body.complete) {
      // --- ICHIGO: SPRITE RENDERING ---
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      ctx.save();
      ctx.rotate(turretAngle + Math.PI / 2); // Sử dụng turretAngle vì ichigo coi như toàn thân quay theo súng
      
      ctx.shadowColor = "rgba(0,0,0,0.7)";
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 5;

      const scaleI = 0.6; // Chỉnh lại theo kích thước thực
      const ibW = ASSETS.ichigo.body.width * scaleI || 65; 
      const ibH = ASSETS.ichigo.body.height * scaleI || 65;
      ctx.drawImage(ASSETS.ichigo.body, -ibW/2, -ibH/2, ibW, ibH);
      ctx.restore();

    } else if (tankType === "quancong" && ASSETS.quancong.body.complete) {
      // --- QUAN CONG: SPRITE RENDERING ---
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      ctx.save();
      ctx.rotate(turretAngle + Math.PI / 2); 
      
      ctx.shadowColor = "rgba(0,0,0,0.7)";
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 5;

      const scaleQ = 0.55; 
      const qbW = ASSETS.quancong.body.width * scaleQ || 65; 
      const qbH = ASSETS.quancong.body.height * scaleQ || 65;
      ctx.drawImage(ASSETS.quancong.body, -qbW/2, -qbH/2, qbW, qbH);
      ctx.restore();

    } else if (tankType === "gundam" && ASSETS.gundam.body.complete && ASSETS.gundam.turret.complete) {
      // --- GUNDAM: SPRITE RENDERING ---
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      ctx.save();
      ctx.rotate(bodyAngle + Math.PI / 2);
      ctx.shadowColor = "rgba(0,0,0,0.6)";
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 5;

      const scaleG = 0.12; 
      const gbW = ASSETS.gundam.body.width * scaleG || 65; 
      const gbH = ASSETS.gundam.body.height * scaleG || 65;
      ctx.drawImage(ASSETS.gundam.body, -gbW/2, -gbH/2, gbW, gbH);
      ctx.restore();

      ctx.save();
      ctx.rotate(turretAngle + Math.PI / 2);
      ctx.shadowColor = "rgba(0,0,255,0.4)";
      ctx.shadowBlur = 10;
      const scaleGT = 0.09; // Thu nhỏ nòng súng lại một chút
      const gtW = ASSETS.gundam.turret.width * scaleGT || 40; 
      const gtH = ASSETS.gundam.turret.height * scaleGT || 40;

      // Dịch nòng súng tiến về phía trước một chút để vươn dài ra
      // Thay đổi pivotYOffset âm (-) sẽ đẩy súng về phía trước dài hơn
      const pivotYOffset = -18;
      ctx.drawImage(ASSETS.gundam.turret, -gtW/2, -gtH/2 + pivotYOffset, gtW, gtH);
      ctx.restore();

    } else if (tankType === "zoro" && ASSETS.zoro.body.complete) {
      // --- ZORO: SPRITE RENDERING ---
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      ctx.save();
      ctx.rotate(turretAngle + Math.PI / 2); // Toàn thân quay theo súng (như Ninja)
      
      ctx.shadowColor = "rgba(0,0,0,0.7)";
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 5;

      const scaleZ = 0.55; 
      const zbW = ASSETS.zoro.body.width * scaleZ || 65; 
      const zbH = ASSETS.zoro.body.height * scaleZ || 65;
      ctx.drawImage(ASSETS.zoro.body, -zbW/2, -zbH/2, zbW, zbH);
      ctx.restore();

    } else if (tankType === "phuonghoanglua" && ASSETS.phuonghoanglua.body.complete) {
      // --- PHƯỢNG HOÀNG LỬA: SPRITE RENDERING ---
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      ctx.save();
      ctx.rotate(turretAngle + Math.PI / 2); // Toàn thân quay theo (Chim phượng hoàng)
      
      ctx.shadowColor = "rgba(255,100,0,0.8)";
      ctx.shadowBlur = 15;
      ctx.shadowOffsetY = 5;

      const scaleP = 0.55; 
      const pbW = ASSETS.phuonghoanglua.body.width * scaleP || 65; 
      const pbH = ASSETS.phuonghoanglua.body.height * scaleP || 65;
      ctx.drawImage(ASSETS.phuonghoanglua.body, -pbW/2, -pbH/2, pbW, pbH);
      ctx.restore();

    } else if (tankType === "lubo" && ASSETS.lubo.body.complete) {
      // --- LỮ BỐ: SPRITE RENDERING ---
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      ctx.save();
      ctx.rotate(turretAngle + Math.PI / 2);
      
      ctx.shadowColor = "rgba(100,0,0,0.8)";
      ctx.shadowBlur = 15;
      ctx.shadowOffsetY = 5;

      const scaleL = 0.65; 
      const lbW = ASSETS.lubo.body.width * scaleL || 65; 
      const lbH = ASSETS.lubo.body.height * scaleL || 65;
      ctx.drawImage(ASSETS.lubo.body, -lbW/2, -lbH/2, lbW, lbH);
      ctx.restore();

    } else if (tankType === "thachsanh" && ASSETS.thachsanh.body.complete) {
      // --- THẠCH SANH: SPRITE RENDERING ---
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      ctx.save();
      ctx.rotate(turretAngle + Math.PI / 2);
      
      ctx.shadowColor = "rgba(0,100,0,0.8)";
      ctx.shadowBlur = 15;
      ctx.shadowOffsetY = 5;

      const scaleTS = 0.55; 
      const tsW = ASSETS.thachsanh.body.width * scaleTS || 65; 
      const tsH = ASSETS.thachsanh.body.height * scaleTS || 65;
      ctx.drawImage(ASSETS.thachsanh.body, -tsW/2, -tsH/2, tsW, tsH);
      ctx.restore();

    } else if (tankType === "trieuvan" && ASSETS.trieuvan.body.complete) {
      // --- TRIỆU VÂN: SPRITE RENDERING ---
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      ctx.save();
      ctx.rotate(turretAngle + Math.PI / 2); // Toàn thân quay theo súng
      
      ctx.shadowColor = "rgba(0,200,255,0.7)"; // Ánh sáng lam
      ctx.shadowBlur = 15;
      ctx.shadowOffsetY = 5;

      const scaleTV = 0.55; 
      const tvW = ASSETS.trieuvan.body.width * scaleTV || 65; 
      const tvH = ASSETS.trieuvan.body.height * scaleTV || 65;
      // Dịch nhẹ nếu cần
      ctx.drawImage(ASSETS.trieuvan.body, -tvW/2, -tvH/2, tvW, tvH);
      ctx.restore();

    } else {
      // --- VẼ BẰNG HỘP CANVAS NHƯ CŨ (FALLBACK / CÁC TANK KHÁC) ---

      
      ctx.save();
      ctx.rotate(bodyAngle);
      
      // Thân xe
      ctx.fillStyle = colors.body;
      this.roundRect(-18, -14, 36, 28, 5); ctx.fill();
      ctx.shadowBlur = 0;

      ctx.strokeStyle = colors.accent;
      ctx.lineWidth = isLocal ? 2 : 1.5;
      this.roundRect(-18, -14, 36, 28, 5); ctx.stroke();

      // Vạch trang trí
      ctx.strokeStyle = `${colors.accent}40`; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-10, -14); ctx.lineTo(-10, 14); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10, -14); ctx.lineTo(10, 14); ctx.stroke();

      // Bánh xích
      ctx.fillStyle = "#1a1a2a";
      this.roundRect(-22, -16, 6, 32, 2); ctx.fill();
      this.roundRect(16, -16, 6, 32, 2); ctx.fill();
      const trackOffset = (Date.now() / 50) % 6;
      ctx.strokeStyle = "#2a2a3a"; ctx.lineWidth = 0.8;
      for (let ty = -14 + trackOffset; ty < 16; ty += 6) {
        ctx.beginPath(); ctx.moveTo(-22, ty); ctx.lineTo(-16, ty); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(16, ty); ctx.lineTo(22, ty); ctx.stroke();
      }
      ctx.restore(); // Restore body rotation

      // Nòng pháo
      ctx.save();
      ctx.rotate(turretAngle);
      ctx.fillStyle = colors.turret;
      ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = colors.accent; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = colors.turret;
      this.roundRect(8, -3, 24, 6, 2); ctx.fill();
      ctx.fillStyle = colors.accent;
      ctx.fillRect(30, -2, 4, 4);
      ctx.restore(); // Restore turret rotation
    }


    // Thanh máu
    ctx.globalAlpha = isInvincible ? 0.5 + Math.sin(Date.now() / 80) * 0.3 : 1;
    const hpPct = hp / maxHp;
    const infoYOffset = isBoss ? -40 : -35; 
    
    // Reverse scale để text không bị biến dạng to tướng mờ căm
    if (isBoss) ctx.scale(1/2.5, 1/2.5);

    // Tên & máu hiển thị
    ctx.textAlign = "center";
    ctx.font = isBoss ? "bold 16px 'Segoe UI'" : "bold 11px Arial";
    ctx.fillStyle = isLocal ? "#4fc3f7" : (isBoss ? "#ff1744" : "#ef5350");
    ctx.fillText(`${name}`, 0, isBoss ? infoYOffset*2.5 - 20 : infoYOffset - 10);

    // Thanh máu
    ctx.fillStyle = "#222";
    const hpBarY = isBoss ? infoYOffset*2.5 - 10 : infoYOffset;
    const currentHpBarW = isBoss ? 100 : 36;
    const hpBarH = isBoss ? 8 : 4;
    this.roundRect(-currentHpBarW/2, hpBarY, currentHpBarW, hpBarH, 2); ctx.fill();
    ctx.fillStyle = isLocal ? "#66ffcc" : (isBoss ? "#ff1744" : "#ff4444");
    this.roundRect(-currentHpBarW/2, hpBarY, currentHpBarW * (hp / maxHp), hpBarH, 2); ctx.fill();

    // Skill ring (local)
    if (isLocal && skillEMaxCooldown > 0) {
      const cdPct = skillECooldown / skillEMaxCooldown;
      if (cdPct > 0) {
        ctx.strokeStyle = `${colors.accent}60`; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 28, -Math.PI/2, -Math.PI/2 + (1 - cdPct) * Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.strokeStyle = `${colors.accent}30`; ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    
    // Khôi phục bộ nhớ transform từ `ctx.translate` ở đầu hàm (Sửa lỗi HP/Name bar bay lên góc màn hình)
    ctx.restore(); 
  }

  drawBullet(x: number, y: number, angle: number, isOwn: boolean, tankType: string = "basic", isLaser: boolean = false, isRasenProjectile: boolean = false) {
    if (!this.isVisible(x, y)) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y); ctx.rotate(angle);

    if (isRasenProjectile) {
      // Phi tiêu gió đang bay (Xoay tròn liên tục)
      ctx.rotate((Date.now() / 50) % (Math.PI * 2)); // Tạo hiệu ứng xoay tít
      ctx.globalAlpha = 0.9 + Math.sin(Date.now() / 100) * 0.1;
      
      // Khối sáng tâm cam
      ctx.fillStyle = "#ffb74d";
      ctx.shadowColor = "#e65100";
      ctx.shadowBlur = 15;
      ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
      
      // 4 Lưỡi dao gió
      ctx.fillStyle = "#ffcc80";
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.rotate(i * Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(10, -5);
        ctx.quadraticCurveTo(25, -15, 30, 0);
        ctx.quadraticCurveTo(25, 10, 10, 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else if (isLaser) {
      if (tankType === "ichigo") {
        // Bankai Getsuga
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = "rgba(40, 0, 0, 0.6)";
        ctx.beginPath(); ctx.ellipse(0, 0, 120, 20, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(255, 0, 0, 0.9)";
        ctx.shadowColor = "rgba(255, 0, 0, 1)";
        ctx.shadowBlur = 30;
        ctx.beginPath(); ctx.ellipse(0, 0, 90, 8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#000000";
        ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.ellipse(-20, 0, 60, 3, 0, 0, Math.PI * 2); ctx.fill();
      } else if (tankType === "gundam") {
        // Mega Particle Cannon (Laser Khổng lồ xanh siêu sáng)
        ctx.globalCompositeOperation = "lighter";
        
        ctx.fillStyle = "rgba(50, 150, 255, 0.5)";
        ctx.beginPath(); ctx.ellipse(0, 0, 180, 25, 0, 0, Math.PI * 2); ctx.fill();
        
        ctx.fillStyle = "rgba(200, 240, 255, 0.9)";
        ctx.shadowColor = "rgba(0, 200, 255, 1)";
        ctx.shadowBlur = 40;
        ctx.beginPath(); ctx.ellipse(0, 0, 150, 12, 0, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = "#ffffff";
        ctx.shadowBlur = 20;
        ctx.beginPath(); ctx.ellipse(0, 0, 100, 6, 0, 0, Math.PI * 2); ctx.fill();
        
        ctx.strokeStyle = "rgba(100, 220, 255, 0.8)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = -80; i <= 80; i += 20) {
          ctx.moveTo(i, (Math.random() - 0.5) * 30);
          ctx.lineTo(i + 40, (Math.random() - 0.5) * 30);
        }
        ctx.stroke();
      } else if (tankType === "zoro") {
        // Zoro: Sóng kiếm khí (như getsuga nhỏ hoặc Crescent)
        ctx.globalCompositeOperation = "lighter";
        // Lưỡi kiếm khí xoay hoặc chéo
        ctx.fillStyle = "rgba(20, 255, 50, 0.5)";
        ctx.beginPath(); ctx.ellipse(-10, 0, 40, 15, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(100, 255, 100, 0.9)";
        ctx.shadowColor = "rgba(0, 255, 0, 1)";
        ctx.shadowBlur = 20;
        ctx.beginPath(); ctx.ellipse(0, 0, 30, 8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.ellipse(5, 0, 20, 3, 0, 0, Math.PI * 2); ctx.fill();
      } else if (tankType === "phuonghoanglua") {
        // Cầu lửa khổng lồ rực rỡ
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = "rgba(255, 50, 0, 0.4)";
        ctx.beginPath(); ctx.ellipse(-10, 0, 45, 18, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(255, 100, 0, 0.9)";
        ctx.shadowColor = "rgba(255, 150, 0, 1)";
        ctx.shadowBlur = 25;
        ctx.beginPath(); ctx.ellipse(0, 0, 30, 10, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.shadowBlur = 10;
        ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.ellipse(5, 0, 15, 4, 0, 0, Math.PI * 2); ctx.fill();

      } else if (tankType === "lubo") {
        // Cường kích (xẹt đỏ sẫm)
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = "rgba(150, 0, 0, 0.5)";
        ctx.beginPath(); ctx.ellipse(-10, 0, 40, 12, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(255, 0, 0, 0.9)";
        ctx.shadowColor = "rgba(255, 0, 0, 1)";
        ctx.shadowBlur = 20;
        ctx.beginPath(); ctx.ellipse(0, 0, 30, 5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.shadowBlur = 5;
        ctx.beginPath(); ctx.ellipse(5, 0, 20, 2, 0, 0, Math.PI * 2); ctx.fill();
      } else {
        // Kỹ năng E Kurumi: Tia laser xuyên thấu dài (laser빔)
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = "rgba(255, 20, 20, 0.4)";
        ctx.beginPath(); ctx.ellipse(0, 0, 100, 12, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(255, 100, 100, 0.9)";
        ctx.shadowColor = "rgba(255, 0, 0, 1)";
        ctx.shadowBlur = 20;
        ctx.beginPath(); ctx.ellipse(0, 0, 80, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.ellipse(0, 0, 60, 2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(255, 150, 150, 0.6)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-60, 0);
        for (let i = -40; i <= 60; i += 20) {
          ctx.lineTo(i, (Math.random() - 0.5) * 15);
        }
        ctx.stroke();
      }
    } else if (tankType === "ichigo" && ASSETS.ichigo.bullet.complete) {
      // Đạn kiếm khí của Ichigo
      ctx.drawImage(ASSETS.ichigo.bullet, -30, -20, 60, 40);
    } else if (tankType === "quancong" && ASSETS.quancong.bullet.complete) {
      // Đạn của Quan Công (thường là hình kiếm/đao xẹt ra ngọn gió xanh/vàng)
      ctx.drawImage(ASSETS.quancong.bullet, -20, -10, 40, 20);
    } else if (tankType === "blackpanther" && ASSETS.blackpanther.bullet.complete) {
      // Đạn hình móng vuốt Plasma của Báo Đen (-30 offsetX để đạn hướng về phía trước chuẩn hơn)
      ctx.drawImage(ASSETS.blackpanther.bullet, -30, -10, 60, 20);
    } else if (tankType === "kurumi" && ASSETS.kurumi.bullet.complete) {
      // Đạn đặc trưng của Kurumi
      ctx.drawImage(ASSETS.kurumi.bullet, -25, -10, 50, 20);
    } else if (tankType === "phuonghoanglua") {
      // Đạn quả cầu lửa phượng hoàng
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = "rgba(255,50,0,0.6)";
      ctx.shadowColor = "rgba(255,100,0,1)";
      ctx.shadowBlur = 15;
      ctx.beginPath(); ctx.ellipse(0, 0, 12, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffcc00";
      ctx.shadowBlur = 5;
      ctx.beginPath(); ctx.ellipse(2, 0, 5, 2, 0, 0, Math.PI * 2); ctx.fill();
    } else if (tankType === "lubo") {
      // Đạn của Lữ Bố
      ctx.fillStyle = "rgba(180, 0, 0, 0.8)";
      ctx.beginPath(); ctx.ellipse(0, 0, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ff0000";
      ctx.shadowColor = "#ff0000";
      ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.ellipse(2, 0, 8, 3, 0, 0, Math.PI * 2); ctx.fill();
    } else if (tankType === "thachsanh") {
      // Đạn mộc (Mũi tên tre / Rìu bay)
      ctx.fillStyle = "#8b4513"; // Màu gỗ
      ctx.beginPath(); ctx.ellipse(0, 0, 16, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#00ff00"; // Mũi tên xanh lá hoặc độc
      ctx.shadowColor = "#00ff00";
      ctx.shadowBlur = 5;
      ctx.beginPath(); ctx.moveTo(8, -5); ctx.lineTo(16, 0); ctx.lineTo(8, 5); ctx.fill();
    } else {
      ctx.fillStyle = isOwn ? "rgba(255,235,59,0.15)" : "rgba(255,82,82,0.15)";
      ctx.beginPath(); ctx.ellipse(-8, 0, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = isOwn ? "#ffeb3b" : "#ff5252";
      ctx.shadowColor = isOwn ? "rgba(255,235,59,0.9)" : "rgba(255,82,82,0.9)";
      ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.ellipse(0, 0, 6, 3, 0, 0, Math.PI * 2); ctx.fill();
    }
    
    ctx.restore();
  }

  addExplosion(x: number, y: number) {
    const particles: Particle[] = [];
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 40 + Math.random() * 120;
      particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: 600 + Math.random() * 400, maxLife: 1000,
        color: ["#ff4400","#ff8800","#ffcc00","#ff6600"][Math.floor(Math.random()*4)],
        size: 3 + Math.random() * 5,
      });
    }
    this.explosions.push({ x, y, startTime: Date.now(), duration: 800, particles });
  }

  // === SKILL VFX API ===
  addSkillVFX(type: string, x: number, y: number, angle: number = 0, duration: number = 600, data?: any) {
    this.skillVFXs.push({ type, x, y, angle, startTime: Date.now(), duration, data });
  }

  drawSkillVFXs() {
    const now = Date.now();
    const ctx = this.ctx;
    this.skillVFXs = this.skillVFXs.filter(vfx => {
      const elapsed = now - vfx.startTime;
      if (elapsed > vfx.duration) return false;
      const progress = elapsed / vfx.duration;

      ctx.save();
      switch (vfx.type) {
        case "bp_claw": {
          // Q: Vuốt Xuyên Giáp — 3 vết cào năng lượng tím
          ctx.translate(vfx.x, vfx.y);
          ctx.rotate(vfx.angle);
          ctx.globalAlpha = 1 - progress;
          const clawLen = 60 + progress * 80;
          for (let i = -1; i <= 1; i++) {
            ctx.strokeStyle = i === 0 ? "#e040fb" : "#7c4dff";
            ctx.lineWidth = 4 - progress * 2;
            ctx.shadowColor = "#e040fb";
            ctx.shadowBlur = 15;
            ctx.beginPath();
            ctx.moveTo(10, i * 12);
            ctx.quadraticCurveTo(clawLen * 0.6, i * 8 + (i * 5), clawLen, i * 6);
            ctx.stroke();
          }
          break;
        }
        case "bp_dash": {
          // E/R: Vệt Dash — Tia năng lượng xuyên qua
          ctx.translate(vfx.x, vfx.y);
          ctx.rotate(vfx.angle);
          ctx.globalAlpha = (1 - progress) * 0.6;
          const trailLen = 100 * (1 - progress);
          const trailGrad = ctx.createLinearGradient(-trailLen, 0, 0, 0);
          trailGrad.addColorStop(0, "transparent");
          trailGrad.addColorStop(0.5, "#7c4dff80");
          trailGrad.addColorStop(1, "#e040fb");
          ctx.fillStyle = trailGrad;
          ctx.beginPath();
          ctx.moveTo(0, -15); ctx.lineTo(-trailLen, -5);
          ctx.lineTo(-trailLen, 5); ctx.lineTo(0, 15);
          ctx.closePath();
          ctx.fill();
          break;
        }
        case "bp_rage": {
          // R: Cuồng Nộ — Vòng xoáy năng lượng mở rộng
          ctx.translate(vfx.x, vfx.y);
          ctx.globalAlpha = (1 - progress) * 0.7;
          const radius = 30 + progress * 80;
          // Vành tím
          ctx.strokeStyle = "#7c4dff";
          ctx.lineWidth = 3 - progress * 2;
          ctx.setLineDash([8, 6]);
          ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
          // Tia sáng nền
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2 + progress * Math.PI;
            ctx.strokeStyle = "#e040fb60";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * 20, Math.sin(a) * 20);
            ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
            ctx.stroke();
          }
          break;
        }
        case "bp_hunt": {
          // SPACE Ultimate: Vua Săn Bắn — Hào quang bùng nổ vàng/tím
          ctx.translate(vfx.x, vfx.y);
          const phase1 = Math.min(progress * 3, 1); // Nhanh 0->1
          const phase2 = progress;
          ctx.globalAlpha = (1 - phase2) * 0.8;
          // Vành năng lượng bùng
          const r1 = 20 + phase1 * 120;
          const huntGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, r1);
          huntGrad.addColorStop(0, "#ffd70040");
          huntGrad.addColorStop(0.5, "#e040fb30");
          huntGrad.addColorStop(1, "transparent");
          ctx.fillStyle = huntGrad;
          ctx.beginPath(); ctx.arc(0, 0, r1, 0, Math.PI * 2); ctx.fill();
          // Vuốt sáng xoáy
          ctx.strokeStyle = "#ffd700";
          ctx.lineWidth = 2;
          for (let i = 0; i < 4; i++) {
            const ca = (i / 4) * Math.PI * 2 + phase2 * Math.PI * 4;
            ctx.beginPath();
            ctx.arc(0, 0, r1 * 0.6, ca, ca + 0.8);
            ctx.stroke();
          }
          break;
        }
        case "naruto_phan_than": {
          // R: Đa Trọng Ảnh Phân Thân — Tạo ra ảo ảnh phân thân tỏa ra xung quanh
          ctx.translate(vfx.x, vfx.y);
          const shadowRadius = progress * 100;
          ctx.globalAlpha = (1 - progress) * 0.8;
          ctx.imageSmoothingEnabled = true;
          for (let i = 0; i < 4; i++) {
            const a = (i / 4) * Math.PI * 2 + (progress * Math.PI); // Xoay nhẹ
            ctx.save();
            ctx.translate(Math.cos(a) * shadowRadius, Math.sin(a) * shadowRadius);
            ctx.rotate(vfx.angle + Math.PI / 2);
            // Draw a ghost shadow of Naruto
            ctx.globalCompositeOperation = "screen";
            if (ASSETS.naruto.body.complete) {
              ctx.drawImage(ASSETS.naruto.body, -60, -65, 120, 130);
            }
            if (ASSETS.naruto.turret.complete) {
              ctx.drawImage(ASSETS.naruto.turret, -30, -30, 60, 60);
            }
            ctx.restore();
          }
          // Luồng khói mờ ảo thuật
          ctx.globalCompositeOperation = "source-over";
          ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
          ctx.beginPath(); ctx.arc(0, 0, 40 + shadowRadius*0.5, 0, Math.PI*2); ctx.fill();
          break;
        }
        case "naruto_rasen": {
          // SPACE: Rasengan Lướt — Quả cầu xoắn ốc màu xanh dương (Chakra ball) 
          ctx.translate(vfx.x, vfx.y);
          ctx.rotate(vfx.angle);
          
          const ballRadius = 25 + Math.sin(progress * 15) * 5; 
          ctx.globalAlpha = 1 - progress;
          
          // Vẽ bóng lướt (Dash trail)
          const trailLen = 150 * (1 - progress);
          const trailGrad = ctx.createLinearGradient(-trailLen, 0, 0, 0);
          trailGrad.addColorStop(0, "transparent");
          trailGrad.addColorStop(0.5, "#4fc3f780"); // Xanh dương trong suốt
          trailGrad.addColorStop(1, "#0288d1");
          ctx.fillStyle = trailGrad;
          ctx.beginPath();
          ctx.moveTo(0, -20); ctx.lineTo(-trailLen, -8);
          ctx.lineTo(-trailLen, 8); ctx.lineTo(0, 20);
          ctx.closePath();
          ctx.fill();

          // Dịch lên mũi xe một xíu
          ctx.translate(35, 0); 
          
          // Quả cầu Rasengan
          const rasenGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, ballRadius);
          rasenGrad.addColorStop(0, "#e1f5fe"); 
          rasenGrad.addColorStop(0.4, "#29b6f6"); 
          rasenGrad.addColorStop(0.8, "#0277bd80");
          rasenGrad.addColorStop(1, "transparent");
          ctx.fillStyle = rasenGrad;
          ctx.beginPath(); ctx.arc(0, 0, ballRadius, 0, Math.PI * 2); ctx.fill();
          
          // Đường Chakra xoáy bên trong quả cầu
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2;
          for (let i = 0; i < 3; i++) {
            ctx.save();
            ctx.rotate((Date.now() / 100) * (i%2===0?1:-1) + i * Math.PI*(2/3));
            ctx.beginPath();
            ctx.ellipse(0, 0, ballRadius*0.7, ballRadius*0.3, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
          break;
        }
      }
      ctx.restore();
      return true;
    });
  }

  drawExplosions() {
    const now = Date.now();
    const dt = 16/1000;
    this.explosions = this.explosions.filter(exp => {
      if (now - exp.startTime >= exp.duration + 400) return false;
      if (!this.isVisible(exp.x, exp.y, 100)) return true; // keep alive but skip draw
      const ctx = this.ctx;
      const elapsed = now - exp.startTime;
      if (elapsed < 200) {
        const p = elapsed/200;
        ctx.save(); ctx.globalAlpha = 1-p;
        ctx.fillStyle = "#ffcc00";
        ctx.beginPath(); ctx.arc(exp.x, exp.y, 30*p, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = "#ff6600";
        ctx.beginPath(); ctx.arc(exp.x, exp.y, 20*p, 0, Math.PI*2); ctx.fill();
        ctx.restore();
      }
      exp.particles.forEach(p => {
        p.x += p.vx*dt; p.y += p.vy*dt;
        p.vx *= 0.95; p.vy *= 0.95; p.life -= 16;
        if (p.life > 0) {
          ctx.save(); ctx.globalAlpha = p.life/p.maxLife; ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size * p.life/p.maxLife, 0, Math.PI*2); ctx.fill();
          ctx.restore();
        }
      });
      return true;
    });
  }

  // === KILLSTREAK NOTIFICATIONS ===
  addKillstreak(killCount: number) {
    const streaks: Record<number, { text: string; color: string }> = {
      2: { text: "⚔️ DOUBLE KILL!", color: "#ffeb3b" },
      3: { text: "🔥 TRIPLE KILL!", color: "#ff9800" },
      4: { text: "💀 ULTRA KILL!", color: "#f44336" },
      5: { text: "👑 RAMPAGE!", color: "#e040fb" },
      6: { text: "⭐ GODLIKE!", color: "#ffd700" },
    };
    const s = streaks[Math.min(killCount, 6)] || streaks[6];
    this.killstreakNotifs.push({
      text: s!.text, color: s!.color,
      startTime: Date.now(), duration: 2000,
    });
  }

  drawKillstreakNotifs() {
    const now = Date.now();
    const ctx = this.ctx;
    this.killstreakNotifs = this.killstreakNotifs.filter(n => {
      const elapsed = now - n.startTime;
      if (elapsed > n.duration) return false;
      const progress = elapsed / n.duration;
      const scale = progress < 0.15 ? progress / 0.15 : 1; // Pop in
      const alpha = progress > 0.7 ? 1 - (progress - 0.7) / 0.3 : 1; // Fade out
      const y = this.canvas.height * 0.3 - progress * 30;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.textAlign = "center";
      ctx.font = `bold ${Math.round(36 * scale)}px 'Segoe UI'`;
      // Shadow
      ctx.fillStyle = "rgba(0,0,0,0.6)";
      ctx.fillText(n.text, this.canvas.width / 2 + 2, y + 2);
      // Main
      ctx.fillStyle = n.color;
      ctx.shadowColor = n.color;
      ctx.shadowBlur = 20;
      ctx.fillText(n.text, this.canvas.width / 2, y);
      ctx.restore();
      return true;
    });
  }

  // === BULLET IMPACT VFX ===
  addImpact(x: number, y: number, color: string = "#ffcc00", size: number = 15) {
    this.impacts.push({ x, y, startTime: Date.now(), color, size });
  }

  drawImpacts() {
    const now = Date.now();
    const ctx = this.ctx;
    this.impacts = this.impacts.filter(imp => {
      const elapsed = now - imp.startTime;
      if (elapsed > 300) return false;
      const progress = elapsed / 300;

      ctx.save();
      ctx.globalAlpha = 1 - progress;
      // Vòng nổ chính
      ctx.strokeStyle = imp.color;
      ctx.lineWidth = 2 - progress * 2;
      ctx.shadowColor = imp.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(imp.x, imp.y, imp.size * progress, 0, Math.PI * 2);
      ctx.stroke();
      // Flash trung tâm
      if (progress < 0.3) {
        ctx.fillStyle = "#fff";
        ctx.globalAlpha = (1 - progress / 0.3) * 0.8;
        ctx.beginPath();
        ctx.arc(imp.x, imp.y, 4 * (1 - progress), 0, Math.PI * 2);
        ctx.fill();
      }
      // Mảnh vỡ nhỏ
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + progress * 2;
        const d = imp.size * progress * 1.2;
        ctx.fillStyle = imp.color;
        ctx.globalAlpha = (1 - progress) * 0.6;
        ctx.beginPath();
        ctx.arc(imp.x + Math.cos(a) * d, imp.y + Math.sin(a) * d, 2 * (1 - progress), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return true;
    });
  }

    // === DAMAGE POPUPS ===
  addDamagePopup(x: number, y: number, val: number, isCrit: boolean = false, isHeal: boolean = false) {
    const offsetX = (Math.random() - 0.5) * 40;
    const offsetY = (Math.random() - 0.5) * 20;
    this.popups.push({
      x: x + offsetX, y: y - 50 + offsetY,
      val, isCrit, isHeal,
      startTime: Date.now()
    });
  }

  drawDamagePopups() {
    const now = Date.now();
    const duration = 1200; // 1.2s bay
    this.popups = this.popups.filter(p => {
      const elapsed = now - p.startTime;
      if (elapsed > duration) return false;
      const progress = elapsed / duration;
      const currentY = p.y - Math.sin(progress * Math.PI/2) * 80;
      
      const ctx = this.ctx;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - Math.pow(progress, 3)); // Fade out khúc cuối
      
      let scale = 1;
      if (progress < 0.2) scale = 1 + (0.2 - progress) * 5; // Bùng to ở 20% đầu
      if (p.isCrit) scale *= 1.5;

      ctx.translate(p.x, currentY);
      ctx.scale(scale, scale);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      if (p.isHeal) {
        ctx.font = "bold 20px 'Segoe UI'";
        ctx.fillStyle = "#66ffcc";
        ctx.shadowColor = "#00b27a"; ctx.shadowBlur = 8;
        ctx.fillText(`+${p.val}`, 0, 0);
      } else if (p.isCrit) {
        ctx.font = "900 24px 'Segoe UI'";
        ctx.fillStyle = "#ffc107";
        ctx.shadowColor = "#ff5722"; ctx.shadowBlur = 10;
        ctx.strokeStyle = "#b71c1c"; ctx.lineWidth = 3;
        ctx.strokeText(`-${p.val}!`, 0, 0); ctx.fillText(`-${p.val}!`, 0, 0);
      } else {
        ctx.font = "bold 18px 'Segoe UI'";
        ctx.fillStyle = "#ff5252";
        ctx.shadowColor = "#b71c1c"; ctx.shadowBlur = 4;
        ctx.strokeStyle = "#3e0000"; ctx.lineWidth = 2;
        ctx.strokeText(`-${p.val}`, 0, 0); ctx.fillText(`-${p.val}`, 0, 0);
      }

      ctx.restore();
      return true;
    });
  }

  // === MOVEMENT TRAIL ===
  addTrail(x: number, y: number, color: string = "#7c4dff") {
    this.trails.push({
      x: x + (Math.random() - 0.5) * 10,
      y: y + (Math.random() - 0.5) * 10,
      life: 400, maxLife: 400,
      size: 2 + Math.random() * 3,
      color,
    });
    // Giới hạn số trail particles
    if (this.trails.length > 60) this.trails.shift();
  }

  drawTrails() {
    const ctx = this.ctx;
    this.trails = this.trails.filter(t => {
      t.life -= 16;
      if (t.life <= 0) return false;
      const a = t.life / t.maxLife;
      ctx.save();
      ctx.globalAlpha = a * 0.5;
      ctx.fillStyle = t.color;
      // Bỏ shadowBlur cho trail để không lag
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.size * a, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return true;
    });
  }

  // ===== UI ELEMENTS (screen-space, sau endWorldDraw) =====

  drawKillFeed(events: { killerName: string; victimName: string; timestamp: number }[]) {
    const ctx = this.ctx; const now = Date.now();
    events.forEach((e, i) => {
      const age = now - e.timestamp; if (age > 8000) return;
      const alpha = age > 6000 ? 1-(age-6000)/2000 : 1;
      const y = 50 + i*28;
      ctx.save(); ctx.globalAlpha = alpha;
      ctx.fillStyle = "rgba(0,0,0,0.6)";
      this.roundRect(this.canvas.width-320, y, 300, 24, 6); ctx.fill();
      ctx.font = "bold 12px 'Segoe UI'"; ctx.textAlign = "left";
      ctx.fillStyle = "#4fc3f7"; ctx.fillText(e.killerName, this.canvas.width-310, y+16);
      const kw = ctx.measureText(e.killerName).width;
      ctx.fillStyle = "#888"; ctx.fillText(" ⚔️ ", this.canvas.width-310+kw, y+16);
      ctx.fillStyle = "#ef5350"; ctx.fillText(e.victimName, this.canvas.width-310+kw+ctx.measureText(" ⚔️ ").width, y+16);
      ctx.restore();
    });
  }

  drawRageBar(x: number, y: number, rage: number) {
    const ctx = this.ctx; const bw = 140, bh = 16;
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    this.roundRect(x, y, bw, bh, 5); ctx.fill();
    const grad = ctx.createLinearGradient(x, y, x+bw*(rage/100), y);
    grad.addColorStop(0, "#ff6f00");
    grad.addColorStop(1, rage >= 100 ? "#ff1744" : "#ff6d00");
    ctx.fillStyle = grad;
    this.roundRect(x, y, bw*(rage/100), bh, 5); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "bold 10px 'Segoe UI'"; ctx.textAlign = "center";
    ctx.fillText(rage >= 100 ? "🔥 NỘ KHÍ ĐẦY!" : `NỘ KHÍ ${Math.floor(rage)}%`, x+bw/2, y+12);
  }

  /** Vẽ thanh EXP + Level + Gold */
  drawProgressionHUD(x: number, y: number, level: number, exp: number, expToNext: number, gold: number) {
    const ctx = this.ctx;
    const bw = 160, bh = 14;

    // Level badge (hình tròn)
    ctx.save();
    ctx.fillStyle = "#1a1a2e";
    ctx.strokeStyle = "#ffd700";
    ctx.lineWidth = 2;
    ctx.shadowColor = "#ffd700";
    ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.arc(x + 12, y + bh / 2, 14, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 12, y + bh / 2, 14, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#ffd700";
    ctx.font = "bold 12px 'Segoe UI'"; ctx.textAlign = "center";
    ctx.fillText(String(level), x + 12, y + bh / 2 + 4);
    ctx.restore();

    // EXP bar
    const barX = x + 30;
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    this.roundRect(barX, y, bw, bh, 4); ctx.fill();
    const pct = expToNext > 0 ? exp / expToNext : 0;
    if (pct > 0) {
      const eGrad = ctx.createLinearGradient(barX, y, barX + bw * pct, y);
      eGrad.addColorStop(0, "#2196f3");
      eGrad.addColorStop(1, "#64b5f6");
      ctx.fillStyle = eGrad;
      this.roundRect(barX, y, bw * pct, bh, 4); ctx.fill();
    }
    ctx.fillStyle = "#fff"; ctx.font = "bold 9px 'Segoe UI'"; ctx.textAlign = "center";
    ctx.fillText(`EXP ${exp}/${expToNext}`, barX + bw / 2, y + 10);

    // Gold
    ctx.fillStyle = "#ffd700"; ctx.font = "bold 11px 'Segoe UI'"; ctx.textAlign = "left";
    ctx.fillText(`💰 ${gold}`, barX + bw + 8, y + 11);
  }

  /** Level Up notification */
  addLevelUpNotif(level: number) {
    this.killstreakNotifs.push({
      text: `⬆️ LEVEL ${level}!`,
      color: "#64b5f6",
      startTime: Date.now(),
      duration: 2500,
    });
  }

  /** Vẽ thanh 4 kỹ năng — Phong cách Bang Bang gốc (viền vàng/đồng) */
  drawSkillBar(
    x: number, y: number, tankType: string,
    skills: { key: string; name: string; cd: number; maxCd: number }[]
  ) {
    const ctx = this.ctx;
    const s = 52;
    const gap = 6;
    const colors = this.getTankColors(tankType, true);

    // Nền thanh skill bar
    const totalW = skills.length * (s + gap) - gap + 16;
    ctx.fillStyle = "rgba(20,15,10,0.85)";
    this.roundRect(x - 8, y - 6, totalW, s + 20, 10);
    ctx.fill();
    ctx.strokeStyle = "#8b6914";
    ctx.lineWidth = 1.5;
    this.roundRect(x - 8, y - 6, totalW, s + 20, 10);
    ctx.stroke();

    skills.forEach((sk, i) => {
      const sx = x + i * (s + gap);
      const ready = sk.cd <= 0;
      const cdPct = sk.maxCd > 0 ? sk.cd / sk.maxCd : 0;

      // === Nền ô — gradient đồng ===
      const bgGrad = ctx.createLinearGradient(sx, y, sx, y + s);
      if (ready) {
        bgGrad.addColorStop(0, "#3a3020");
        bgGrad.addColorStop(1, "#1a1510");
      } else {
        bgGrad.addColorStop(0, "#1a1a1a");
        bgGrad.addColorStop(1, "#0d0d0d");
      }
      ctx.fillStyle = bgGrad;
      this.roundRect(sx, y, s, s, 6); ctx.fill();

      // Cooldown overlay (sweep từ dưới lên)
      if (!ready) {
        ctx.save();
        ctx.beginPath();
        this.roundRect(sx, y, s, s, 6);
        ctx.clip();
        ctx.fillStyle = "rgba(80,60,20,0.35)";
        const fillH = s * (1 - cdPct);
        ctx.fillRect(sx, y, s, fillH);
        ctx.restore();
      }

      // === Viền kép — Phong cách hoàng kim ===
      if (ready) {
        // Viền ngoài vàng + glow
        ctx.shadowColor = "#ffd700";
        ctx.shadowBlur = sk.key === "SPACE" ? 12 + Math.sin(Date.now()/200) * 4 : 6;
        ctx.strokeStyle = "#d4a017";
        ctx.lineWidth = 2.5;
        this.roundRect(sx, y, s, s, 6); ctx.stroke();
        ctx.shadowBlur = 0;
        // Viền trong sáng
        ctx.strokeStyle = "#fff8dc55";
        ctx.lineWidth = 1;
        this.roundRect(sx + 2, y + 2, s - 4, s - 4, 4); ctx.stroke();
      } else {
        ctx.strokeStyle = "#5a4a2a";
        ctx.lineWidth = 2;
        this.roundRect(sx, y, s, s, 6); ctx.stroke();
        ctx.strokeStyle = "#3a2a1a";
        ctx.lineWidth = 1;
        this.roundRect(sx + 2, y + 2, s - 4, s - 4, 4); ctx.stroke();
      }

      // === Icon / Phím tắt ===
      const keyIcons: Record<string, string> = { "Q": "⚡", "SPACE": "🐾", "E": "💠", "R": "🔥" };
      ctx.font = "18px serif";
      ctx.textAlign = "center";
      ctx.fillStyle = ready ? "#fff" : "#555";
      ctx.fillText(keyIcons[sk.key] || "✦", sx + s/2, y + 24);

      // Phím tắt góc trên phải
      ctx.fillStyle = ready ? "#ffd700" : "#665533";
      ctx.font = "bold 10px 'Segoe UI'";
      ctx.textAlign = "right";
      ctx.fillText(sk.key, sx + s - 4, y + 12);

      // === Tên skill hoặc CD số ===
      ctx.textAlign = "center";
      ctx.font = "bold 8px 'Segoe UI'";
      if (ready) {
        ctx.fillStyle = "#d4a017";
        const shortName = sk.name.length > 8 ? sk.name.slice(0,7) + "…" : sk.name;
        ctx.fillText(shortName, sx + s/2, y + s - 4);
      } else {
        ctx.fillStyle = "#cc4444";
        ctx.fillText(`${(sk.cd/1000).toFixed(1)}s`, sx + s/2, y + s - 4);
      }
    });
  }

  drawMinimap(
    players: { x: number; y: number; alive: boolean; isLocal: boolean; tankType: string }[],
    obstacles: { x: number; y: number; w: number; h: number; type: string }[],
    mapW: number, mapH: number
  ) {
    const ctx = this.ctx;
    const mmW = 180, mmH = 100;
    const mmX = this.canvas.width - mmW - 15, mmY = this.canvas.height - mmH - 80;
    const scaleX = mmW / mapW, scaleY = mmH / mapH;

    ctx.save();
    // Nền minimap gradient
    const mmBg = ctx.createLinearGradient(mmX, mmY, mmX, mmY + mmH);
    mmBg.addColorStop(0, "rgba(15,20,30,0.92)");
    mmBg.addColorStop(1, "rgba(10,14,20,0.92)");
    ctx.fillStyle = mmBg;
    this.roundRect(mmX-3, mmY-3, mmW+6, mmH+6, 8); ctx.fill();
    // Viền kép
    ctx.strokeStyle = "#30363d"; ctx.lineWidth = 1.5;
    this.roundRect(mmX-3, mmY-3, mmW+6, mmH+6, 8); ctx.stroke();
    ctx.strokeStyle = "rgba(88,166,255,0.15)"; ctx.lineWidth = 0.5;
    this.roundRect(mmX-1, mmY-1, mmW+2, mmH+2, 7); ctx.stroke();

    // Grid nhỏ trên minimap
    ctx.strokeStyle = "rgba(48,54,61,0.2)"; ctx.lineWidth = 0.3;
    for (let gx = 0; gx < mmW; gx += mmW / 8) {
      ctx.beginPath(); ctx.moveTo(mmX + gx, mmY); ctx.lineTo(mmX + gx, mmY + mmH); ctx.stroke();
    }
    for (let gy = 0; gy < mmH; gy += mmH / 5) {
      ctx.beginPath(); ctx.moveTo(mmX, mmY + gy); ctx.lineTo(mmX + mmW, mmY + gy); ctx.stroke();
    }

    // Obstacles
    obstacles.forEach(o => {
      ctx.fillStyle = o.type === "wall" ? "#4a5060" : "#7d6e57";
      ctx.fillRect(mmX + o.x*scaleX, mmY + o.y*scaleY, Math.max(1, o.w*scaleX), Math.max(1, o.h*scaleY));
    });

    // Viewport rectangle
    ctx.strokeStyle = "rgba(88,166,255,0.4)"; ctx.lineWidth = 1;
    ctx.setLineDash([3, 2]);
    ctx.strokeRect(
      mmX + this.cameraX*scaleX, mmY + this.cameraY*scaleY,
      this.canvas.width*scaleX, this.canvas.height*scaleY
    );
    ctx.setLineDash([]);

    // Players
    players.forEach(p => {
      if (!p.alive) return;
      const c = this.getTankColors(p.tankType, p.isLocal);
      const px = mmX + p.x*scaleX, py = mmY + p.y*scaleY;
      if (p.isLocal) {
        ctx.fillStyle = "#fff";
        ctx.shadowColor = c.accent; ctx.shadowBlur = 6;
        ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI*2); ctx.fill();
        ctx.shadowBlur = 0;
        const pingR = 6 + Math.sin(Date.now() / 400) * 2;
        ctx.strokeStyle = c.accent + "80"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(px, py, pingR, 0, Math.PI*2); ctx.stroke();
      } else {
        ctx.fillStyle = c.accent;
        ctx.globalAlpha = 0.8;
        ctx.beginPath(); ctx.arc(px, py, 2.5, 0, Math.PI*2); ctx.fill();
        ctx.globalAlpha = 1;
      }
    });

    // Title + count
    ctx.fillStyle = "#58a6ff"; ctx.font = "bold 9px 'Segoe UI'"; ctx.textAlign = "left";
    ctx.fillText("MAP", mmX + 2, mmY - 5);
    const aliveCount = players.filter(p => p.alive).length;
    ctx.fillStyle = "#8b949e"; ctx.font = "9px 'Segoe UI'"; ctx.textAlign = "right";
    ctx.fillText(`👥 ${aliveCount}`, mmX + mmW, mmY - 5);
    ctx.restore();
  }

  drawScoreboard(players: { name: string; kills: number; deaths: number; isLocal: boolean; tankType?: string }[]) {
    const ctx = this.ctx;
    const bw = 420, bh = 45 + players.length*30;
    const bx = (this.canvas.width-bw)/2, by = (this.canvas.height-bh)/2;
    ctx.save(); ctx.globalAlpha = 0.95;
    ctx.fillStyle = "rgba(13,17,23,0.95)";
    this.roundRect(bx, by, bw, bh, 10); ctx.fill();
    ctx.strokeStyle = "#30363d"; ctx.lineWidth = 1;
    this.roundRect(bx, by, bw, bh, 10); ctx.stroke();
    ctx.fillStyle = "#ffd700"; ctx.font = "bold 14px 'Segoe UI'"; ctx.textAlign = "center";
    ctx.fillText("🏆 BẢNG XẾP HẠNG", bx+bw/2, by+24);
    const sorted = [...players].sort((a,b) => b.kills-a.kills);
    sorted.forEach((p, i) => {
      const ry = by+58+i*28;
      if (p.isLocal) {
        ctx.fillStyle = "rgba(33,150,243,0.15)";
        this.roundRect(bx+5, ry-12, bw-10, 24, 4); ctx.fill();
      }
      ctx.fillStyle = i===0?"#ffd700":i===1?"#c0c0c0":"#cd7f32";
      ctx.font = "bold 12px 'Segoe UI'"; ctx.textAlign = "center";
      ctx.fillText(`${i+1}`, bx+25, ry+4);
      ctx.fillStyle = p.isLocal?"#64b5f6":"#c9d1d9";
      ctx.font = "12px 'Segoe UI'"; ctx.textAlign = "left";
      ctx.fillText(p.name, bx+50, ry+4);
      ctx.textAlign = "center";
      ctx.fillStyle = "#4caf50"; ctx.fillText(String(p.kills), bx+310, ry+4);
      ctx.fillStyle = "#ef5350"; ctx.fillText(String(p.deaths), bx+380, ry+4);
    });
    ctx.restore();
  }

  drawDeathOverlay(respawnTimer: number) {
    const ctx = this.ctx;
    ctx.save(); ctx.globalAlpha = 0.6;
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.globalAlpha = 1;
    const grad = ctx.createRadialGradient(this.canvas.width/2, this.canvas.height/2, 100, this.canvas.width/2, this.canvas.height/2, this.canvas.width/2);
    grad.addColorStop(0, "transparent"); grad.addColorStop(1, "rgba(180,0,0,0.3)");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.fillStyle = "#ff4444"; ctx.font = "bold 36px 'Segoe UI'"; ctx.textAlign = "center";
    ctx.fillText("💀 ĐÃ BỊ HẠ GỤC!", this.canvas.width/2, this.canvas.height/2-20);
    ctx.fillStyle = "#aaa"; ctx.font = "20px 'Segoe UI'";
    ctx.fillText(`Hồi sinh sau ${Math.ceil(respawnTimer/1000)}s...`, this.canvas.width/2, this.canvas.height/2+20);
    ctx.restore();
  }

  drawGameOverOverlay(winnerName: string) {
    const ctx = this.ctx;
    ctx.save();
    // Nền tối mờ
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#ffd700";
    ctx.shadowColor = "#ff9800";
    ctx.shadowBlur = 30;
    ctx.textAlign = "center";
    ctx.font = "bold 64px 'Segoe UI'";
    ctx.fillText("TRẬN ĐẤU KẾT THÚC", this.canvas.width/2, 100);

    ctx.shadowBlur = 10;
    ctx.fillStyle = "#fff";
    ctx.font = "32px 'Segoe UI'";
    ctx.fillText(`👑 Người chiến thắng: ${winnerName}`, this.canvas.width/2, 170);

    ctx.font = "20px 'Segoe UI'";
    ctx.fillStyle = "#aaa";
    ctx.shadowBlur = 0;
    ctx.fillText("Đang chuẩn bị màn đấu mới...", this.canvas.width/2, 220);

    ctx.restore();
  }

  // === BOSS ===
  drawBoss(x: number, y: number, size: number, hp: number, maxHp: number) {
    if (!this.isVisible(x, y, size * 2)) return;
    const ctx = this.ctx;
    ctx.save();
    
    // Body
    const grad = ctx.createRadialGradient(x, y, 0, x, y, size);
    grad.addColorStop(0, "#ff1744");
    grad.addColorStop(1, "#b71c1c");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, size / 2, 0, Math.PI * 2);
    ctx.fill();

    // Glow
    ctx.shadowColor = "#ff1744";
    ctx.shadowBlur = 20;
    ctx.strokeStyle = "#ff5252";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, size / 2 + 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // HP bar
    const barW = size;
    const barH = 6;
    const barX = x - barW / 2;
    const barY = y - size / 2 - 16;
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    this.roundRect(barX, barY, barW, barH, 3); ctx.fill();
    const hpPct = Math.max(0, hp / maxHp);
    const hpGrad = ctx.createLinearGradient(barX, barY, barX + barW * hpPct, barY);
    hpGrad.addColorStop(0, "#ff1744");
    hpGrad.addColorStop(1, "#ff8a80");
    ctx.fillStyle = hpGrad;
    this.roundRect(barX, barY, barW * hpPct, barH, 3); ctx.fill();

    // Label
    ctx.fillStyle = "#ff5252";
    ctx.font = "bold 14px 'Segoe UI'";
    ctx.textAlign = "center";
    ctx.fillText("💀 BOSS", x, barY - 6);

    ctx.restore();
  }

  // === HELPERS ===
  private roundRect(x: number, y: number, w: number, h: number, r: number) {
    this.ctx.beginPath();
    this.ctx.moveTo(x+r, y); this.ctx.lineTo(x+w-r, y);
    this.ctx.quadraticCurveTo(x+w, y, x+w, y+r);
    this.ctx.lineTo(x+w, y+h-r); this.ctx.quadraticCurveTo(x+w, y+h, x+w-r, y+h);
    this.ctx.lineTo(x+r, y+h); this.ctx.quadraticCurveTo(x, y+h, x, y+h-r);
    this.ctx.lineTo(x, y+r); this.ctx.quadraticCurveTo(x, y, x+r, y);
    this.ctx.closePath();
  }
}
