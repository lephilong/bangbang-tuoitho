import { Room, Client } from "colyseus";
import { GameState, Player, Bullet, Obstacle, KillEvent, ChatMessage, PowerUp } from "../schema/GameState";

// Tank definitions with 4 skills — CHỈ SỐ GỐC BANG BANG (HỆ SỐ LỚN)
const TANK_DEFINITIONS: Record<string, any> = {
  trieuvan: {
    hp: 2900, speed: 155, damage: 290, shootCooldown: 400, bulletSpeed: 800,
    skillQ: { cd: 12000, type: "tv_q" },
    skillSpace: { cd: 8000, type: "tv_space" },
    skillE: { cd: 10000, type: "tv_e" },
    skillR: { cd: 25000, type: "tv_r" },
    skillECooldown: 10000, skillType: "tv_e"
  },
  warrior: {
    hp: 3200, speed: 140, damage: 180, shootCooldown: 400, bulletSpeed: 500,
    skillQ: { cd: 6000, type: "shield_bash" },
    skillSpace: { cd: 10000, type: "iron_wall" },
    skillE: { cd: 8000, type: "shield" },
    skillR: { cd: 25000, type: "fortress" },
    skillECooldown: 8000, skillType: "shield"
  },
  assassin: {
    hp: 1800, speed: 200, damage: 320, shootCooldown: 250, bulletSpeed: 700,
    skillQ: { cd: 4000, type: "dash" },
    skillSpace: { cd: 10000, type: "smoke_bomb" },
    skillE: { cd: 6000, type: "backstab" },
    skillR: { cd: 20000, type: "shadow_dance" },
    skillECooldown: 4000, skillType: "dash"
  },
  support: {
    hp: 2600, speed: 155, damage: 150, shootCooldown: 350, bulletSpeed: 550,
    skillQ: { cd: 6000, type: "heal" },
    skillSpace: { cd: 10000, type: "aura_heal" },
    skillE: { cd: 8000, type: "slow_field" },
    skillR: { cd: 30000, type: "resurrect" },
    skillECooldown: 6000, skillType: "heal"
  },
  sniper: {
    hp: 1500, speed: 145, damage: 450, shootCooldown: 800, bulletSpeed: 900,
    skillQ: { cd: 7000, type: "focus" },
    skillSpace: { cd: 10000, type: "camouflage" },
    skillE: { cd: 8000, type: "piercing" },
    skillR: { cd: 25000, type: "headshot" },
    skillECooldown: 7000, skillType: "focus"
  },
  bomber: {
    hp: 3000, speed: 120, damage: 280, shootCooldown: 600, bulletSpeed: 400,
    skillQ: { cd: 6000, type: "cluster" },
    skillSpace: { cd: 10000, type: "mine" },
    skillE: { cd: 8000, type: "napalm" },
    skillR: { cd: 25000, type: "carpet_bomb" },
    skillECooldown: 6000, skillType: "cluster"
  },
  ninja: {
    hp: 1400, speed: 210, damage: 120, shootCooldown: 150, bulletSpeed: 650,
    skillQ: { cd: 5000, type: "teleport" },
    skillSpace: { cd: 8000, type: "shuriken_storm" },
    skillE: { cd: 10000, type: "clone" },
    skillR: { cd: 20000, type: "death_spin" },
    skillECooldown: 5000, skillType: "teleport"
  },
  blackpanther: {
    hp: 2801, speed: 160, damage: 245, shootCooldown: Math.floor(60000 / 60), // Lấy mốc Tốc Độ Bắn = 60 (RPM)
    bulletSpeed: 600,
    skillQ: { cd: 8000, type: "bp_pierce" },
    skillSpace: { cd: 25000, type: "bp_vua_san_ban" },
    skillE: { cd: 8000, type: "bp_tap_kich" },
    skillR: { cd: 6000, type: "bp_cuong_no" },
    skillECooldown: 6000, skillType: "bp_cuong_no"
  },
  kurumi: {
    hp: 2101, speed: 145, damage: 275, shootCooldown: Math.floor(60000 / 70), // Mốc gốc Tốc Độ Bắn = 70 (RPM)
    bulletSpeed: 750,
    skillQ: { cd: 8000, type: "kurumi_ngung_dong" },
    skillSpace: { cd: 30000, type: "kurumi_ket_gioi" },
    skillE: { cd: 5000, type: "kurumi_quang_am" },
    skillR: { cd: 12000, type: "kurumi_phan_than" },
    skillECooldown: 5000, skillType: "kurumi_quang_am"
  },
  naruto: {
    hp: 2200, speed: 160, damage: 250, shootCooldown: Math.floor(60000 / 80),
    bulletSpeed: 700,
    skillQ: { cd: 15000, type: "naruto_chakra" },
    skillSpace: { cd: 25000, type: "naruto_rasen_shuriken" },
    skillE: { cd: 8000, type: "naruto_phan_than_dan" },
    skillR: { cd: 8000, type: "naruto_rasen" },
    skillECooldown: 8000, skillType: "naruto_phan_than_dan"
  },
  gundam: {
    hp: 2500, speed: 160, damage: 320, shootCooldown: 300, bulletSpeed: 1100,
    skillQ: { cd: 8000, type: "gundam_q" },
    skillSpace: { cd: 25000, type: "gundam_space" },
    skillE: { cd: 12000, type: "gundam_e" },
    skillR: { cd: 15000, type: "gundam_r" },
    skillECooldown: 12000, skillType: "gundam_e"
  },
  ichigo: {
    hp: 2400, speed: 155, damage: 300, shootCooldown: 400, bulletSpeed: 800,
    skillQ: { cd: 8000, type: "ichigo_thuan_bo" },
    skillSpace: { cd: 35000, type: "ichigo_bankai" },
    skillE: { cd: 12000, type: "ichigo_getsuga" },
    skillR: { cd: 10000, type: "ichigo_tram_kich" },
    skillECooldown: 12000, skillType: "ichigo_getsuga"
  },
  zoro: {
    hp: 2300, speed: 165, damage: 320, shootCooldown: 320, bulletSpeed: 850,
    skillQ: { cd: 12000, type: "zoro_q" },
    skillSpace: { cd: 8000, type: "zoro_space" },
    skillE: { cd: 12000, type: "zoro_e" },
    skillR: { cd: 28000, type: "zoro_r" },
    skillECooldown: 12000, skillType: "zoro_e"
  },
  phuonghoanglua: {
    hp: 2100, speed: 160, damage: 240, shootCooldown: 500, bulletSpeed: 700,
    skillQ: { cd: 10000, type: "phl_q" },
    skillSpace: { cd: 30000, type: "phl_space" },
    skillE: { cd: 8000, type: "phl_e" },
    skillR: { cd: 15000, type: "phl_r" },
    skillECooldown: 8000, skillType: "phl_e"
  },
  quancong: {
    hp: 3100, speed: 145, damage: 280, shootCooldown: 500, bulletSpeed: 750,
    skillQ: { cd: 12000, type: "quancong_vo_thanh" },
    skillSpace: { cd: 28000, type: "quancong_space" },
    skillE: { cd: 10000, type: "quancong_e" },
    skillR: { cd: 15000, type: "quancong_r" },
    skillECooldown: 10000, skillType: "quancong_e"
  },
};

/** Input gửi từ client mỗi frame */
interface PlayerInput {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  turretAngle: number;
  shoot: boolean;
  skillQ: boolean;
  skillSpace: boolean;
  skillE: boolean;
  skillR: boolean;
  mouseWorldX?: number;
  mouseWorldY?: number;
}

let bulletIdCounter = 0;
let powerUpIdCounter = 0;

/**
 * BattleRoom — Phòng chiến đấu chính v2
 * Map 3200x1800 + Power-ups + Respawn bất tử
 */
export class BattleRoom extends Room<GameState> {
  maxClients = 10;
  private TICK_RATE = 1000 / 60;

  onCreate(options: any) {
    const gameMode = options?.gameMode || "ffa";
    console.log(`🎮 BattleRoom created! Mode: ${gameMode}`);
    this.setState(new GameState());
    this.state.gameMode = gameMode;

    this.generateMap();
    this.spawnPowerUps();
    
    if (gameMode === "boss") {
      this.spawnBoss(); // Chế độ Boss Liên Xoay
    } else if (gameMode === "pve") {
      this.state.currentWave = 0;
      this.state.totalWaves = 5;
      this.startWave();
    } else {
      this.spawnBots(2); // 2 bot chiến đấu để test skill
    }

    // === CHAT ===
    this.onMessage("chat", (client: Client, data: { message: string }) => {
      const player = this.state.players.get(client.sessionId);
      if (!player || !data.message || data.message.trim().length === 0) return;
      const msg = new ChatMessage();
      msg.senderId = client.sessionId;
      msg.senderName = player.name;
      msg.message = data.message.trim().substring(0, 100);
      msg.timestamp = Date.now();
      msg.teamId = "";
      this.state.chatMessages.push(msg);
      while (this.state.chatMessages.length > 20) this.state.chatMessages.shift();
    });

    // === INPUT ===
    this.onMessage("input", (client: Client, input: PlayerInput) => {
      if (this.state.status !== "playing") return;

      const player = this.state.players.get(client.sessionId);
      if (!player || !player.alive) return;

      let dx = 0, dy = 0;
      if (input.up) dy -= 1;
      if (input.down) dy += 1;
      if (input.left) dx -= 1;
      if (input.right) dx += 1;

      if (dx !== 0 && dy !== 0) {
        const len = Math.sqrt(dx * dx + dy * dy);
        dx /= len; dy /= len;
      }

      if (dx !== 0 || dy !== 0) {
        player.targetBodyAngle = Math.atan2(dy, dx);
      }

      const speed = player.speed * (this.TICK_RATE / 1000);
      const newX = player.x + dx * speed;
      const newY = player.y + dy * speed;

      if (!this.collidesWithObstacle(newX, newY, 18)) {
        player.x = Math.max(20, Math.min(this.state.mapWidth - 20, newX));
        player.y = Math.max(20, Math.min(this.state.mapHeight - 20, newY));
        player.vx = dx * speed; player.vy = dy * speed;
      } else {
        player.vx = 0; player.vy = 0;
      }

      player.turretAngle = input.turretAngle;

      // Bắn
      if (input.shoot) {
        const now = Date.now();
        if (now - player.lastShootTime >= player.shootCooldown) {
          player.lastShootTime = now;
          if ((player as any)._empoweredE) {
            this.executeEmpoweredLaser(client.sessionId, player);
            (player as any)._empoweredE = false;
          } else {
            this.spawnBullet(client.sessionId, player);
          }
        }
      }

      // === 4 SKILLS: Q, W, E, R ===
      const tankDef = TANK_DEFINITIONS[player.tankType] || TANK_DEFINITIONS.warrior;
      const skillInputs = [
        { pressed: input.skillQ, cd: "skillQCooldown", maxCd: "skillQMaxCooldown", def: tankDef.skillQ },
        { pressed: input.skillSpace, cd: "skillSpaceCooldown", maxCd: "skillSpaceMaxCooldown", def: tankDef.skillSpace },
        { pressed: input.skillE, cd: "skillECooldown", maxCd: "skillEMaxCooldown", def: tankDef.skillE },
        { pressed: input.skillR, cd: "skillRCooldown", maxCd: "skillRMaxCooldown", def: tankDef.skillR },
      ];

      for (const si of skillInputs) {
        if (si.pressed && (player as any)[si.cd] <= 0 && si.def) {
          this.executeSkill(client.sessionId, player, si.def.type, dx, dy, input.mouseWorldX, input.mouseWorldY);
          (player as any)[si.cd] = si.def.cd;
          player.rage = Math.min(100, player.rage + 8);
        }
      }
    });

    // === START GAME ===
    this.onMessage("start_game", (client: Client) => {
      // Chỉ host hoặc logic nội bộ mới gọi (tạm thời bất kỳ ai click start cũng được)
      if (this.state.status !== "waiting") return;
      this.state.status = "playing";
      
      this.broadcast("chat", { message: "🚀 TRẬN CHIẾN BẮT ĐẦU!" });

      // Đưa tất cả Player về 2 Căn Cứ Xanh / Đỏ
      this.state.players.forEach((p, sessionId) => {
        if (!p.teamId) return; // Bỏ qua nếu không có team
        let bx, by;
        // Chia vị trí Y rải rác một chút
        const randomY = this.state.mapHeight / 2 + (Math.random() - 0.5) * 400;
        
        if (p.teamId === "blue") {
           bx = 100 + Math.random() * 200; // X: 100 -> 300
        } else {
           bx = this.state.mapWidth - 300 + Math.random() * 200; // X: 2900 -> 3100
        }
        p.x = bx;
        p.y = randomY;
        p.hp = p.maxHp;
        p.alive = true;
      });
    });

    this.setSimulationInterval((deltaTime) => this.update(deltaTime), this.TICK_RATE);
  }

