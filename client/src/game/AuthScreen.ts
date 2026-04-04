/**
 * AuthScreen — Màn hình đăng nhập / đăng ký
 */

const API_URL = "http://localhost:2567/api/auth";

export interface UserData {
  id: string;
  username: string;
  displayName: string;
  level: number;
  exp: number;
  rank: string;
  coins: number;      // Vàng (Cash/Gold)
  diamonds: number;   // Kim cương
  silver: number;     // Bạc (Dùng trong xưởng)
  energy: number;     // Thể lực
  inventory: Record<string, number>; // Kho đồ: map itemId -> số lượng
  ownedTanks: string[];
  selectedTank: string;
  totalKills: number;
  totalDeaths: number;
  totalGames: number;
  wins: number;
}

export class AuthScreen {
  private container: HTMLDivElement;
  private token: string = "";
  private userData: UserData | null = null;

  constructor() {
    this.container = document.createElement("div");
    this.container.id = "auth-screen";
    this.container.innerHTML = this.buildHTML();
    this.applyStyles();
    document.body.appendChild(this.container);

    // Check saved token
    const savedToken = localStorage.getItem("bbtt_token");
    if (savedToken) {
      this.token = savedToken;
    }
  }

  private buildHTML(): string {
    return `
      <div class="auth-content">
        <h1 class="auth-title">🎮 BANG BANG TUỔI THƠ</h1>
        <p class="auth-subtitle">Đăng nhập để lưu tiến trình & xếp hạng</p>

        <div class="auth-box" id="auth-box-login">
          <h2>Đăng Nhập</h2>
          <input type="text" id="login-username" placeholder="Tên đăng nhập" autocomplete="username" />
          <input type="password" id="login-password" placeholder="Mật khẩu" autocomplete="current-password" />
          <button id="btn-login" class="btn-primary">🔑 ĐĂNG NHẬP</button>
          <p class="auth-switch">Chưa có tài khoản? <a href="#" id="show-register">Đăng ký</a></p>
          <div class="auth-divider">hoặc</div>
          <button id="btn-guest" class="btn-guest">🎮 Chơi không cần đăng nhập</button>
        </div>

        <div class="auth-box" id="auth-box-register" style="display:none">
          <h2>Đăng Ký</h2>
          <input type="text" id="reg-username" placeholder="Tên đăng nhập (3-20 ký tự)" autocomplete="username" />
          <input type="text" id="reg-display" placeholder="Tên hiển thị" />
          <input type="password" id="reg-password" placeholder="Mật khẩu (ít nhất 4 ký tự)" autocomplete="new-password" />
          <button id="btn-register" class="btn-primary">📝 ĐĂNG KÝ</button>
          <p class="auth-switch">Đã có tài khoản? <a href="#" id="show-login">Đăng nhập</a></p>
        </div>

        <div id="auth-error" class="auth-error"></div>
      </div>
    `;
  }

  private applyStyles() {
    const style = document.createElement("style");
    style.textContent = `
      #auth-screen {
        position: fixed; inset: 0; z-index: 2000;
        background: linear-gradient(135deg, #0a0e1a 0%, #1a1a2e 50%, #0d1117 100%);
        display: flex; align-items: center; justify-content: center;
        font-family: 'Segoe UI', sans-serif;
      }
      .auth-content { text-align: center; width: 380px; }
      .auth-title {
        color: #ffd700; font-size: 36px; margin-bottom: 4px;
        text-shadow: 0 0 20px rgba(255,215,0,0.4); letter-spacing: 2px;
      }
      .auth-subtitle { color: #8899aa; font-size: 14px; margin-bottom: 24px; }
      .auth-box {
        background: #161b22; border: 1px solid #30363d;
        border-radius: 12px; padding: 24px; text-align: left;
      }
      .auth-box h2 { color: #e6edf3; margin: 0 0 16px; font-size: 18px; text-align: center; }
      .auth-box input {
        width: 100%; background: #0d1117; border: 1px solid #30363d;
        color: #e6edf3; padding: 10px 14px; border-radius: 8px;
        font-size: 14px; margin-bottom: 10px; outline: none;
        box-sizing: border-box;
      }
      .auth-box input:focus { border-color: #58a6ff; box-shadow: 0 0 8px rgba(88,166,255,0.2); }
      .btn-primary {
        width: 100%; background: linear-gradient(135deg, #ffd700, #ff8c00);
        color: #1a1a2e; border: none; padding: 12px; font-size: 16px;
        font-weight: bold; border-radius: 8px; cursor: pointer;
        margin-top: 4px; transition: all 0.3s;
      }
      .btn-primary:hover { transform: scale(1.02); box-shadow: 0 0 20px rgba(255,215,0,0.4); }
      .btn-guest {
        width: 100%; background: transparent; border: 1px solid #30363d;
        color: #8b949e; padding: 10px; font-size: 14px; border-radius: 8px;
        cursor: pointer; transition: all 0.3s;
      }
      .btn-guest:hover { border-color: #58a6ff; color: #58a6ff; }
      .auth-switch { color: #8b949e; font-size: 12px; text-align: center; margin: 12px 0 0; }
      .auth-switch a { color: #58a6ff; text-decoration: none; }
      .auth-switch a:hover { text-decoration: underline; }
      .auth-divider {
        color: #484f58; font-size: 12px; text-align: center; margin: 12px 0;
        display: flex; align-items: center; gap: 10px;
      }
      .auth-divider::before, .auth-divider::after {
        content: ""; flex: 1; height: 1px; background: #30363d;
      }
      .auth-error {
        color: #f85149; font-size: 13px; text-align: center;
        margin-top: 12px; min-height: 20px;
      }
    `;
    document.head.appendChild(style);
  }

