/**
 * ChatBox — Hộp chat trong game
 * Enter mở chat, gõ tin nhắn, Enter gửi, Escape đóng
 */
export class ChatBox {
  private container: HTMLDivElement;
  private messagesDiv: HTMLDivElement;
  private inputEl: HTMLInputElement;
  private isOpen: boolean = false;
  private onSend: ((message: string) => void) | null = null;

  constructor() {
    this.container = document.createElement("div");
    this.container.id = "chat-box";
    this.container.innerHTML = `
      <div id="chat-messages"></div>
      <div id="chat-input-row" style="display:none">
        <input type="text" id="chat-input" placeholder="Nhập tin nhắn..." maxlength="100" autocomplete="off" />
      </div>
      <div id="chat-hint">Enter để chat</div>
    `;
    document.body.appendChild(this.container);
    this.applyStyles();

    this.messagesDiv = document.getElementById("chat-messages") as HTMLDivElement;
    this.inputEl = document.getElementById("chat-input") as HTMLInputElement;

    this.bindEvents();
  }

  private applyStyles() {
    const style = document.createElement("style");
    style.textContent = `
      #chat-box {
        position: fixed;
        left: 15px;
        bottom: 70px;
        width: 320px;
        z-index: 100;
        pointer-events: none;
      }
      #chat-messages {
        max-height: 160px;
        overflow: hidden;
        padding: 4px 0;
      }
      .chat-msg {
        font-size: 12px;
        padding: 2px 8px;
        margin: 1px 0;
        background: rgba(0,0,0,0.5);
        border-radius: 4px;
        color: #c9d1d9;
        font-family: 'Segoe UI', sans-serif;
        word-wrap: break-word;
        animation: chatFadeIn 0.2s ease;
      }
      .chat-msg .sender { font-weight: bold; }
      .chat-msg .sender.local { color: #64b5f6; }
      .chat-msg .sender.red { color: #ef5350; }
      .chat-msg .sender.blue { color: #64b5f6; }
      .chat-msg .sender.other { color: #66bb6a; }
      .chat-msg.system { color: #ffd700; font-style: italic; }

      #chat-input-row {
        margin-top: 4px;
        pointer-events: auto;
      }
      #chat-input {
        width: 100%;
        background: rgba(13,17,23,0.9);
        border: 1px solid #30363d;
        color: #e6edf3;
        padding: 6px 10px;
        border-radius: 6px;
        font-size: 13px;
        outline: none;
        font-family: 'Segoe UI', sans-serif;
      }
      #chat-input:focus {
        border-color: #58a6ff;
        box-shadow: 0 0 8px rgba(88,166,255,0.2);
      }
      #chat-hint {
        color: rgba(139,148,158,0.5);
        font-size: 10px;
        text-align: center;
        margin-top: 2px;
        font-family: 'Segoe UI', sans-serif;
      }
      @keyframes chatFadeIn {
        from { opacity: 0; transform: translateY(5px); }
        to { opacity: 1; transform: translateY(0); }
      }
    `;
    document.head.appendChild(style);
  }

  private bindEvents() {
    const inputRow = document.getElementById("chat-input-row")!;
    const hint = document.getElementById("chat-hint")!;

    window.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !this.isOpen) {
        e.preventDefault();
        this.isOpen = true;
        inputRow.style.display = "block";
        hint.style.display = "none";
        this.inputEl.focus();
      } else if (e.key === "Enter" && this.isOpen) {
        e.preventDefault();
        const msg = this.inputEl.value.trim();
        if (msg && this.onSend) {
          this.onSend(msg);
        }
        this.inputEl.value = "";
        this.isOpen = false;
        inputRow.style.display = "none";
        hint.style.display = "block";
        this.inputEl.blur();
      } else if (e.key === "Escape" && this.isOpen) {
        this.inputEl.value = "";
        this.isOpen = false;
        inputRow.style.display = "none";
        hint.style.display = "block";
        this.inputEl.blur();
      }
    });
  }

  /** Khi chat đang mở, chặn WASD bị gửi cho game */
  isChatOpen(): boolean {
    return this.isOpen;
  }

  /** Callback khi gửi tin nhắn */
  setOnSend(fn: (message: string) => void) {
    this.onSend = fn;
  }

  /** Thêm tin nhắn mới */
  addMessage(senderName: string, message: string, isLocal: boolean, teamId: string = "") {
    const div = document.createElement("div");
    div.className = "chat-msg";

    const colorClass = isLocal ? "local" : teamId === "red" ? "red" : teamId === "blue" ? "blue" : "other";
    div.innerHTML = `<span class="sender ${colorClass}">${senderName}:</span> ${this.escapeHtml(message)}`;

    this.messagesDiv.appendChild(div);

    // Scroll xuống
    this.messagesDiv.scrollTop = this.messagesDiv.scrollHeight;

    // Giữ tối đa 15 tin
    while (this.messagesDiv.children.length > 15) {
      this.messagesDiv.removeChild(this.messagesDiv.firstChild!);
    }

    // Auto-hide sau 10 giây
    setTimeout(() => {
      if (div.parentNode) {
        div.style.opacity = "0";
        div.style.transition = "opacity 1s";
        setTimeout(() => div.remove(), 1000);
      }
    }, 10000);
  }

  /** System message */
  addSystemMessage(text: string) {
    const div = document.createElement("div");
    div.className = "chat-msg system";
    div.textContent = `⚙️ ${text}`;
    this.messagesDiv.appendChild(div);
    this.messagesDiv.scrollTop = this.messagesDiv.scrollHeight;
  }

  private escapeHtml(text: string): string {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
}