  /** Thực thi kỹ năng — Trung tâm logic 4 skills */
  executeSkill(ownerId: string, player: Player, skillType: string, dx: number, dy: number, mouseWorldX?: number, mouseWorldY?: number) {
    const angle = player.turretAngle;

    switch (skillType) {
      // === WARRIOR ===
      case "shield_bash": {
        // Dash ngắn 80px + gây DMG kẻ địch gần
        const bx = player.x + Math.cos(angle) * 80;
        const by = player.y + Math.sin(angle) * 80;
        if (!this.collidesWithObstacle(bx, by, 18)) {
          player.x = Math.max(20, Math.min(this.state.mapWidth-20, bx));
          player.y = Math.max(20, Math.min(this.state.mapHeight-20, by));
        }
        this.aoeDamage(ownerId, player, 50, player.damage * 1.2);
        break;
      }
      case "iron_wall":
        player.hp = Math.min(player.maxHp, player.hp + 400);
        player.invincibleTimer = Math.max(player.invincibleTimer, 1500);
        break;
      case "shield":
        player.hp = Math.min(player.maxHp, player.hp + 250);
        break;
      case "fortress":
        player.invincibleTimer = 3000;
        // Bắn 8 hướng
        for (let i = 0; i < 8; i++) {
          this.spawnBullet(ownerId, player, 1.5, (Math.PI * 2 / 8) * i);
        }
        break;

      // === ASSASSIN ===
      case "dash":
        if (dx !== 0 || dy !== 0) {
          const dashX = player.x + dx * 140;
          const dashY = player.y + dy * 140;
          if (!this.collidesWithObstacle(dashX, dashY, 18)) {
            player.x = Math.max(20, Math.min(this.state.mapWidth-20, dashX));
            player.y = Math.max(20, Math.min(this.state.mapHeight-20, dashY));
          }
        }
        break;
      case "smoke_bomb":
        player.invincibleTimer = 2000;
        player.speed += 60;
        this.clock.setTimeout(() => { player.speed -= 60; }, 2000);
        break;
      case "backstab":
        this.spawnBullet(ownerId, player, 3.0);
        break;
      case "shadow_dance":
        for (let d = 0; d < 3; d++) {
          this.clock.setTimeout(() => {
            if (!player.alive) return;
            const sdx = player.x + Math.cos(angle + d * 0.5) * 100;
            const sdy = player.y + Math.sin(angle + d * 0.5) * 100;
            if (!this.collidesWithObstacle(sdx, sdy, 18)) {
              player.x = Math.max(20, Math.min(this.state.mapWidth-20, sdx));
              player.y = Math.max(20, Math.min(this.state.mapHeight-20, sdy));
            }
            this.aoeDamage(ownerId, player, 60, player.damage * 1.5);
          }, d * 300);
        }
        break;

      // === SUPPORT ===
      case "heal":
        player.hp = Math.min(player.maxHp, player.hp + 350);
        break;
      case "aura_heal":
        this.state.players.forEach((target, tid) => {
          if (tid === ownerId || !target.alive) return;
          if (this.state.gameMode === "team" && player.teamId !== target.teamId) return;
          const d = Math.sqrt((player.x-target.x)**2 + (player.y-target.y)**2);
          if (d < 150) target.hp = Math.min(target.maxHp, target.hp + 200);
        });
        player.hp = Math.min(player.maxHp, player.hp + 200);
        break;
      case "slow_field":
        this.state.players.forEach((target, tid) => {
          if (tid === ownerId || !target.alive) return;
          if (this.state.gameMode === "team" && player.teamId && player.teamId === target.teamId) return;
          const d = Math.sqrt((player.x-target.x)**2 + (player.y-target.y)**2);
          if (d < 120) {
            target.speed -= 50;
            this.clock.setTimeout(() => { target.speed += 50; }, 3000);
          }
        });
        break;
      case "resurrect":
        player.invincibleTimer = 2000;
        player.hp = player.maxHp;
        break;

      // === SNIPER ===
      case "focus":
        this.spawnBullet(ownerId, player, 2.0);
        break;
      case "camouflage":
        player.invincibleTimer = 1500;
        break;
      case "piercing":
        this.spawnBullet(ownerId, player, 1.5);
        this.spawnBullet(ownerId, player, 1.5);
        break;
      case "headshot":
        this.spawnBullet(ownerId, player, 5.0);
        break;

      // === BOMBER ===
      case "cluster":
        for (let i = -2; i <= 2; i++) {
          this.spawnBullet(ownerId, player, 1.0, angle + i * 0.3);
        }
        break;
      case "mine":
        // Đặt mìn = spawn đạn đứng yên
        this.spawnBullet(ownerId, player, 2.5, angle);
        break;
      case "napalm":
        for (let i = -1; i <= 1; i++) {
          this.spawnBullet(ownerId, player, 1.3, angle + i * 0.15);
        }
        break;
      case "carpet_bomb":
        for (let i = 0; i < 10; i++) {
          this.clock.setTimeout(() => {
            if (!player.alive) return;
            const randAngle = angle + (Math.random() - 0.5) * 1.2;
            this.spawnBullet(ownerId, player, 1.2, randAngle);
          }, i * 120);
        }
        break;

      // === NINJA ===
      case "teleport": {
        const tpX = player.x + Math.cos(angle) * 180;
        const tpY = player.y + Math.sin(angle) * 180;
        const cx = Math.max(30, Math.min(this.state.mapWidth-30, tpX));
        const cy = Math.max(30, Math.min(this.state.mapHeight-30, tpY));
        if (!this.collidesWithObstacle(cx, cy, 18)) {
          player.x = cx; player.y = cy;
        }
        break;
      }
      case "shuriken_storm":
        for (let i = 0; i < 8; i++) {
          this.spawnBullet(ownerId, player, 1.0, (Math.PI * 2 / 8) * i);
        }
        break;
      case "clone":
        // Giả lập phân thân = bất tử 2s
        player.invincibleTimer = 2000;
        break;
      case "death_spin":
        for (let i = 0; i < 12; i++) {
          this.clock.setTimeout(() => {
            if (!player.alive) return;
            this.spawnBullet(ownerId, player, 0.8, angle + (Math.PI * 2 / 12) * i);
          }, i * 150);
        }
        break;

      // === BLACK PANTHER (Chính xác theo game gốc) ===

      case "bp_pierce":
        // Q: Xuyên Giáp — Bắn 1 viên đạn xuyên thấu x3 DMG
        this.spawnBullet(ownerId, player, 3.0, angle);
        break;

      case "bp_cuong_no": {
        // R: CUỒNG NỘ — CD 6s
        // Bị Động: +30% tốc độ (đã tính trong stats)
        // Chủ Động: Xông về mục tiêu → 145% DMG + đứng hình 1s → nhảy lùi → ném 5 đạn (194% DMG + giảm tốc)
        const rAngle = angle;

        // Phase 1: Dash tới 160px
        const dashX = player.x + Math.cos(rAngle) * 160;
        const dashY = player.y + Math.sin(rAngle) * 160;
        const clampDX = Math.max(30, Math.min(this.state.mapWidth - 30, dashX));
        const clampDY = Math.max(30, Math.min(this.state.mapHeight - 30, dashY));
        if (!this.collidesWithObstacle(clampDX, clampDY, 18)) {
          player.x = clampDX; player.y = clampDY;
        }

        // Phase 2: Gây 145% DMG cho kẻ địch gần + "đứng hình" (giảm tốc)
        this.state.players.forEach((target, tid) => {
          if (tid === ownerId || !target.alive) return;
          if (this.state.gameMode === "team" && player.teamId && player.teamId === target.teamId) return;
          if (target.invincibleTimer > 0) return;
          const d = Math.sqrt((player.x - target.x)**2 + (player.y - target.y)**2);
          if (d < 60) {
            target.hp -= Math.round(player.damage * 1.45);
            // Stun 1s = giảm tốc 80% trong 1s
            const origSpeed = target.speed;
            target.speed = Math.round(target.speed * 0.2);
            this.clock.setTimeout(() => { target.speed = origSpeed; }, 1000);
          }
        });

        // Phase 3: Nhảy lùi vòng cung (sau 300ms đứng hình)
        this.clock.setTimeout(() => {
          if (!player.alive) return;
          const backX = player.x - Math.cos(rAngle) * 130; // Giãn xa ra 1 tí cho rõ animation
          const backY = player.y - Math.sin(rAngle) * 130;
          const cbX = Math.max(30, Math.min(this.state.mapWidth - 30, backX));
          const cbY = Math.max(30, Math.min(this.state.mapHeight - 30, backY));
          
          let t = 0;
          const startX = player.x;
          const startY = player.y;
          // Lấy đà và Bật nhảy trong 250ms (mỗi 25ms = 1 khung hình)
          const jumpInterval = this.clock.setInterval(() => {
            t += 0.1;
            if (t >= 1) {
              player.altitude = 0;
              if (!this.collidesWithObstacle(cbX, cbY, 18)) {
                player.x = cbX; player.y = cbY;
              }
              jumpInterval.clear();

              // Phase 4: Ném đạn ra khi vừa chạm đất
              for (let i = -2; i <= 2; i++) {
                this.spawnBullet(ownerId, player, 1.94, rAngle + i * 0.25);
              }
              this.state.players.forEach((target, tid) => {
                if (tid === ownerId || !target.alive) return;
                if (this.state.gameMode === "team" && player.teamId && player.teamId === target.teamId) return;
                const d = Math.sqrt((player.x - target.x)**2 + (player.y - target.y)**2);
                if (d < 120) {
                  const os = target.speed;
                  target.speed = Math.round(target.speed * 0.5);
                  this.clock.setTimeout(() => { target.speed = os; }, 2000);
                }
              });
            } else {
              const nx = startX + (cbX - startX) * t;
              const ny = startY + (cbY - startY) * t;
              if (!this.collidesWithObstacle(nx, ny, 18)) {
                player.x = nx;
                player.y = ny;
              }
              // Quỹ đạo Parabol: Độ cao tối đa 70px ở t = 0.5
              player.altitude = 4 * 70 * t * (1 - t);
            }
          }, 25);
        }, 300);
        break;
      }

      case "bp_tap_kich": {
        // E: TẬP KÍCH HOANG DÃ — CD 8s
        // Xung kích lần 1: 125% DMG cho đơn vị đầu tiên va chạm
        // Xung kích lần 2: 165% DMG cho TẤT CẢ trên đường
        const eAngle = angle;

        // Charge 1: Lướt 130px → 125% DMG cho mục tiêu đầu tiên
        const c1X = player.x + Math.cos(eAngle) * 130;
        const c1Y = player.y + Math.sin(eAngle) * 130;
        const cc1X = Math.max(30, Math.min(this.state.mapWidth - 30, c1X));
        const cc1Y = Math.max(30, Math.min(this.state.mapHeight - 30, c1Y));
        if (!this.collidesWithObstacle(cc1X, cc1Y, 18)) {
          player.x = cc1X; player.y = cc1Y;
        }

        // Tìm và gây DMG cho mục tiêu đầu tiên
        let firstTarget: Player | null = null;
        let firstDist = Infinity;
        this.state.players.forEach((target, tid) => {
          if (tid === ownerId || !target.alive) return;
          if (this.state.gameMode === "team" && player.teamId && player.teamId === target.teamId) return;
          if (target.invincibleTimer > 0) return;
          const d = Math.sqrt((player.x - target.x)**2 + (player.y - target.y)**2);
          if (d < 65 && d < firstDist) { firstDist = d; firstTarget = target; }
        });
        let firstKilled = false;
        if (firstTarget) {
          (firstTarget as Player).hp -= Math.round(player.damage * 1.25);
          if ((firstTarget as Player).hp <= 0) firstKilled = true;
        }

        // Charge 2 (sau 250ms): Xung kích lần 2 — 165% DMG cho TẤT CẢ trên đường
        this.clock.setTimeout(() => {
          if (!player.alive) return;

          // Nếu mục tiêu lần 1 chết → nhắm mục tiêu gần nhất
          let charge2Angle = eAngle;
          if (firstKilled) {
            let nearest: Player | null = null;
            let minD = Infinity;
            this.state.players.forEach((t, tid) => {
              if (tid === ownerId || !t.alive) return;
              if (this.state.gameMode === "team" && player.teamId && player.teamId === t.teamId) return;
              const dist = Math.sqrt((player.x - t.x)**2 + (player.y - t.y)**2);
              if (dist < minD) { minD = dist; nearest = t; }
            });
            if (nearest) {
              charge2Angle = Math.atan2((nearest as Player).y - player.y, (nearest as Player).x - player.x);
            }
          }

          const c2X = player.x + Math.cos(charge2Angle) * 130;
          const c2Y = player.y + Math.sin(charge2Angle) * 130;
          const cc2X = Math.max(30, Math.min(this.state.mapWidth - 30, c2X));
          const cc2Y = Math.max(30, Math.min(this.state.mapHeight - 30, c2Y));
          if (!this.collidesWithObstacle(cc2X, cc2Y, 18)) {
            player.x = cc2X; player.y = cc2Y;
          }

          // 165% DMG cho TẤT CẢ đơn vị trên đường
          this.aoeDamage(ownerId, player, 70, player.damage * 1.65);
        }, 250);
        break;
      }

      case "bp_vua_san_ban": {
        // SPACE (ULT): VUA SĂN BẮN — CD 25s
        // Biến mất → 7 lần tấn công ngẫu nhiên đơn vị xung quanh
        // 6 lần đầu: 272% DMG, lần 7: 438% DMG + đẩy lùi
        // Mục tiêu bị trúng giảm 50% hiệu quả hồi máu (simulate = giảm HP thêm)
        player.invincibleTimer = 4000; // Biến mất = bất tử

        for (let shot = 0; shot < 7; shot++) {
          this.clock.setTimeout(() => {
            if (!player.alive) return;

            // Tìm kẻ địch ngẫu nhiên xung quanh (ưu tiên gần nhất)
            const enemies: { player: Player; tid: string }[] = [];
            this.state.players.forEach((t, tid) => {
              if (tid === ownerId || !t.alive) return;
              if (this.state.gameMode === "team" && player.teamId && player.teamId === t.teamId) return;
              const dist = Math.sqrt((player.x - t.x)**2 + (player.y - t.y)**2);
              if (dist < 400) enemies.push({ player: t, tid });
            });

            if (enemies.length > 0) {
              // Chọn ngẫu nhiên 1 mục tiêu
              const target = enemies[Math.floor(Math.random() * enemies.length)];
              const isFinal = shot === 6;
              const dmgMult = isFinal ? 4.38 : 2.72;

              // Di chuyển sát mục tiêu
              const tx = target.player.x + (Math.random() - 0.5) * 40;
              const ty = target.player.y + (Math.random() - 0.5) * 40;
              player.x = Math.max(30, Math.min(this.state.mapWidth - 30, tx));
              player.y = Math.max(30, Math.min(this.state.mapHeight - 30, ty));

              // Gây DMG
              if (target.player.invincibleTimer <= 0) {
                target.player.hp -= Math.round(player.damage * dmgMult);
              }

              // Bắn đạn hướng mục tiêu (visual)
              const shotAngle = Math.atan2(target.player.y - player.y, target.player.x - player.x);
              this.spawnBullet(ownerId, player, dmgMult * 0.3, shotAngle);

              // Lần 7: Đẩy lùi mục tiêu
              if (isFinal && target.player.invincibleTimer <= 0) {
                const pushAngle = Math.atan2(target.player.y - player.y, target.player.x - player.x);
                const pushDist = 80;
                target.player.x = Math.max(30, Math.min(this.state.mapWidth - 30,
                  target.player.x + Math.cos(pushAngle) * pushDist));
                target.player.y = Math.max(30, Math.min(this.state.mapHeight - 30,
                  target.player.y + Math.sin(pushAngle) * pushDist));
              }

              // AoE lên đơn vị xung quanh mục tiêu
              this.state.players.forEach((t2, tid2) => {
                if (tid2 === ownerId || tid2 === target.tid || !t2.alive) return;
                if (this.state.gameMode === "team" && player.teamId && player.teamId === t2.teamId) return;
                if (t2.invincibleTimer > 0) return;
                const d2 = Math.sqrt((target.player.x - t2.x)**2 + (target.player.y - t2.y)**2);
                if (d2 < 80) {
                  t2.hp -= Math.round(player.damage * dmgMult * 0.5);
                }
              });
            } else {
              // Không có địch → xuất hiện tại chỗ và tung đòn cuối
              if (shot === 6) {
                for (let i = 0; i < 8; i++) {
                  this.spawnBullet(ownerId, player, 2.0, (Math.PI * 2 / 8) * i);
                }
              }
            }
          }, shot * 400);
        }
        break;
      }

      // ================== TRIỆU VÂN ==================
      case "tv_q": {
        player.speed *= 1.3;
        player.shootCooldown = Math.max(100, player.shootCooldown - 150);
        this.clock.setTimeout(() => {
          if (player.alive) {
            player.speed /= 1.3;
            player.shootCooldown += 150;
          }
        }, 5000);
        break;
      }
      case "tv_space": {
        player.x += Math.cos(angle) * 200;
        player.y += Math.sin(angle) * 200;
        this.aoeDamage(ownerId, player, 100, player.damage * 3);
        break;
      }
      case "tv_e": {
        // Hất tung xung quanh
        this.aoeDamage(ownerId, player, 150, player.damage * 1.8);
        this.state.players.forEach((p) => {
          if (p.teamId !== player.teamId && p.alive) {
            const dist = Math.hypot(p.x - player.x, p.y - player.y);
            if (dist <= 150) {
               const pushAng = Math.atan2(p.y - player.y, p.x - player.x);
               p.x += Math.cos(pushAng) * 60;
               p.y += Math.sin(pushAng) * 60;
            }
          }
        });
        break;
      }
      case "tv_r": {
        // Phóng Rồng (Giống laser xuyên qua nhưng to)
        const bullet = new Bullet();
        bullet.x = player.x + Math.cos(angle) * 40;
        bullet.y = player.y + Math.sin(angle) * 40;
        bullet.angle = angle;
        bullet.ownerId = ownerId;
        bullet.speed = 900;
        bullet.teamId = player.teamId;
        bullet.tankType = "trieuvan";
        bullet.damage = player.damage * 4.0;
        bullet.isLaser = true;
        (bullet as any)._piercing = true;
        this.state.bullets.set(`b_${bulletIdCounter++}`, bullet);
        break;
      }

      // === KURUMI ===
      // Q — Ngưng Đông (CD 8s): Bắn đạn thời gian, trúng đích gây 150% DMG + giảm tốc địch mạnh 3s
      case "kurumi_ngung_dong": {
        const rootX = player.x + Math.cos(angle) * 150;
        const rootY = player.y + Math.sin(angle) * 150;
        this.state.players.forEach((t, tid) => {
          if (tid === ownerId || !t.alive || t.invincibleTimer > 0) return;
          if (this.state.gameMode === "team" && player.teamId && player.teamId === t.teamId) return;
          const d = Math.sqrt((rootX - t.x)**2 + (rootY - t.y)**2);
          if (d < 120) {
             t.hp -= Math.round(player.damage * 1.5);
             const savedSpeed = t.speed;
             t.speed = Math.max(10, Math.floor(t.speed * 0.3)); // Giảm 70% tốc độ
             this.clock.setTimeout(() => { if(t.alive) t.speed = savedSpeed; }, 3000);
          }
        });
        this.spawnBullet(ownerId, player, 1.5);
        break;
      }

      // E — Viên Đạn Quang Âm (CD 5s): Lướt tới 1 đoạn + nạp đạn laze
      // Bấm chuột lần tiếp theo sẽ phóng Laze xuyên thấu + áp dụng hiệu ứng xoay vòng
      case "kurumi_quang_am": {
        // Lướt tới một đoạn (dash 80px theo hướng nòng súng)
        const dashDist = 80;
        const dashAngle = player.turretAngle;
        const newX = player.x + Math.cos(dashAngle) * dashDist;
        const newY = player.y + Math.sin(dashAngle) * dashDist;
        if (!this.collidesWithObstacle(newX, newY, 18)) {
          player.x = Math.max(20, Math.min(this.state.mapWidth - 20, newX));
          player.y = Math.max(20, Math.min(this.state.mapHeight - 20, newY));
        }
        player.invincibleTimer = 300; // Bất tử 0.3s trong lúc lướt

        // Nạp đạn laze chờ phát bắn kế tiếp
        (player as any)._empoweredE = true;
        
        break;
      }

      // Space — Kết Giới Thời Gian (CD 30s): 0.7s sau mở kết giới tại vị trí mục tiêu
      // Tạo vùng kết giới liên tục ảnh hưởng trong 3 giây
      // Giảm mạnh tốc di chuyển/tấn công/đạn bay, Im Lặng 0.5s
      case "kurumi_ket_gioi": {
        // Đặt kết giới tại vị trí con trỏ chuột (nếu có), nếu không thì 200px trước mặt
        const barrierX = mouseWorldX || (player.x + Math.cos(angle) * 200);
        const barrierY = mouseWorldY || (player.y + Math.sin(angle) * 200);
        const BARRIER_RADIUS = 250;
        const BARRIER_DURATION = 3000; // 3 giây
        const barrierOwnerId = ownerId;
        const barrierTeamId = player.teamId;

        // Delay 0.7s trước khi kích hoạt kết giới
        this.clock.setTimeout(() => {
          // Tạo obstacle hiển thị vùng kết giới trên map
          const zoneId = "barrier_" + Date.now().toString().slice(-6);
          this.addObstacle(zoneId, barrierX, barrierY, BARRIER_RADIUS * 2, BARRIER_RADIUS * 2, "barrier_zone", false);

          // Theo dõi những ai đã bị ảnh hưởng để khôi phục stats
          const affectedPlayers = new Map<string, { speed: number }>();

          // Kiểm tra liên tục mỗi 100ms trong 3 giây
          const checkInterval = this.clock.setInterval(() => {
            this.state.players.forEach((t, tid) => {
              if (tid === barrierOwnerId || !t.alive) return;
              if (this.state.gameMode === "team" && barrierTeamId && barrierTeamId === t.teamId) return;

              const d = Math.sqrt((barrierX - t.x)**2 + (barrierY - t.y)**2);

              if (d < BARRIER_RADIUS) {
                // Địch TRONG kết giới
                if (!affectedPlayers.has(tid)) {
                  // Lần đầu vào kết giới — lưu stats gốc + áp dụng debuff
                  affectedPlayers.set(tid, {
                    speed: t.speed
                  });
                  t.speed = Math.max(10, Math.floor(t.speed * 0.2));       // Giảm 80% tốc di chuyển

                  // Im Lặng 0.5s — tạm thời block skill (đặt tất cả CD lên 500ms)
                  if (t.skillQCooldown < 500) t.skillQCooldown = 500;
                  if (t.skillECooldown < 500) t.skillECooldown = 500;
                  if (t.skillSpaceCooldown < 500) t.skillSpaceCooldown = 500;
                  if (t.skillRCooldown < 500) t.skillRCooldown = 500;
                }
              } else {
                // Địch RA KHỎI kết giới — khôi phục stats
                if (affectedPlayers.has(tid)) {
                  const saved = affectedPlayers.get(tid)!;
                  t.speed = saved.speed;
                  affectedPlayers.delete(tid);
                }
              }
            });
          }, 100);

          // Sau 3 giây: xóa kết giới + khôi phục tất cả
          this.clock.setTimeout(() => {
            checkInterval.clear();
            // Khôi phục stats cho những ai còn trong vùng
            affectedPlayers.forEach((saved, tid) => {
              const t = this.state.players.get(tid);
              if (t && t.alive) {
                t.speed = saved.speed;
              }
            });
            affectedPlayers.clear();
            // Xóa obstacle hiển thị
            this.state.obstacles.delete(zoneId);
          }, BARRIER_DURATION);
        }, 700); // Delay 0.7 giây

        break;
      }

      // R — Phân Thân Tinh Linh (CD 12s):
      // Sẽ hiển thị một vòng đồng hồ La Mã tại con trỏ chuột, sau 1 giây thì Phân thân mới xuất hiện!
      case "kurumi_phan_than": {
        const cx = mouseWorldX || (player.x + Math.cos(angle) * 150);
        const cy = mouseWorldY || (player.y + Math.sin(angle) * 150);
        const clampX = Math.max(30, Math.min(this.state.mapWidth - 30, cx));
        const clampY = Math.max(30, Math.min(this.state.mapHeight - 30, cy));

        const clockId = "clock_" + Date.now().toString() + "_" + ownerId;
        // Gắn 1 obstacle làm "VFX Đồng hồ" tồn tại 1000ms
        this.addObstacle(clockId, clampX, clampY, 150, 150, "kurumi_clock", false);

        this.clock.setTimeout(() => {
          // Xóa hiệu ứng đồng hồ
          this.state.obstacles.delete(clockId);
          
          // Kiểm tra nếu người gọi đã chết hoặc game kết thúc thì hủy
          if (!player.alive) return;

          const cloneId = "clone_" + Date.now().toString().slice(-6) + "_" + ownerId;
          const clone = new Player();
          clone.name = "Ảo Ảnh";
          clone.tankType = "kurumi";
          clone.teamId = player.teamId;
          clone.hp = player.maxHp;                            // 100% HP bản thể
          clone.maxHp = player.maxHp;
          clone.speed = player.speed;                          // Di chuyển được
          clone.damage = player.damage;                        // 100% ATK bản thể
          clone.shootCooldown = player.shootCooldown;
          
          clone.x = clampX;
          clone.y = clampY;
          clone.targetBodyAngle = player.targetBodyAngle;
          clone.turretAngle = player.turretAngle;

          // Clone chỉ được dùng skill E (Quang Âm)
          clone.skillQMaxCooldown = 99999; clone.skillSpaceMaxCooldown = 99999;
          clone.skillEMaxCooldown = 5000;  
          clone.skillRMaxCooldown = 99999;

          // Đánh dấu clone tính sát thương
          (clone as any)._isClone = true;
          (clone as any)._damageTakenMultiplier = 2.0;

          this.state.players.set(cloneId, clone);

          // Tự chết sau 8 giây (kèm AoE)
          this.clock.setTimeout(() => {
            if (this.state.players.has(cloneId)) {
              const c = this.state.players.get(cloneId);
              if (c && c.alive) {
                this.aoeDamage(cloneId, c, 150, Math.floor(player.damage * 2.07));
                this.killAndRemoveClone(cloneId);
              }
            }
          }, 8000);

        }, 1000); // 1 Giây delay để đồng hồ chạy

        break;
      }

      // === NARUTO SKILLS ===
      
      // E/Rasen — (CD 8s): Lướt tới va chạm gây 196% ST + Định thân 1s -> Nảy lùi lại -> Tăng 50% tốc chạy & đánh 3s
      case "naruto_rasen": {
        const dashDist = 180;
        const newX = player.x + Math.cos(angle) * dashDist;
        const newY = player.y + Math.sin(angle) * dashDist;
        if (!this.collidesWithObstacle(newX, newY, 18)) {
          player.x = Math.max(20, Math.min(this.state.mapWidth - 20, newX));
          player.y = Math.max(20, Math.min(this.state.mapHeight - 20, newY));
        }
        player.invincibleTimer = 300; // Bất tử nhẹ lúc lướt
        let hitSomeone = false;
        
        // Định thân + Gây ST + Hút địch lại gần trung tâm va chạm
        this.state.players.forEach((t, tid) => {
          if (tid === ownerId || !t.alive || t.invincibleTimer > 0) return;
          if (this.state.gameMode === "team" && player.teamId && player.teamId === t.teamId) return;
          const d = Math.sqrt((player.x - t.x)**2 + (player.y - t.y)**2);
          if (d < 120) {
             hitSomeone = true;
             t.hp -= Math.floor(player.damage * 1.96);
             // Kéo nhẹ địch vào tâm (Hấp thu kẻ địch xung quanh)
             const pullDist = d * 0.5;
             const pullAngle = Math.atan2(player.y - t.y, player.x - t.x);
             t.x += Math.cos(pullAngle) * pullDist;
             t.y += Math.sin(pullAngle) * pullDist;
             
             // Định thân 1s
             const savedSpd = t.speed;
             t.speed = 0; 
             this.clock.setTimeout(() => { if(t.alive) t.speed = savedSpd; }, 1000);
          }
        });
        
        // Nếu va chạm mục tiêu sẽ lùi về sau 1 đoạn (Bounce back 80px)
        if (hitSomeone) {
           const backAngle = angle + Math.PI; // Ngược hướng lướt
           const backX = player.x + Math.cos(backAngle) * 80;
           const backY = player.y + Math.sin(backAngle) * 80;
           if (!this.collidesWithObstacle(backX, backY, 18)) {
             player.x = Math.max(20, Math.min(this.state.mapWidth - 20, backX));
             player.y = Math.max(20, Math.min(this.state.mapHeight - 20, backY));
           }
        }
        
        // Tăng 50% tốc độ di chuyển và tốc đánh trong 3s (Hồi 25 chakra tạm thời bỏ qua do chưa có cơ chế MP)
        player.speed += Math.floor(player.speed * 0.5);
        const origCD = player.shootCooldown;
        player.shootCooldown = Math.floor(player.shootCooldown * 0.5); // Tăng tốc đánh tức là giảm CD bắn
        this.clock.setTimeout(() => { 
          if(player.alive) {
            player.speed = Math.max(10, player.speed - Math.floor((player.speed * 0.5) / 1.5)); // Restore relative base
            player.shootCooldown = origCD;
          }
        }, 3000);
        break;
      }

      // ================== ICHIGO ==================
      case "ichigo_thuan_bo": {
        // Dash 180px
        const dashX = player.x + Math.cos(angle) * 180;
        const dashY = player.y + Math.sin(angle) * 180;
        if (!this.collidesWithObstacle(dashX, dashY, 18)) {
          player.x = Math.max(20, Math.min(this.state.mapWidth - 20, dashX));
          player.y = Math.max(20, Math.min(this.state.mapHeight - 20, dashY));
        }
        player.speed = player.speed * 1.3;
        this.clock.setTimeout(() => { if (player.alive) player.speed /= 1.3; }, 2000);
        break;
      }
      case "ichigo_bankai": {
        (player as any)._bankaiActive = true;
        const prevDmg = player.damage;
        player.damage *= 1.5;
        player.speed *= 1.2;
        this.clock.setTimeout(() => {
           if (player.alive) {
             player.damage = prevDmg;
             player.speed /= 1.2;
             (player as any)._bankaiActive = false;
           }
        }, 10000);
        break;
      }
      case "ichigo_getsuga": {
        const bullet = new Bullet();
        bullet.x = player.x + Math.cos(angle) * 40;
        bullet.y = player.y + Math.sin(angle) * 40;
        bullet.angle = angle;
        bullet.ownerId = ownerId;
        bullet.speed = 800; 
        bullet.teamId = player.teamId;
        bullet.tankType = player.tankType;
        bullet.damage = player.damage * 2.8; 
        bullet.isLaser = true; 
        const bulletId = `b_${bulletIdCounter++}`;
        this.state.bullets.set(bulletId, bullet);
        break;
      }
      case "ichigo_tram_kich": {
        player.x += Math.cos(angle) * 100;
        player.y += Math.sin(angle) * 100;
        this.aoeDamage(ownerId, player, 100, player.damage * 1.2);
        this.clock.setTimeout(() => {
          if(!player.alive) return;
          player.x += Math.cos(angle) * 100;
          player.y += Math.sin(angle) * 100;
          this.aoeDamage(ownerId, player, 100, player.damage * 1.2);
        }, 300);
        this.clock.setTimeout(() => {
          if(!player.alive) return;
          player.x += Math.cos(angle) * 100;
          player.y += Math.sin(angle) * 100;
          this.aoeDamage(ownerId, player, 100, player.damage * 1.2);
        }, 600);
        break;
      }
      // ================== GUNDAM ==================
      case "gundam_q": {
        player.speed *= 1.5;
        this.clock.setTimeout(() => { if (player.alive) player.speed /= 1.5; }, 4000);
        break;
      }
      case "gundam_space": {
        // Laser siêu bự (Hành lang laser khổng lồ 350% ST)
        const bullet = new Bullet();
        bullet.x = player.x + Math.cos(angle) * 40;
        bullet.y = player.y + Math.sin(angle) * 40;
        bullet.angle = angle;
        bullet.ownerId = ownerId;
        bullet.speed = 1200;
        bullet.teamId = player.teamId;
        bullet.tankType = player.tankType;
        bullet.damage = player.damage * 3.5;
        bullet.isLaser = true;
        (bullet as any)._piercing = true;
        this.state.bullets.set(`b_${bulletIdCounter++}`, bullet);
        break;
      }
      case "gundam_e": {
        // Tên lửa hướng đạo (6 quả) hướng về angle chuột
        for (let i = 0; i < 6; i++) {
          const spreadAngle = angle + (Math.random() - 0.5) * Math.PI; // Tỏa ra
          const bId = `b_${bulletIdCounter++}`;
          const bullet = new Bullet();
          bullet.x = player.x + Math.cos(spreadAngle) * 30;
          bullet.y = player.y + Math.sin(spreadAngle) * 30;
          bullet.angle = spreadAngle;
          bullet.ownerId = ownerId;
          bullet.speed = 500; // Bay chậm ban đầu
          bullet.teamId = player.teamId;
          bullet.tankType = "gundam";
          bullet.damage = player.damage * 0.8;
          (bullet as any)._isHoming = true;
          this.state.bullets.set(bId, bullet);
        }
        break;
      }
      case "gundam_r": {
        // Phản lực: Tốc độ di chuyển tăng 50% trong 4s
        player.speed *= 1.5;
        this.clock.setTimeout(() => { if (player.alive) player.speed /= 1.5; }, 4000);
        break;
      }
      // ================== QUAN CÔNG ==================
      case "quancong_vo_thanh": {
        (player as any)._dmgReduction = 0.6; // Giảm 60% sát thương nhận vào
        player.speed *= 1.3;
        (player as any)._qcVoThanh = true;
        this.clock.setTimeout(() => {
          if (player.alive) {
            (player as any)._dmgReduction = 0;
            player.speed /= 1.3;
            (player as any)._qcVoThanh = false;
          }
        }, 5000);
        break;
      }
      case "quancong_space": {
        // Vung đao xoay tròn điên cuồng xung quanh bản thân (aoe liên tục)
        player.speed *= 1.4;
        let count = 0;
        const spinInterval = this.clock.setInterval(() => {
          if (!player.alive) { spinInterval.clear(); return; }
          this.aoeDamage(ownerId, player, 160, player.damage * 1.5);
          count++;
          if (count >= 6) { // 3 seconds (6x 0.5s)
             player.speed /= 1.4;
             spinInterval.clear();
          }
        }, 500);
        break;
      }
      case "quancong_e": {
        // Lướt ngắn và chém choáng
        player.x += Math.cos(angle) * 150;
        player.y += Math.sin(angle) * 150;
        this.aoeDamage(ownerId, player, 120, player.damage * 2.0);
        this.state.players.forEach((p, id) => {
          if (p.teamId !== player.teamId && p.alive) {
            const dist = Math.hypot(p.x - player.x, p.y - player.y);
            if (dist <= 120) {
              const spd = p.speed;
              p.speed = 0;
              this.clock.setTimeout(() => { if (p.alive && p.speed === 0) p.speed = spd; }, 1500);
            }
          }
        });
        break;
      }
      case "quancong_r": {
        // Phóng 3 tia đao khí xuyên thấu
        for (let i = -1; i <= 1; i++) {
          const spreadAngle = angle + i * 0.25;
          this.spawnBullet(ownerId, player, 1.6, spreadAngle, true, false);
        }
        break;
      }
      // ================== ZORO ==================
      case "zoro_q": {
        player.speed *= 1.2;
        player.damage *= 1.3;
        this.clock.setTimeout(() => {
          if (player.alive) {
            player.speed /= 1.2;
            player.damage /= 1.3;
          }
        }, 5000);
        break;
      }
      case "zoro_space": {
        player.x += Math.cos(angle) * 200;
        player.y += Math.sin(angle) * 200;
        this.aoeDamage(ownerId, player, 100, player.damage * 2.5);
        break;
      }
      case "zoro_e": {
        // Phóng 3 kiếm khí
        for (let i = -1; i <= 1; i++) {
          const spreadAngle = angle + (i * 0.2);
          this.spawnBullet(ownerId, player, 1.5, spreadAngle, true, false);
        }
        break;
      }
      case "zoro_r": {
        // Ashura (xoáy kiếm)
        let count = 0;
        const asuraInterval = this.clock.setInterval(() => {
          if (!player.alive) { asuraInterval.clear(); return; }
          this.aoeDamage(ownerId, player, 150, player.damage * 1.5);
          count++;
          if (count >= 4) { // 2 seconds
            asuraInterval.clear();
          }
        }, 500);
        break;
      }
      // ================== PHƯỢNG HOÀNG LỬA ==================
      case "phl_q": {
        player.hp = Math.min(player.maxHp, player.hp + player.maxHp * 0.3);
        player.speed *= 1.5;
        this.clock.setTimeout(() => {
          if (player.alive) {
            player.speed /= 1.5;
          }
        }, 4000);
        break;
      }
      case "phl_space": {
        // Lướt thả vệt lửa
        player.x += Math.cos(angle) * 200;
        player.y += Math.sin(angle) * 200;
        // Bắn đạn ngược hướng lướt (tạo vệt)
        this.spawnBullet(ownerId, player, 0.5, angle + Math.PI, true, false);
        break;
      }
      case "phl_e": {
        // 5 quả cầu lửa hình quạt
        for(let i = -2; i <= 2; i++) {
          const spreadAngle = angle + (i * 0.2);
          this.spawnBullet(ownerId, player, 1.2, spreadAngle, true, false);
        }
        break;
      }
      case "phl_r": {
        // Mưa lửa thiên thạch - AOE liên tục
        let count = 0;
        const meteorInterval = this.clock.setInterval(() => {
          if (!player.alive) { meteorInterval.clear(); return; }
          this.aoeDamage(ownerId, player, 200, player.damage * 1.5);
          count++;
          if (count >= 8) { // 4 seconds
            meteorInterval.clear();
          }
        }, 500);
        break;
      }
      // ================== LỮ BỐ ==================
      case "lb_q": {
        player.damage *= 1.5;
        (player as any)._lifesteal = 0.2; // 20% hút máu
        this.clock.setTimeout(() => {
          if (player.alive) {
            player.damage /= 1.5;
            (player as any)._lifesteal = 0;
          }
        }, 5000);
        break;
      }
      case "lb_space": { // Phương Thiên Kích (5 mũi kích đâm xuyên)
        for (let i = -2; i <= 2; i++) {
          const spreadAngle = angle + (i * 0.15);
          this.spawnBullet(ownerId, player, 1.3, spreadAngle, true, false);
        }
        break;
      }
      case "lb_e": { // Vô Song Trảm (Lướt tới chém xoáy gây choáng)
        player.x += Math.cos(angle) * 250;
        player.y += Math.sin(angle) * 250;
        this.aoeDamage(ownerId, player, 150, player.damage * 1.5);
        // FIXME: Chưa có logic gây choáng (stun) đơn giản, tạm thời sẽ thêm _stunned vào player nếu cần thiết hoặc chỉ gây sát thương lớn
        break;
      }
      case "lb_r": { // Chiến Thần Giáng Lâm (Nện kích cực mạnh)
        // 200% ST AOE
        this.aoeDamage(ownerId, player, 250, player.damage * 2.0);
        break;
      }
      // ================== THẠCH SANH ==================
      case "ts_q": {
        // Thạch Thuẫn: Reduce incoming damage logic (needs `_dmgReduction`) -> using naruto approach
        (player as any)._dmgReduction = 0.5;
        this.clock.setTimeout(() => {
          if (player.alive) {
            (player as any)._dmgReduction = 0;
          }
        }, 4000);
        break;
      }
      case "ts_space": {
        // Nỏ thần liên châu: Bắn 8 viên liên tục
        let bulletCount = 0;
        const arrowInterval = this.clock.setInterval(() => {
          if(!player.alive) { arrowInterval.clear(); return; }
          this.spawnBullet(ownerId, player, 1.2, angle + (Math.random() - 0.5) * 0.2, true, false);
          bulletCount++;
          if (bulletCount >= 8) arrowInterval.clear();
        }, 150);
        break;
      }
      case "ts_e": {
        // Ném rìu xuyên thấu: Spawn a big normal bullet that pieces 
        this.spawnBullet(ownerId, player, 2.0, angle, true, true);
        break;
      }
      case "ts_r": {
        // Đàn Thần Thôi Miên: Choáng AOE (Since we don't have explicit stun, reduce speed to almost 0)
        // Can be simulated using AOE that does small damage but applies a heavily slowdown debuff if we had it.
        // For now, large damage.
        this.aoeDamage(ownerId, player, 300, player.damage * 2.5);
        break;
      }
      // ================== NARUTO ==================
      // E — Đạn Tứ Phân Thân (CD 8s): 2.5s giảm 50% ST nhận. Cường hóa đạn = Phân Thân Liên Đạn
      case "naruto_phan_than_dan": {
        (player as any)._dmgReduction = 0.5;
        this.clock.setTimeout(() => { (player as any)._dmgReduction = 0; }, 2500);
        (player as any)._narutoPhanThanAmmo = 4; // Cấp 4 viên đạn cực mạnh
        break;
      }

      // Space — Phong độn Rasenshuriken (CD 25s): Tụ lực 0.5s -> Ném ra gây aoe cực lớn 350% ST + DOT
      case "naruto_rasen_shuriken": {
        const targetX = mouseWorldX || (player.x + Math.cos(angle) * 300);
        const targetY = mouseWorldY || (player.y + Math.sin(angle) * 300);
        const RADIUS = 250;
        const throwAngle = Math.atan2(targetY - player.y, targetX - player.x);

        // Khựng lại 0.5 giây để tụ lực (định thân bản thân)
        const savedPlayerSpd = player.speed;
        player.speed = 0;

        this.clock.setTimeout(() => {
          if (!player.alive) return;
          // Phục hồi tốc độ chạy sau khi ném
          player.speed = savedPlayerSpd;

          // Quăng ra một phi tiêu bay theo hướng chuột
          const bullet = new Bullet();
          bullet.x = player.x + Math.cos(throwAngle) * 40;
          bullet.y = player.y + Math.sin(throwAngle) * 40;
          bullet.angle = throwAngle;
          bullet.ownerId = ownerId;
          bullet.speed = 600; // Tốc độ bay của phi tiêu
          bullet.teamId = player.teamId;
          bullet.tankType = player.tankType || "warrior";
          bullet.damage = player.damage * 3.5; // Dùng làm dmg vụ nổ
          bullet.isRasenProjectile = true;
          (bullet as any)._isRasenshurikenProjectile = true;
          (bullet as any)._targetX = targetX;
          (bullet as any)._targetY = targetY;

          const bulletId = `b_${bulletIdCounter++}`;
          this.state.bullets.set(bulletId, bullet);
        }, 500); // Hành động ném sau 0.5s gồng

        break;
      }
    }
  }

