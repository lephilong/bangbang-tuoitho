import * as Colyseus from "colyseus.js";

const SERVER_URL = "ws://localhost:2567";

/**
 * NetworkManager — kết nối tới Colyseus server
 */
export class NetworkManager {
  client: Colyseus.Client;
  room: Colyseus.Room | null = null;
  sessionId: string = "";
  onStateChange: ((state: any) => void) | null = null;

  constructor() {
    this.client = new Colyseus.Client(SERVER_URL);
  }

  /** Kết nối vào phòng battle */
  async joinBattle(playerName: string, tankType: string = "warrior", gameMode: string = "ffa"): Promise<Colyseus.Room> {
    try {
      this.room = await this.client.joinOrCreate("battle", {
        name: playerName,
        tankType: tankType,
        gameMode: gameMode
      });

      return this._setupRoom();
    } catch (err) {
      console.error("❌ Không thể kết nối server:", err);
      throw err;
    }
  }

  sendInput(input: {
    up: boolean; down: boolean; left: boolean; right: boolean;
    turretAngle: number; shoot: boolean; skillE: boolean;
  }) {
    if (this.room) {
      this.room.send("input", input);
    }
  }

  /** Lấy danh sách phòng đang mở */
  async getAvailableRooms(): Promise<Colyseus.RoomAvailable[]> {
    try {
      return await this.client.getAvailableRooms("battle");
    } catch(err) {
      console.error("❌ Không thể lấy danh sách phòng:", err);
      return [];
    }
  }

  /** Tạo phòng mới */
  async createBattleRoom(playerName: string, gameMode: string, tankType: string): Promise<Colyseus.Room> {
    try {
      this.room = await this.client.create("battle", {
        name: playerName,
        gameMode: gameMode,
        tankType: tankType,
        isHost: true // Đánh dấu là chủ phòng
      });
      return this._setupRoom();
    } catch(err) {
      console.error("❌ Không thể tạo phòng:", err);
      throw err;
    }
  }

  /** Vào phòng bằng ID */
  async joinBattleById(roomId: string, playerName: string, tankType: string): Promise<Colyseus.Room> {
    try {
      this.room = await this.client.joinById(roomId, {
        name: playerName,
        tankType: tankType
      });
      return this._setupRoom();
    } catch(err) {
      console.error("❌ Không thể vào phòng:", err);
      throw err;
    }
  }

  private _setupRoom(): Colyseus.Room {
    if (!this.room) throw new Error("Room not joined");
    this.sessionId = this.room.sessionId;
    console.log(`✅ Đã kết nối! Session: ${this.sessionId}`);

    this.room.onStateChange((state) => {
      if (this.onStateChange) this.onStateChange(state);
    });

    this.room.onError((code, message) => {
      console.error(`❌ Room error [${code}]: ${message}`);
    });

    this.room.onLeave((code) => {
      console.log(`👋 Rời phòng (code: ${code})`);
    });

    return this.room;
  }

  async joinGlobalLobby(playerName: string): Promise<Colyseus.Room> {
    try {
      const lobbyRoom = await this.client.joinOrCreate("global_lobby", {
        name: playerName
      });
      console.log(`✅ Đã vào Global Lobby!`);
      return lobbyRoom;
    } catch (err) {
      console.error("❌ Không thể kết nối Global Lobby:", err);
      throw err;
    }
  }

  disconnect() {
    if (this.room) {
      this.room.leave();
      this.room = null;
    }
  }
}
