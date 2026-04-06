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

      this.sessionId = this.room.sessionId;
      console.log(`✅ Đã kết nối! Session: ${this.sessionId}, Tank: ${tankType}`);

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