  /** Kích hoạt bùm khối lốc xoáy Rasenshuriken */
  detonateRasenshuriken(ownerId: string, explosionX: number, explosionY: number, damageStr: number) {
        const RADIUS = 250;
        const player = this.state.players.get(ownerId);
        if (!player) return;

        // Cho ra obstacle dạng cảnh báo VFX (tồn tại mãi trong 4s DOT)
        const warningId = "warning_" + Date.now().toString();
        this.addObstacle(warningId, explosionX, explosionY, RADIUS*2, RADIUS*2, "naruto_shuriken_zone", false);

        // Ngay lập tức gây 350% ATK + Câm lặng 1s
        this.state.players.forEach((t, tid) => {
            if (tid === ownerId || !t.alive || t.invincibleTimer > 0) return;
            if (this.state.gameMode === "team" && player.teamId && player.teamId === t.teamId) return;
            const d = Math.sqrt((explosionX - t.x)**2 + (explosionY - t.y)**2);
            if (d < RADIUS) {
               t.hp -= Math.floor(damageStr);
               // Đánh dấu ký hiệu Rasengan trong 4.5s để cường hóa công thường
               (t as any)._rasenganMarkExpiry = Date.now() + 4500;
               // Câm lặng 1s
               if (t.skillQCooldown < 1000) t.skillQCooldown = 1000;
               if (t.skillECooldown < 1000) t.skillECooldown = 1000;
               if (t.skillSpaceCooldown < 1000) t.skillSpaceCooldown = 1000;
               if (t.skillRCooldown < 1000) t.skillRCooldown = 1000;
            }
        });
        
        // Gây 50% ST cho kiến trúc
        this.state.obstacles.forEach((obs, obsId) => {
            if (!obs.destructible) return;
            const d = Math.sqrt((explosionX - obs.x)**2 + (explosionY - obs.y)**2);
            if (d < RADIUS) {
              obs.hp -= Math.floor(damageStr * 0.5);
              if (obs.hp <= 0) this.state.obstacles.delete(obsId);
            }
        });

        // DOT: Duy trì 4s, mỗi 0.5s gây 50% ATK + Làm chậm 50%
        let ticks = 0;
        const dotInterval = this.clock.setInterval(() => {
            ticks++;
            if (ticks > 8) {
              dotInterval.clear();
              this.state.obstacles.delete(warningId); // Xóa Shuriken
              return;
            }
            this.state.players.forEach((t, tid) => {
              if (tid === ownerId || !t.alive || t.invincibleTimer > 0) return;
              if (this.state.gameMode === "team" && player.teamId && player.teamId === t.teamId) return;
              const d = Math.sqrt((explosionX - t.x)**2 + (explosionY - t.y)**2);
              if (d < RADIUS) {
                 t.hp -= Math.floor(player.damage * 0.5);
                 // Cộng dồn thời gian ấn ký nếu vẫn đứng trong bão
                 (t as any)._rasenganMarkExpiry = Date.now() + 1000;
                 // Làm chậm 50%
                 t.speed = Math.max(10, Math.floor(t.speed * 0.5)); 
              }
            });
            // Hủy kiến trúc xung quanh mỗi DOT tick
            this.state.obstacles.forEach((obs, obsId) => {
              if (!obs.destructible) return;
              const d = Math.sqrt((explosionX - obs.x)**2 + (explosionY - obs.y)**2);
              if (d < RADIUS) {
                obs.hp -= Math.floor(player.damage * 0.5 * 0.5);
                if (obs.hp <= 0) this.state.obstacles.delete(obsId);
              }
            });
        }, 500);
  }

