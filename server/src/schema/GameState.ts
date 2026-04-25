import { Schema, type, MapSchema, ArraySchema } from "@colyseus/schema";

/**
 * Vật cản trên bản đồ
 */
export class Obstacle extends Schema {
  @type("number") x: number = 0;
  @type("number") y: number = 0;
  @type("number") width: number = 60;
  @type("number") height: number = 60;
  @type("string") obstacleType: string = "wall";
  @type("boolean") destructible: boolean = false;
  @type("number") hp: number = 100;
}

/**
 * Power-up trên map
 */
export class PowerUp extends Schema {
  @type("number") x: number = 0;
  @type("number") y: number = 0;
  @type("string") powerType: string = "hp"; // "hp" | "speed" | "damage" | "shield"
  @type("boolean") active: boolean = true;
}

/**
 * Viên đạn
 */
export class Bullet extends Schema {
  @type("number") x: number = 0;
  @type("number") y: number = 0;
  @type("number") angle: number = 0;
  @type("number") speed: number = 600;
  @type("string") ownerId: string = "";
  @type("number") damage: number = 10;
  @type("string") teamId: string = "";  // Không damage đồng đội
  @type("string") tankType: string = ""; // Loại đạn theo tank
  @type("boolean") isLaser: boolean = false; // Add laser flag for visual rendering
  @type("boolean") isRasenProjectile: boolean = false; // Add ninja shuriken projectile flag

  lifetime: number = 2000;
  age: number = 0;
}

/**
 * Kill Feed event
 */
export class KillEvent extends Schema {
  @type("string") killerId: string = "";
  @type("string") killerName: string = "";
  @type("string") victimId: string = "";
  @type("string") victimName: string = "";
  @type("number") timestamp: number = 0;
}

/**
 * Chat message
 */
export class ChatMessage extends Schema {
  @type("string") senderId: string = "";
  @type("string") senderName: string = "";
  @type("string") message: string = "";
  @type("number") timestamp: number = 0;
  @type("string") teamId: string = "";  // "" = all chat
}

/**
 * Trạng thái mỗi người chơi
 */
export class Player extends Schema {
  @type("number") x: number = 0;
  @type("number") y: number = 0;
  @type("number") turretAngle: number = 0;
  @type("number") bodyAngle: number = 0;
  @type("number") hp: number = 100;
  @type("number") maxHp: number = 100;
  @type("number") speed: number = 200;
  @type("string") name: string = "";
  @type("string") tankType: string = "basic";
  @type("number") kills: number = 0;
  @type("number") deaths: number = 0;
  @type("boolean") alive: boolean = true;
  @type("number") rage: number = 0;
  @type("number") respawnTimer: number = 0;

  // Skills — Q, W, E, R
  @type("number") skillQCooldown: number = 0;
  @type("number") skillQMaxCooldown: number = 5000;
  @type("number") skillSpaceCooldown: number = 0;
  @type("number") skillSpaceMaxCooldown: number = 8000;
  @type("number") skillECooldown: number = 0;
  @type("number") skillEMaxCooldown: number = 5000;
  @type("number") skillRCooldown: number = 0;
  @type("number") skillRMaxCooldown: number = 25000;

  // Team
  @type("string") teamId: string = "";  // "red" | "blue" | "" (FFA)

  // Bất tử sau respawn
  @type("number") invincibleTimer: number = 0;

  // Progression
  @type("number") exp: number = 0;
  @type("number") level: number = 1;
  @type("number") gold: number = 0;
  @type("number") expToNext: number = 100;  // EXP cần để lên level tiếp

  // Velocity (for client trail VFX)
  @type("number") vx: number = 0;
  @type("number") vy: number = 0;

  @type("boolean") isBoss: boolean = false; // Phân biệt Boss
  @type("number") altitude: number = 0; // Trục Z giả lập để nhảy

  // Server-only
  targetBodyAngle: number = 0;
  damage: number = 10;
  lastShootTime: number = 0;
  shootCooldown: number = 300;
}

/**
 * State phòng chơi
 */
export class GameState extends Schema {
  @type({ map: Player }) players = new MapSchema<Player>();
  @type({ map: Bullet }) bullets = new MapSchema<Bullet>();
  @type({ map: Obstacle }) obstacles = new MapSchema<Obstacle>();
  @type({ map: PowerUp }) powerUps = new MapSchema<PowerUp>();
  @type([KillEvent]) killFeed = new ArraySchema<KillEvent>();
  @type([ChatMessage]) chatMessages = new ArraySchema<ChatMessage>();
  @type("number") mapWidth: number = 3200;
  @type("number") mapHeight: number = 1800;
  @type("string") gameMode: string = "ffa";
  @type("number") redScore: number = 0;
  @type("number") blueScore: number = 0;
  @type("number") scoreLimit: number = 100; // 100 điểm để win Domination

  // Domination Point Mechanics
  @type("number") captureZoneX: number = 1600; // Tâm map
  @type("number") captureZoneY: number = 900;
  @type("number") captureZoneRadius: number = 250;
  @type("string") captureZoneTeam: string = "neutral"; // "neutral" | "red" | "blue" - Đội đang chiếm
  @type("number") captureProgress: number = 0; // 0 -> 100, thanh trễ khi chiếm cờ

  // Trạng thái chung
  @type("string") status: string = "waiting"; // "waiting" | "playing" | "ended"

  // Trạng thái End Game
  @type("boolean") matchEnded: boolean = false;
  @type("string") winnerName: string = "";
  
  // Thời gian thi đấu
  @type("number") matchTimeLeft: number = 900000; // 15 phút đếm ngược (ms)
  @type("boolean") isOvertime: boolean = false; // Phút bù giờ khi bằng điểm

  // PVE State
  @type("number") currentWave: number = 0;
  @type("number") totalWaves: number = 0;
}