  /** Hiển thị và chờ đăng nhập */
  waitForAuth(): Promise<{ token: string; userData: UserData | null; isGuest: boolean }> {
    return new Promise((resolve) => {
      const loginBox = document.getElementById("auth-box-login")!;
      const registerBox = document.getElementById("auth-box-register")!;
      const errorDiv = document.getElementById("auth-error")!;

      // Auto-login nếu có token
      if (this.token) {
        this.verifyToken(this.token).then((user) => {
          if (user) {
            this.close();
            resolve({ token: this.token, userData: user, isGuest: false });
            return;
          }
          localStorage.removeItem("bbtt_token");
          this.token = "";
        });
      }

      const showError = (msg: string) => {
        errorDiv.textContent = msg;
        setTimeout(() => errorDiv.textContent = "", 4000);
      };

      // Toggle login/register
      document.getElementById("show-register")!.addEventListener("click", (e) => {
        e.preventDefault();
        loginBox.style.display = "none";
        registerBox.style.display = "block";
      });
      document.getElementById("show-login")!.addEventListener("click", (e) => {
        e.preventDefault();
        registerBox.style.display = "none";
        loginBox.style.display = "block";
      });

      // Login
      document.getElementById("btn-login")!.addEventListener("click", async () => {
        const username = (document.getElementById("login-username") as HTMLInputElement).value.trim();
        const password = (document.getElementById("login-password") as HTMLInputElement).value;

        if (!username || !password) return showError("Nhập đầy đủ thông tin!");

        try {
          const res = await fetch(`${API_URL}/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password }),
          });
          const data = await res.json();

          if (!res.ok) return showError(data.error || "Đăng nhập thất bại");

          this.token = data.token;
          this.userData = data.user;
          localStorage.setItem("bbtt_token", data.token);
          this.close();
          resolve({ token: data.token, userData: data.user, isGuest: false });
        } catch (err) {
          showError("Không kết nối được server!");
        }
      });

      // Register
      document.getElementById("btn-register")!.addEventListener("click", async () => {
        const username = (document.getElementById("reg-username") as HTMLInputElement).value.trim();
        const displayName = (document.getElementById("reg-display") as HTMLInputElement).value.trim();
        const password = (document.getElementById("reg-password") as HTMLInputElement).value;

        if (!username || !password) return showError("Nhập đầy đủ thông tin!");

        try {
          const res = await fetch(`${API_URL}/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password, displayName: displayName || username }),
          });
          const data = await res.json();

          if (!res.ok) return showError(data.error || "Đăng ký thất bại");

          this.token = data.token;
          this.userData = data.user;
          localStorage.setItem("bbtt_token", data.token);
          this.close();
          resolve({ token: data.token, userData: data.user, isGuest: false });
        } catch (err) {
          showError("Không kết nối được server!");
        }
      });

      // Guest
      document.getElementById("btn-guest")!.addEventListener("click", () => {
        this.close();
        resolve({ token: "", userData: null, isGuest: true });
      });

      // Enter key
      document.getElementById("login-password")!.addEventListener("keydown", (e) => {
        if (e.key === "Enter") document.getElementById("btn-login")!.click();
      });
      document.getElementById("reg-password")!.addEventListener("keydown", (e) => {
        if (e.key === "Enter") document.getElementById("btn-register")!.click();
      });
    });
  }

  private async verifyToken(token: string): Promise<UserData | null> {
    try {
      const res = await fetch(`${API_URL}/profile`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }

  private close() {
    this.container.style.opacity = "0";
    this.container.style.transition = "opacity 0.4s";
    setTimeout(() => this.container.remove(), 400);
  }
}