  /** AoE damage quanh player */
  aoeDamage(ownerId: string, player: Player, radius: number, damage: number) {
    this.state.players.forEach((target, tid) => {
      if (tid === ownerId || !target.alive) return;
      if (this.state.gameMode === "team" && player.teamId && player.teamId === target.teamId) return;
      if (target.invincibleTimer > 0) return;
      const d = Math.sqrt((player.x-target.x)**2 + (player.y-target.y)**2);
      if (d < radius) {
        target.hp -= Math.round(damage);
      }
    });
  }

  countTeams(): { red: number; blue: number } {
    let red = 0, blue = 0;
    this.state.players.forEach(p => {
      if (p.teamId === "red") red++; else if (p.teamId === "blue") blue++;
    });
    return { red, blue };
  }

  /** Tạo map 3200x1800 với ranh giới tàng hình khớp ảnh Bản đồ gốc */
  generateMap() {
    let id = 0;
    const W = this.state.mapWidth;
    const H = this.state.mapHeight;

    // 1. Viền ngoài bọc toàn map (Không cho rơi ra khỏi ảnh)
    this.addObstacle(`o${id++}`, 0, 0, W, 20, "invisible", false);       // Top
    this.addObstacle(`o${id++}`, 0, H - 20, W, 20, "invisible", false); // Bottom
    this.addObstacle(`o${id++}`, 0, 0, 20, H, "invisible", false);       // Left
    this.addObstacle(`o${id++}`, W - 20, 0, 20, H, "invisible", false); // Right

    // 2. Vách núi đá phía trên
    this.addObstacle(`o${id++}`, 0, 0, 1400, 150, "invisible", false); // Núi đá trái
    this.addObstacle(`o${id++}`, 1800, 0, 1400, 150, "invisible", false); // Núi đá phải

    // 3. Rừng cây rậm rạp bên dưới
    this.addObstacle(`o${id++}`, 0, 1600, W, 200, "invisible", false);

    // 4. Rừng bao quanh Trái / Phải
    this.addObstacle(`o${id++}`, 0, 0, 150, H, "invisible", false);
    this.addObstacle(`o${id++}`, W - 150, 0, 150, H, "invisible", false);

    // --- CÁC VẬT CẢN BÊN TRONG BẢN ĐỒ (Map Trung Tâm) ---
    // Gốc cây dừa và tàn tích góc trên-trái
    this.addObstacle(`o${id++}`, 550, 280, 400, 100, "invisible", false);
    this.addObstacle(`o${id++}`, 720, 380, 120, 400, "invisible", false);

    // Chậu cây và vách đá giữa-trên
    this.addObstacle(`o${id++}`, 1600, 420, 450, 180, "invisible", false);

    // Bục đá góc trên-phải
    this.addObstacle(`o${id++}`, 2400, 450, 250, 150, "invisible", false);

    // Cành cây đổ và bụi chuối góc dưới-trái
    this.addObstacle(`o${id++}`, 300, 1050, 450, 250, "invisible", false);

    // Vũng nước và mô đất phía dưới-giữa-trái
    this.addObstacle(`o${id++}`, 950, 1150, 550, 200, "invisible", false);

    // Tháp cọ và bục đá chữ L đứng dọc bên phải
    this.addObstacle(`o${id++}`, 2080, 780, 140, 550, "invisible", false);
    this.addObstacle(`o${id++}`, 2220, 1000, 300, 120, "invisible", false);




    console.log(`🗺️ Map 3200x1800 generated: ${id} obstacles`);
  }

