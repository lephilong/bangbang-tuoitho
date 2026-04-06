import { Room, Client } from "colyseus";

export class LobbyRoom extends Room {
  maxClients = 1000; // Có thể chứa rất nhiều người trong sảnh

  onCreate(options: any) {
    console.log("Global Lobby phòng chat đã tạo!");

    this.onMessage("chat", (client, message) => {
      // Nhận tin nhắn từ 1 client, Broadcast cho tất cả mọi người
      const msgData = {
        sender: message.sender || "Unknown",
        text: message.text,
        timestamp: Date.now()
      };
      this.broadcast("chat", msgData);
    });
  }

  onJoin(client: Client, options: any) {
    console.log(`[LOBBY] Player ${options.name || client.sessionId} joined lobby.`);
    // Gửi thông báo người mới join (tuỳ chọn)
    // this.broadcast("system", `${options.name || 'Một người chơi'} vừa bước vào sảnh.`);
  }

  onLeave(client: Client, consented: boolean) {
    console.log(`[LOBBY] Player ${client.sessionId} left lobby.`);
  }

  onDispose() {
    console.log("Global Lobby bị dọn dẹp!");
  }
}