  /** Spawn power-ups trên map */
  spawnPowerUps() {
    const types = ["hp", "hp", "speed", "damage", "shield", "hp", "speed", "damage"];
    const positions = [
      [400, 900], [800, 500], [1200, 1300], [1600, 200],
      [2000, 1600], [2400, 900], [2800, 500], [1600, 1400],
    ];

    positions.forEach(([px, py], i) => {
      const pu = new PowerUp();
      pu.x = px;
      pu.y = py;
      pu.powerType = types[i];
      pu.active = true;
      this.state.powerUps.set(`pu_${powerUpIdCounter++}`, pu);
    });

    // Respawn power-ups mỗi 15 giây
    this.clock.setInterval(() => {
      this.state.powerUps.forEach((pu) => {
        if (!pu.active) pu.active = true;
      });
    }, 15000);

    console.log(`🎁 ${positions.length} power-ups spawned`);
  }

  /** Tạo Bot để người chơi test skill */
  spawnBots(count: number) {
    const botNames = ["Báo Đen", "Shadow", "Hunter", "Stealth", "Panther", "Night", "Claw", "Storm"];
    for (let i = 0; i < count; i++) {
      const type = "blackpanther"; // Tất cả bot dùng Black Panther
      const botId = `bot_${i + 1}`;
      const bot = new Player();
      bot.name = botNames[i % botNames.length] || `Bot ${i + 1}`;
      bot.tankType = type;
      
      const def = TANK_DEFINITIONS[type] || TANK_DEFINITIONS.warrior;
      bot.hp = def.hp;
      bot.maxHp = def.hp;
      bot.speed = def.speed * 0.6; // Bot di chuyển chậm hơn 40%
      bot.shootCooldown = def.shootCooldown + 600; // Bot bắn chậm hơn an toàn
      bot.teamId = "bot_team"; 
      
      // Cooldown init
      bot.skillQMaxCooldown = def.skillQ?.cd || 6000;
      bot.skillSpaceMaxCooldown = def.skillSpace?.cd || 8000;
      bot.skillEMaxCooldown = def.skillE?.cd || def.skillECooldown || 5000;
      bot.skillRMaxCooldown = def.skillR?.cd || 25000;

      const spawnPos = this.findSafeSpawn();
      bot.x = spawnPos.x;
      bot.y = spawnPos.y;
      
      this.state.players.set(botId, bot);
    }
    console.log(`🤖 Spawned ${count} Black Panther Bots`);
  }

  /** Chạy Ải PVE */
  startWave() {
    this.state.currentWave++;
    if (this.state.currentWave > this.state.totalWaves) {
      // Đã xong tất cả các vãi
      this.state.matchEnded = true;
      this.state.winnerName = "Đội Người Chơi";
      this.broadcast("chat", { message: "🎉 CHÚC MỪNG BẠN ĐÃ VƯỢT ALL ẢI CHIẾN DỊCH!" });
      this.handleMatchEnd();
      return;
    }
    
    this.broadcast("chat", { message: `⚔️ BẮT ĐẦU ẢI THỨ ${this.state.currentWave} / ${this.state.totalWaves} !` });
    
    // Custom số lượng quái theo Ải
    const numBots = this.state.currentWave * 2; 
    
    // Gọi tái cấu trúc spawn bots
    this.spawnBots(numBots);
    
    // Buff máu bot theo wave
    this.state.players.forEach((p, id) => {
      if (id.startsWith("bot_")) {
        p.maxHp = p.maxHp * (1 + 0.2 * this.state.currentWave);
        p.hp = p.maxHp;
        p.damage = p.damage * (1 + 0.1 * this.state.currentWave);
      }
    });
  }

  /** Tạo Boss Khổng Lồ */
  spawnBoss() {
    const bossId = "bot_boss";
    const boss = new Player();
    boss.name = "💀 MEGA PANTHER";
    boss.tankType = "blackpanther";
    boss.isBoss = true; // Flag vẽ size khổng lồ ở Client
    // Stats khủng bố
    boss.level = 50;
    boss.hp = 80000;
    boss.maxHp = 80000;
    boss.speed = 100;
    boss.damage = 500; // Boss đánh cực mạnh
    boss.shootCooldown = 600;
    boss.teamId = "boss_team"; 
    
    boss.skillQMaxCooldown = 6000;
    boss.skillSpaceMaxCooldown = 8000;
    boss.skillEMaxCooldown = 5000;
    boss.skillRMaxCooldown = 25000;

    boss.x = this.state.mapWidth / 2;
    boss.y = this.state.mapHeight / 2;
    
    this.state.players.set(bossId, boss);
    console.log(`👹 Sinh ra Boss MEGA PANTHER 50,000 HP!`);
  }

  /** Cập nhật Logic AI của Bots */
  updateBots(deltaTime: number) {
    const dt = deltaTime / 1000;
    const now = Date.now();
    
    this.state.players.forEach((bot, botId) => {
      // Xử lý AI cho bot_ và clone_ (phân thân Kurumi)
      const isBot = botId.startsWith("bot_");
      const isClone = botId.startsWith("clone_");
      if ((!isBot && !isClone) || !bot.alive) return;
      
      // 1. Tìm mục tiêu (địch) gần nhất
      let target: Player | null = null;
      let targetDist = Infinity;
      
      this.state.players.forEach((p, pid) => {
        if (pid === botId || !p.alive || p.invincibleTimer > 0) return;
        // Clone: không tấn công chủ nhân hoặc clone cùng team
        if (isClone) {
          const ownerSuffix = botId.split("_").pop(); // Lấy ownerId từ cloneId
          if (pid === ownerSuffix || pid.endsWith("_" + ownerSuffix)) return; // Không bắn chủ
          if (bot.teamId && bot.teamId === p.teamId) return; // Không bắn đồng đội
        } else {
          // Bot: chỉ nhắm player thực (không phải bot/clone)
          if (pid.startsWith("bot_") || pid.startsWith("clone_")) return;
        }
        const d = Math.sqrt((bot.x - p.x)**2 + (bot.y - p.y)**2);
        if (d < targetDist) { targetDist = d; target = p; }
      });
      
      if (target) {
        // 2. Nhắm vào mục tiêu
        bot.turretAngle = Math.atan2((target as Player).y - bot.y, (target as Player).x - bot.x);
        
        // 3. Di chuyển tiếp cận nếu còn xa (> 250px)
        if (targetDist > 250) {
          const mdx = Math.cos(bot.turretAngle);
          const mdy = Math.sin(bot.turretAngle);
          bot.bodyAngle = bot.turretAngle;

          const dx = mdx * bot.speed * dt;
          const dy = mdy * bot.speed * dt;
          if (!this.collidesWithObstacle(bot.x + dx, bot.y + dy, 18)) {
            bot.x = Math.max(20, Math.min(this.state.mapWidth - 20, bot.x + dx));
            bot.y = Math.max(20, Math.min(this.state.mapHeight - 20, bot.y + dy));
          }
        }
        
        // 4. Bắn đạn nếu gần (< 600px)
        if (targetDist < 600 && now - bot.lastShootTime >= bot.shootCooldown) {
          bot.lastShootTime = now;
          this.spawnBullet(botId, bot);
        }
        
        // 5. Dùng skill
        if (Math.random() < 0.005) {
          const def = TANK_DEFINITIONS[bot.tankType] || TANK_DEFINITIONS.warrior;
          let skills;
          if (isClone) {
            // Clone chỉ dùng skill E
            skills = [{ cd: "skillECooldown", def: def.skillE }];
          } else {
            skills = [
              { cd: "skillQCooldown", def: def.skillQ },
              { cd: "skillSpaceCooldown", def: def.skillSpace },
              { cd: "skillECooldown", def: def.skillE },
              { cd: "skillRCooldown", def: def.skillR },
            ];
          }
          const si = skills[Math.floor(Math.random() * skills.length)];
          if (si.def && (bot as any)[si.cd] <= 0) {
            this.executeSkill(botId, bot, si.def.type, 0, 0);
            (bot as any)[si.cd] = si.def.cd;
          }
        }
      } else {
        // Không có ai xung quanh -> xoay nòng ngẫu nhiên
        bot.turretAngle += dt * 0.5;
      }
    });
  }

  addObstacle(id: string, x: number, y: number, w: number, h: number, type: string, destructible: boolean) {
    const obs = new Obstacle();
    obs.x = x;
    obs.y = y;
    obs.width = w;
    obs.height = h;
    obs.obstacleType = type;
    obs.destructible = destructible;
    obs.hp = destructible ? 50 : 9999;
    this.state.obstacles.set(id, obs);
  }

  /** Kiểm tra va chạm hình tròn (player/bullet) vs hình chữ nhật (obstacle) */
  collidesWithObstacle(cx: number, cy: number, radius: number): boolean {
    let collided = false;
    this.state.obstacles.forEach((obs) => {
      if (collided) return;
      // Bỏ qua các vật cản dùng làm hiệu ứng hình ảnh (VFX)
      if (obs.obstacleType === "barrier_zone" || obs.obstacleType === "kurumi_clock" || obs.obstacleType === "naruto_shuriken_zone") return;
      // Tìm điểm gần nhất trên hình chữ nhật
      const nearestX = Math.max(obs.x, Math.min(cx, obs.x + obs.width));
      const nearestY = Math.max(obs.y, Math.min(cy, obs.y + obs.height));
      const dx = cx - nearestX;
      const dy = cy - nearestY;
      if (dx * dx + dy * dy < radius * radius) {
        collided = true;
      }
    });
    return collided;
  }

  /** Kiểm tra va chạm đạn vs vật cản, trả về obstacle bị trúng */
  bulletHitsObstacle(bx: number, by: number): string | null {
    let hitId: string | null = null;
    this.state.obstacles.forEach((obs, id) => {
      if (hitId) return;
      if (bx >= obs.x && bx <= obs.x + obs.width &&
          by >= obs.y && by <= obs.y + obs.height) {
        hitId = id;
      }
    });
    return hitId;
  }

  /** Phóng Laze cường hóa của Kurumi (sau khi đã lướt) */
  executeEmpoweredLaser(ownerId: string, player: Player) {
    // Bắn đạn laser xuyên thấu 260% ATK (isLaser = true)
    this.spawnBullet(ownerId, player, 2.6, undefined, true, true);

    // Xoay vòng 3 viên đạn (dùng counter để xác định viên nào)
    if (!(player as any)._quangAmStage) (player as any)._quangAmStage = 0;
    const stage = (player as any)._quangAmStage % 3;

    if (stage === 0) {
      // Viên Đạn I: Tăng 60% tốc bắn, kéo dài 2 giây
      const origCD = player.shootCooldown;
      player.shootCooldown = Math.floor(player.shootCooldown * 0.4); 
      this.clock.setTimeout(() => { if(player.alive) player.shootCooldown = origCD; }, 2000);
    } else if (stage === 1) {
      // Viên Đạn II: Làm chậm kẻ địch 60%, kéo dài 2 giây
      this.state.players.forEach((t, tid) => {
        if (tid === ownerId || !t.alive || t.invincibleTimer > 0) return;
        if (this.state.gameMode === "team" && player.teamId && player.teamId === t.teamId) return;
        const d = Math.sqrt((player.x - t.x)**2 + (player.y - t.y)**2);
        if (d < 400) {
          const savedSpd = t.speed;
          t.speed = Math.floor(t.speed * 0.4); 
          this.clock.setTimeout(() => { if(t.alive) t.speed = savedSpd; }, 2000);
        }
      });
    } else {
      // Viên Đạn III: Nghịch chuyển, hồi (209% x Tấn Công) HP
      const healAmount = Math.floor(player.damage * 2.09);
      player.hp = Math.min(player.maxHp, player.hp + healAmount);
    }

    (player as any)._quangAmStage++;
  }

  /** Tạo viên đạn mới — damage/speed phụ thuộc loại tank */
  spawnBullet(ownerId: string, player: Player, damageMult: number = 1.0, customAngle?: number, piercing: boolean = false, isLaser: boolean = false) {
    const tankDef = TANK_DEFINITIONS[player.tankType] || TANK_DEFINITIONS.warrior;
    const bullet = new Bullet();
    const nozzleDistance = 30;
    const angle = customAngle !== undefined ? customAngle : player.turretAngle;

    bullet.x = player.x + Math.cos(angle) * nozzleDistance;
    bullet.y = player.y + Math.sin(angle) * nozzleDistance;
    bullet.angle = angle;
    bullet.ownerId = ownerId;
    bullet.isLaser = isLaser;
    bullet.speed = isLaser ? 3500 : tankDef.bulletSpeed;
    bullet.teamId = player.teamId;
    bullet.tankType = player.tankType || "warrior";
    
    // Nếu là đạn cường hóa của Naruto (Đạn Tứ Phân Thân) thì đạn này là xuyên thấu!
    let finalDamageMult = damageMult;
    let finalPiercing = piercing;
    if ((player as any)._narutoPhanThanAmmo > 0) {
      finalPiercing = true;
      finalDamageMult = 0.75; // Đạn Phân thân = 75% Công gốc (Chưa tính ST cộng dồn cự ly)
      (bullet as any)._isNarutoPhanThan = true;
      (player as any)._narutoPhanThanAmmo--;
    }
    if ((player as any)._bankaiActive) {
      finalPiercing = true;
      bullet.isLaser = true;
      bullet.speed = 1000;
      (bullet as any)._issBankaiGetsuga = true;
    }

    bullet.damage = Math.round(tankDef.damage * finalDamageMult);
    (bullet as any)._piercing = finalPiercing; // Đạn xuyên thấu
    if (isLaser) bullet.lifetime = 150; // Tồn tại 0.15s rồi biến mất (tạo cảm giác chớp laze ngắn hạn)

    const bulletId = `b_${bulletIdCounter++}`;
    this.state.bullets.set(bulletId, bullet);

    player.rage = Math.min(100, player.rage + 2);
  }

  /** Thêm kill event vào feed */
  addKillEvent(killerId: string, killerName: string, victimId: string, victimName: string) {
    const event = new KillEvent();
    event.killerId = killerId;
    event.killerName = killerName;
    event.victimId = victimId;
    event.victimName = victimName;
    event.timestamp = Date.now();
    this.state.killFeed.push(event);

    // Giữ tối đa 5 event gần nhất
    while (this.state.killFeed.length > 5) {
      this.state.killFeed.shift();
    }
  }

  /** Game loop — 60 tick/s */
  update(deltaTime: number) {
    if (this.state.matchEnded) return; // Dừng logic trận đấu nếu đã kết thúc

    // === QUẢN LÝ THỜI GIAN TRẬN ĐẤU (15 PHÚT) ===
    if (this.state.gameMode === "team" && this.state.matchTimeLeft > 0) {
      this.state.matchTimeLeft -= deltaTime;
      if (this.state.matchTimeLeft <= 0) {
        if (this.state.redScore === this.state.blueScore) {
          // Bằng điểm -> Mở chế độ BÙ GIỜ (luật Sudden Death: lấy điểm quyết định)
          this.state.isOvertime = true;
          this.state.matchTimeLeft += 60000; // Cho thêm tối đa 60 giây
          console.log("⏰ Hết giờ! Hai đội bằng điểm -> BÙ GIỜ TỬ THẦN (SUDDEN DEATH)");
        } else {
          // Phân định thắng thua theo điểm sau Timer
          this.state.matchEnded = true;
          this.state.winnerName = this.state.redScore > this.state.blueScore ? "Đội Đỏ" : "Đội Xanh";
          this.handleMatchEnd();
          return; // Hàng rào early-return
        }
      }
    }

    const dt = deltaTime / 1000;

    // AI Logic
    this.updateBots(deltaTime);

    // === DOMINATION CAPTURE LOGIC ===
    if (this.state.gameMode === "capture") {
      let redCount = 0;
      let blueCount = 0;

      // Count players inside the capture zone
      this.state.players.forEach((player) => {
        if (!player.alive) return;
        const dist = Math.sqrt(Math.pow(player.x - this.state.captureZoneX, 2) + Math.pow(player.y - this.state.captureZoneY, 2));
        if (dist <= this.state.captureZoneRadius) {
          if (player.teamId === "red") redCount++;
          if (player.teamId === "blue") blueCount++;
        }
      });

      if (redCount > 0 && blueCount === 0) {
        // Only Red inside
        if (this.state.captureZoneTeam !== "red") {
          this.state.captureProgress += deltaTime / 50; // Takes 5 secs to turn
          if (this.state.captureProgress >= 100) {
            this.state.captureZoneTeam = "red";
            this.state.captureProgress = 100;
          }
        }
      } else if (blueCount > 0 && redCount === 0) {
        // Only Blue inside
        if (this.state.captureZoneTeam !== "blue") {
          this.state.captureProgress -= deltaTime / 50; // Takes 5 secs to turn
          if (this.state.captureProgress <= 0) {
            this.state.captureZoneTeam = "blue";
            this.state.captureProgress = 0;
          }
        }
      } else if (redCount === 0 && blueCount === 0) {
        // Neutral decay? Let's just leave it as is or slowly decay. Let's not decay for now.
      }

      // Add score if fully captured
      if (this.state.captureZoneTeam === "red" && this.state.captureProgress >= 100) {
        this.state.redScore += (deltaTime / 1000) * 2; // +2 points per second
      } else if (this.state.captureZoneTeam === "blue" && this.state.captureProgress <= 0) {
        this.state.blueScore += (deltaTime / 1000) * 2; // +2 points per second
      }

      // Check win condition
      if (this.state.redScore >= this.state.scoreLimit || this.state.blueScore >= this.state.scoreLimit) {
         this.state.matchEnded = true;
         this.state.winnerName = this.state.redScore >= this.state.scoreLimit ? "Đội Đỏ" : "Đội Xanh";
         this.handleMatchEnd();
         return;
      }
    }

    // Cập nhật skill cooldown & respawn timer cho tất cả player
    this.state.players.forEach((player) => {
      // Xoay mượt thân dưới (Tăng tốc độ xoay từ 100 -> 30 để xe xoay cực gắt, hết lag)
      if (player.alive) {
        let diff = player.targetBodyAngle - player.bodyAngle;
        while (diff < -Math.PI) diff += Math.PI * 2;
        while (diff > Math.PI) diff -= Math.PI * 2;
        player.bodyAngle += diff * Math.min(1, deltaTime / 30);
      }

      // Cooldown tất cả 4 skill
      if (player.skillQCooldown > 0) player.skillQCooldown = Math.max(0, player.skillQCooldown - deltaTime);
      if (player.skillSpaceCooldown > 0) player.skillSpaceCooldown = Math.max(0, player.skillSpaceCooldown - deltaTime);
      if (player.skillECooldown > 0) player.skillECooldown = Math.max(0, player.skillECooldown - deltaTime);
      if (player.skillRCooldown > 0) player.skillRCooldown = Math.max(0, player.skillRCooldown - deltaTime);
      if (player.invincibleTimer > 0) {
        player.invincibleTimer = Math.max(0, player.invincibleTimer - deltaTime);
      }
      if (!player.alive && player.respawnTimer > 0) {
        player.respawnTimer = Math.max(0, player.respawnTimer - deltaTime);
      }

      // Power-up pickup
      if (player.alive) {
        this.state.powerUps.forEach((pu, puId) => {
          if (!pu.active) return;
          const dx = player.x - pu.x;
          const dy = player.y - pu.y;
          if (Math.sqrt(dx*dx + dy*dy) < 30) {
            pu.active = false;
            switch (pu.powerType) {
              case "hp":
                player.hp = Math.min(player.maxHp, player.hp + 40);
                break;
              case "speed":
                player.speed += 40;
                this.clock.setTimeout(() => { player.speed -= 40; }, 5000);
                break;
              case "damage":
                player.rage = Math.min(100, player.rage + 25);
                break;
              case "shield":
                player.invincibleTimer = 3000;
                break;
            }
          }
        });
      }
    });

    // Cập nhật từng viên đạn
    this.state.bullets.forEach((bullet, bulletId) => {
      let currentBulletSpeed = bullet.speed;

      // KIỂM TRA ĐẠN CÓ BAY VÀO KẾT GIỚI THỜI GIAN KHÔNG (Giảm 70% tốc độ bay)
      this.state.obstacles.forEach((obs) => {
        if (obs.obstacleType === "barrier_zone") {
          // Bán kính kết giới lúc nãy tạo là 250px (w/h = 500)
          const radius = obs.width / 2;
          const d = Math.sqrt((bullet.x - obs.x)**2 + (bullet.y - obs.y)**2);
          if (d < radius) {
            // Chỉ còn 30% tốc độ bay khi nằm trong vòng
            currentBulletSpeed = bullet.speed * 0.3;
          }
        }
      });

      // HOMING LOGIC (Tên Lửa bám đuôi)
      if ((bullet as any)._isHoming) {
        let nearestDist = Infinity;
        let pTarget: any = null;
        this.state.players.forEach((p) => {
          if (p.alive && p.teamId !== bullet.teamId) {
            const dist = Math.sqrt((p.x - bullet.x)**2 + (p.y - bullet.y)**2);
            if (dist < nearestDist && dist < 1200) { // Range bám đuôi 1200
              nearestDist = dist;
              pTarget = p;
            }
          }
        });
        if (pTarget) {
          const targetAngle = Math.atan2(pTarget.y - bullet.y, pTarget.x - bullet.x);
          // Lerp angle (quay mượt)
          const MAX_TURN_RAD = Math.PI * 1.5 * dt; // Quay tối đa 1.5 Pi/s
          let angleDiff = targetAngle - bullet.angle;
          while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
          while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
          
          if (Math.abs(angleDiff) <= MAX_TURN_RAD) {
            bullet.angle = targetAngle;
          } else {
            bullet.angle += Math.sign(angleDiff) * MAX_TURN_RAD;
          }
          currentBulletSpeed = bullet.speed + bullet.age * 0.2; // Bay càng lâu càng nhanh
        }
      }

      bullet.x += Math.cos(bullet.angle) * currentBulletSpeed * dt;
      bullet.y += Math.sin(bullet.angle) * currentBulletSpeed * dt;
      bullet.age += deltaTime;

      let shouldDetonate = false;

      // Xóa đạn ra ngoài map hoặc hết lifetime
      if (bullet.x < -10 || bullet.x > this.state.mapWidth + 10 ||
          bullet.y < -10 || bullet.y > this.state.mapHeight + 10 ||
          bullet.age >= bullet.lifetime) {
        if ((bullet as any)._isRasenshurikenProjectile) shouldDetonate = true;
        else {
          this.state.bullets.delete(bulletId);
          return;
        }
      }

      // Xác định mục tiêu của Phi Tiêu Ném
      if ((bullet as any)._isRasenshurikenProjectile && !shouldDetonate) {
         const dx = bullet.x - (bullet as any)._targetX;
         const dy = bullet.y - (bullet as any)._targetY;
         if (Math.sqrt(dx*dx + dy*dy) < 30) { // Khi bay đến gần mục tiêu 30px thì kích nổ
           shouldDetonate = true;
         }
      }

      // Va chạm đạn vs vật cản
      const hitObsId = this.bulletHitsObstacle(bullet.x, bullet.y);
      if (hitObsId && !shouldDetonate) {
        if ((bullet as any)._isRasenshurikenProjectile) {
           shouldDetonate = true;
        } else {
          const obs = this.state.obstacles.get(hitObsId);
          if (obs && obs.destructible) {
            let obsDmg = bullet.damage;
            if ((bullet as any)._isNarutoPhanThan) obsDmg = Math.floor(obsDmg * 0.5);
            obs.hp -= obsDmg;
            if (obs.hp <= 0) this.state.obstacles.delete(hitObsId);
          }
          if (!(bullet as any)._piercing) {
            this.state.bullets.delete(bulletId);
            return;
          }
        }
      }

      // Kiểm tra KÍCH NỔ PHI TIÊU nếu cần
      if (shouldDetonate) {
         this.detonateRasenshuriken(bullet.ownerId, bullet.x, bullet.y, bullet.damage);
         this.state.bullets.delete(bulletId);
         return;
      }

      // Va chạm đạn vs player
      this.state.players.forEach((player, playerId) => {
        if (playerId === bullet.ownerId || !player.alive) return;
        if (this.state.gameMode === "team" && bullet.teamId && bullet.teamId === player.teamId) return;
        if (player.invincibleTimer > 0) return;

        const distX = bullet.x - player.x;
        const distY = bullet.y - player.y;
        const distance = Math.sqrt(distX * distX + distY * distY);

        if (distance < 20) {
          // Phi Tiêu trúng người -> Kích nổ sớm ngay tại chỗ
          if ((bullet as any)._isRasenshurikenProjectile) {
            this.detonateRasenshuriken(bullet.ownerId, bullet.x, bullet.y, bullet.damage);
            this.state.bullets.delete(bulletId);
            return;
          }
          // Đạn piercing: không trúng cùng 1 mục tiêu 2 lần
          if ((bullet as any)._piercing) {
            if (!(bullet as any)._hitTargets) (bullet as any)._hitTargets = new Set();
            if ((bullet as any)._hitTargets.has(playerId)) return;
            (bullet as any)._hitTargets.add(playerId);
          }
          
          const shooter = this.state.players.get(bullet.ownerId);
          let finalDmg = bullet.damage;

          // Hiệu ứng đặc biệt: Phân Thân Liên Đạn (Naruto)
          if ((bullet as any)._isNarutoPhanThan && shooter) {
             // 1. Kèm thêm ST tùy theo cự ly
             const distToShooter = Math.sqrt((shooter.x - player.x)**2 + (shooter.y - player.y)**2);
             const bonusDmg = Math.floor(shooter.damage * (distToShooter / 1000)); // Khoảng cách 500 = +50% Tấn Công
             finalDmg += bonusDmg;
             
             // 2. Giảm tốc 25% (cộng dồn) trong 1.5s
             if (!(player as any)._phanThanHits) (player as any)._phanThanHits = 0;
             (player as any)._phanThanHits++;
             
             const slowAmount = Math.floor(player.speed * 0.25);
             player.speed -= slowAmount;
             this.clock.setTimeout(() => { if (player.alive) player.speed += slowAmount; }, 1500);
             
             // 3. Trúng 4 lần -> Hất bay (Định thân 1s) + 10% Max HP True Damage
             if ((player as any)._phanThanHits >= 4) {
               (player as any)._phanThanHits = 0; // Reset tụ lực
               player.hp -= Math.floor(player.maxHp * 0.1); 
               
               const savedSpd = player.speed;
               player.speed = 0; 
               this.clock.setTimeout(() => { if (player.alive) player.speed = savedSpd; }, 1000);
             }
          }

          // Tương tác của Rasenshuriken: Công Thường của Naruto tấn công mục tiêu BỊ ĐÁNH DẤU sẽ tăng 50% Sát thương
          if (shooter && shooter.tankType === "naruto" && (player as any)._rasenganMarkExpiry && Date.now() < (player as any)._rasenganMarkExpiry) {
            finalDmg += Math.floor(finalDmg * 0.5); // Thêm 50% sát thương gốc
          }

          // Clone nhận 200% sát thương
          if ((player as any)._damageTakenMultiplier) {
            finalDmg = Math.round(finalDmg * (player as any)._damageTakenMultiplier);
          }
          player.hp -= finalDmg;

          // Bị Động Kurumi R: Mỗi hit trúng đích giảm 0.5s CD skill E
          if (shooter && shooter.tankType === "kurumi") {
            shooter.skillECooldown = Math.max(0, shooter.skillECooldown - 500);
          }
          if (shooter) {
            shooter.rage = Math.min(100, shooter.rage + 5);
          }

          if (player.hp <= 0) {
            player.hp = 0;
            player.alive = false;
            player.deaths++;
            player.respawnTimer = 3000;

            if (shooter) {
              shooter.kills++;
              
              // === PROGRESSION REWARDS ===
              const expReward = 30 + shooter.level * 5; // EXP tăng theo level
              const goldReward = 10 + Math.floor(shooter.kills / 3) * 5; // Gold bonus mỗi 3 kills
              shooter.exp += expReward;
              shooter.gold += goldReward;
              
              // Level up check
              while (shooter.exp >= shooter.expToNext) {
                shooter.exp -= shooter.expToNext;
                shooter.level++;
                shooter.expToNext = 100 + (shooter.level - 1) * 40; // Tăng 40 EXP/level
                // Bonus stats khi lên level (hệ số lớn)
                shooter.maxHp += 80;
                shooter.hp = Math.min(shooter.hp + 80, shooter.maxHp);
                shooter.damage += 15;
                console.log(`⬆️ ${shooter.name} Level UP! Lv.${shooter.level}`);
              }

              this.addKillEvent(
                bullet.ownerId, shooter.name,
                playerId, player.name
              );

              // Team scoring
              // End Game check
              if (this.state.gameMode === "boss" && player.isBoss) {
                this.state.matchEnded = true;
                this.state.winnerName = shooter.name + " (Diệt Boss)";
                this.handleMatchEnd();
              } else if (this.state.gameMode === "ffa" && shooter.kills >= this.state.scoreLimit) {
                this.state.matchEnded = true;
                this.state.winnerName = shooter.name;
                this.handleMatchEnd();
              } else if (this.state.gameMode === "team") {
                if (shooter.teamId === "red") this.state.redScore++;
                else if (shooter.teamId === "blue") this.state.blueScore++;

                // Chạm mốc điểm trước
                if (this.state.redScore >= this.state.scoreLimit) {
                  this.state.matchEnded = true;
                  this.state.winnerName = "Đội Đỏ";
                  this.handleMatchEnd();
                } else if (this.state.blueScore >= this.state.scoreLimit) {
                  this.state.matchEnded = true;
                  this.state.winnerName = "Đội Xanh";
                  this.handleMatchEnd();
                } else if (this.state.isOvertime) {
                  // Đang Bù giờ mà có Đội xơi mạng -> SUDDEN DEATH WIN CHỚP NHOÁNG
                  this.state.matchEnded = true;
                  this.state.winnerName = shooter.teamId === "red" ? "Đội Đỏ" : "Đội Xanh";
                  this.handleMatchEnd();
                }
              }
            }

            if ((player as any)._isClone) {
              // Clone bay màu luôn không respawn
              this.killAndRemoveClone(playerId);
            } else if (this.state.gameMode === "pve" && playerId.startsWith("bot_")) {
              // Quái PVE chết thì nằm im, không respawn
              // Kiểm tra xem tất cả quái đã bị dọn sạch (clear wave) chưa?
              let botsAlive = false;
              this.state.players.forEach((p, id) => {
                if (id.startsWith("bot_") && p.alive) {
                  botsAlive = true;
                }
              });

              if (!botsAlive) {
                this.clock.setTimeout(() => {
                  this.startWave(); // Chuyển sang ải tiếp theo!
                }, 3000); // Đợi 3 giây trước khi sang ải mới cho ngầu
              }

            } else {
              this.clock.setTimeout(() => {
                this.respawnPlayer(player);
              }, 3000);
            }
          }

          // Đạn xuyên thấu (piercing) không bị xóa khi trúng — xuyên qua nhiều mục tiêu
          if (!(bullet as any)._piercing) {
            this.state.bullets.delete(bulletId);
          }
        }
      });
    });
  }

  /** Tìm vị trí spawn an toàn (không nằm trong tường) */
  findSafeSpawn(): { x: number; y: number } {
    for (let attempt = 0; attempt < 50; attempt++) {
      const x = 80 + Math.random() * (this.state.mapWidth - 160);
      const y = 80 + Math.random() * (this.state.mapHeight - 160);
      if (!this.collidesWithObstacle(x, y, 25)) {
        return { x, y };
      }
    }
    return { x: this.state.mapWidth / 2, y: this.state.mapHeight / 2 };
  }

  /** Xử lý kết thúc trận đấu, reset sau 10s */
  handleMatchEnd() {
    console.log(`🏆 Match Ended! Winner: ${this.state.winnerName}`);

    // Gửi event Match End cho tất cả client để hiển thị Kết Quả & Gọi API nhận phần thưởng.
    this.clients.forEach(c => {
      const p = this.state.players.get(c.sessionId);
      if (p && !p.isBoss && !p.name.startsWith("Bot")) {
        let isWin = false;
        if (this.state.gameMode === "pve") isWin = (this.state.winnerName === "Đội Người Chơi");
        else if (this.state.gameMode === "team") isWin = (this.state.winnerName === "Đội Đỏ" && p.teamId === "red" || this.state.winnerName === "Đội Xanh" && p.teamId === "blue");
        else isWin = (this.state.winnerName === p.name || this.state.winnerName.includes(p.name));

        c.send("match_end", {
          isVictory: isWin,
          kills: p.kills,
          deaths: p.deaths,
          gameMode: this.state.gameMode,
          wavesCompleted: this.state.currentWave
        });
      }
    });
    this.clock.setTimeout(() => {
      // Đơn giản là reset lại trận đấu
      this.state.matchEnded = false;
      this.state.winnerName = "";
      this.state.redScore = 0;
      this.state.blueScore = 0;
      this.state.players.forEach(p => {
        p.kills = 0; p.deaths = 0;
        p.hp = p.maxHp; p.alive = true;
        const pos = this.findSafeSpawn();
        p.x = pos.x; p.y = pos.y;
      });
      console.log(`🔄 Match Restarted!`);
    }, 10000);
  }

  /** Hàm tiện ích xử lý xóa bay Clone */
  killAndRemoveClone(cloneId: string) {
    const c = this.state.players.get(cloneId);
    if (!c) return;
    c.hp = 0;
    c.alive = false;
    // Giữ xác trong state 100ms để client kịp nhận diện cái chết và trigger cháy nổ!
    this.clock.setTimeout(() => {
      this.state.players.delete(cloneId);
    }, 100);
  }

  /** Respawn player */
  respawnPlayer(player: Player) {
    const spawnPos = this.findSafeSpawn();
    player.x = spawnPos.x;
    player.y = spawnPos.y;
    player.hp = player.maxHp;
    player.alive = true;
    player.rage = 0;
    player.respawnTimer = 0;
    player.invincibleTimer = 2000;  // 2s bất tử sau respawn
  }

  onJoin(client: Client, options: any) {
    const tankType = options?.tankType || "warrior";
    const tankDef = TANK_DEFINITIONS[tankType] || TANK_DEFINITIONS.warrior;

    console.log(`✅ Player joined: ${client.sessionId} | Tank: ${tankType}`);

    const player = new Player();
    const spawnPos = this.findSafeSpawn();
    player.x = spawnPos.x;
    player.y = spawnPos.y;
    player.name = options?.name || `Tank_${client.sessionId.substring(0, 4)}`;
    player.tankType = tankType;

    // Áp dụng stats theo loại tank
    player.hp = tankDef.hp;
    player.maxHp = tankDef.hp;
    player.speed = tankDef.speed;
    player.shootCooldown = tankDef.shootCooldown;
    // 4 Skills max cooldown
    player.skillQMaxCooldown = tankDef.skillQ?.cd || 6000;
    player.skillSpaceMaxCooldown = tankDef.skillSpace?.cd || 8000;
    player.skillEMaxCooldown = tankDef.skillE?.cd || tankDef.skillECooldown || 5000;
    player.skillRMaxCooldown = tankDef.skillR?.cd || 25000;

    // Team assignment (auto-balance)
    if (this.state.gameMode === "team") {
      const teams = this.countTeams();
      player.teamId = teams.red <= teams.blue ? "red" : "blue";
      console.log(`  → Team: ${player.teamId}`);
    }

    this.state.players.set(client.sessionId, player);
  }

  onLeave(client: Client, consented: boolean) {
    console.log(`❌ Player left: ${client.sessionId}`);
    this.state.players.delete(client.sessionId);
  }

  onDispose() {
    console.log("🗑️ BattleRoom disposed.");
  }
}
