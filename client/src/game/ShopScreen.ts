import { TANK_LIST, TankDefinition, TANK_DEFINITIONS } from "./TankDefinitions";
import { UserData } from "./AuthScreen";

/**
 * Shop mua tank bằng vàng
 * Hiển thị trước lobby, sau khi đăng nhập
 */

// Giá mỗi tank (3 tank đầu miễn phí)
const TANK_PRICES: Record<string, number> = {
  warrior: 0,
  assassin: 0,
  support: 0,
  sniper: 800,
  bomber: 600,
  ninja: 1000,
  blackpanther: 1200,
};

const API_URL = "http://localhost:2567/api/auth";

export class ShopScreen {
  private container: HTMLDivElement;
  private userData: UserData;
  private token: string;
  private onContinue: (() => void) | null = null;

  constructor(userData: UserData, token: string) {
    this.userData = userData;
    this.token = token;
    this.container = document.createElement("div");
    this.container.id = "shop-screen";
    this.render();
    this.applyStyles();
    document.body.appendChild(this.container);
  }

  private render() {
    const tankCards = TANK_LIST.map(tank => {
      const price = TANK_PRICES[tank.id] || 0;
      const owned = this.userData.ownedTanks.includes(tank.id);
      const canBuy = !owned && this.userData.coins >= price && price > 0;
      const isFree = price === 0;

      return `
        <div class="shop-card ${owned ? 'owned' : ''}" data-tank-id="${tank.id}">
          <canvas class="shop-tank-canvas" width="80" height="80" data-tank="${tank.id}"></canvas>
          <div class="shop-card-info">
            <h3>${tank.name}</h3>
            <span class="shop-role role-${tank.role}">${tank.role.toUpperCase()}</span>
            <p class="shop-desc">${tank.description}</p>
            <div class="shop-stats-mini">
              <span>❤️${tank.hp}</span>
              <span>⚡${tank.speed}</span>
              <span>🗡️${tank.damage}</span>
            </div>
          </div>
          <div class="shop-card-action">
            ${owned
              ? '<span class="shop-owned">✅ Đã sở hữu</span>'
              : isFree
              ? '<span class="shop-owned">🎁 Miễn phí</span>'
              : canBuy
              ? `<button class="btn-buy" data-tank-id="${tank.id}" data-price="${price}">💰 ${price} Vàng</button>`
              : `<span class="shop-locked">🔒 ${price} Vàng</span>`
            }
          </div>
        </div>
      `;
    }).join("");

    this.container.innerHTML = `
      <div class="shop-content">
        <div class="shop-header">
          <div class="shop-user-info">
            <span class="user-name">${this.userData.displayName}</span>
            <span class="user-rank rank-${this.userData.rank.toLowerCase()}">${this.userData.rank}</span>
            <span class="user-level">Lv.${this.userData.level}</span>
          </div>
          <div class="shop-wallet">
            <span class="wallet-coins">💰 ${this.userData.coins}</span>
            <span class="wallet-diamonds">💎 ${this.userData.diamonds}</span>
          </div>
        </div>
        <div class="shop-user-stats">
          <span>🎮 ${this.userData.totalGames} trận</span>
          <span>⚔️ ${this.userData.totalKills} kills</span>
          <span>💀 ${this.userData.totalDeaths} deaths</span>
          <span>🏆 ${this.userData.wins} wins</span>
          <span>📊 K/D: ${this.userData.totalDeaths > 0 ? (this.userData.totalKills / this.userData.totalDeaths).toFixed(2) : this.userData.totalKills}</span>
        </div>

        <h2 class="shop-title">🛒 CỬA HÀNG XE TĂNG</h2>
        <div class="shop-cards">${tankCards}</div>

        <button id="btn-shop-continue" class="btn-continue">⚔️ VÀO CHỌN TANK & CHIẾN ĐẤU</button>
      </div>
    `;

    this.bindEvents();
    setTimeout(() => this.drawTankPreviews(), 50);
  }

  private applyStyles() {
    if (document.getElementById("shop-styles")) return;
    const style = document.createElement("style");
    style.id = "shop-styles";
    style.textContent = `
      #shop-screen {
        position: fixed; inset: 0; z-index: 1500;
        background: linear-gradient(135deg, #0a0e1a 0%, #1a1a2e 50%, #0d1117 100%);
        display: flex; align-items: center; justify-content: center;
        font-family: 'Segoe UI', sans-serif; overflow-y: auto;
      }
      .shop-content { text-align: center; max-width: 1100px; width: 100%; padding: 16px; }
      .shop-header {
        display: flex; justify-content: space-between; align-items: center;
        background: #161b22; border-radius: 10px; padding: 12px 20px;
        border: 1px solid #30363d; margin-bottom: 8px;
      }
      .shop-user-info { display: flex; align-items: center; gap: 10px; }
      .user-name { color: #e6edf3; font-size: 18px; font-weight: bold; }
      .user-level { color: #8b949e; font-size: 14px; }
      .user-rank {
        padding: 2px 10px; border-radius: 4px; font-size: 11px; font-weight: bold;
      }
      .rank-bronze { background: #8d6e63; color: #fff; }
      .rank-silver { background: #78909c; color: #fff; }
      .rank-gold { background: #ffd700; color: #333; }
      .rank-platinum { background: #26c6da; color: #1a1a2e; }
      .rank-diamond { background: #7c4dff; color: #fff; }
      .shop-wallet { display: flex; gap: 16px; }
      .wallet-coins { color: #ffd700; font-size: 18px; font-weight: bold; }
      .wallet-diamonds { color: #4fc3f7; font-size: 18px; font-weight: bold; }
      .shop-user-stats {
        display: flex; gap: 16px; justify-content: center;
        color: #8b949e; font-size: 12px; margin-bottom: 16px; padding: 6px 0;
      }
      .shop-title { color: #ffd700; font-size: 22px; margin-bottom: 14px; letter-spacing: 2px; }
      .shop-cards {
        display: grid; grid-template-columns: repeat(3, 1fr);
        gap: 12px; margin-bottom: 20px;
      }
      .shop-card {
        background: #161b22; border: 1px solid #30363d; border-radius: 10px;
        padding: 12px; text-align: left; transition: all 0.3s;
        display: flex; flex-direction: column; align-items: center;
      }
      .shop-card:hover { border-color: #58a6ff; transform: translateY(-2px); }
      .shop-card.owned { border-color: #2ea04366; }
      .shop-tank-canvas { border-radius: 6px; background: rgba(0,0,0,0.3); }
      .shop-card-info { width: 100%; padding: 4px 0; }
      .shop-card-info h3 { color: #e6edf3; font-size: 15px; margin: 4px 0 2px; display: inline; }
      .shop-role {
        display: inline-block; padding: 1px 6px; border-radius: 3px;
        font-size: 9px; font-weight: bold; margin-left: 6px; vertical-align: middle;
      }
      .shop-desc { color: #8b949e; font-size: 11px; margin: 4px 0 6px; line-height: 1.3; }
      .shop-stats-mini { display: flex; gap: 10px; font-size: 11px; color: #c9d1d9; }
      .shop-card-action { margin-top: 8px; width: 100%; text-align: center; }
      .shop-owned { color: #4caf50; font-size: 12px; font-weight: bold; }
      .shop-locked { color: #f44336; font-size: 12px; }
      .btn-buy {
        background: linear-gradient(135deg, #ffd700, #ff8c00);
        color: #1a1a2e; border: none; padding: 6px 16px; font-size: 13px;
        font-weight: bold; border-radius: 6px; cursor: pointer;
        transition: all 0.3s;
      }
      .btn-buy:hover { transform: scale(1.05); box-shadow: 0 0 15px rgba(255,215,0,0.4); }
      .btn-continue {
        background: linear-gradient(135deg, #ffd700, #ff8c00);
        color: #1a1a2e; border: none; padding: 14px 48px; font-size: 18px;
        font-weight: bold; border-radius: 10px; cursor: pointer;
        letter-spacing: 2px; transition: all 0.3s;
      }
      .btn-continue:hover { transform: scale(1.05); box-shadow: 0 0 30px rgba(255,215,0,0.5); }
    `;
    document.head.appendChild(style);
  }

  private bindEvents() {
    document.getElementById("btn-shop-continue")!.addEventListener("click", () => {
      this.close();
      if (this.onContinue) this.onContinue();
    });

    this.container.querySelectorAll(".btn-buy").forEach(btn => {
      btn.addEventListener("click", async (e) => {
        const el = e.target as HTMLElement;
        const tankId = el.dataset.tankId!;
        const price = parseInt(el.dataset.price!);

        el.textContent = "⏳ Đang mua...";
        (el as HTMLButtonElement).disabled = true;

        try {
          const res = await fetch(`${API_URL}/buy-tank`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${this.token}`,
            },
            body: JSON.stringify({ tankId, price }),
          });
          const data = await res.json();

          if (data.success) {
            this.userData.coins = data.coins;
            this.userData.ownedTanks = data.ownedTanks;
            // Re-render
            this.container.innerHTML = "";
            this.render();
          } else {
            el.textContent = `❌ ${data.error}`;
            setTimeout(() => { el.textContent = `💰 ${price} Vàng`; (el as HTMLButtonElement).disabled = false; }, 2000);
          }
        } catch (err) {
          el.textContent = "❌ Lỗi kết nối!";
        }
      });
    });
  }

  private drawTankPreviews() {
    TANK_LIST.forEach(tank => {
      const canvas = this.container.querySelector(`canvas[data-tank="${tank.id}"]`) as HTMLCanvasElement;
      if (!canvas) return;
      const ctx = canvas.getContext("2d")!;
      const cx = 40, cy = 40;
      ctx.clearRect(0, 0, 80, 80);

      ctx.shadowColor = tank.accentColor; ctx.shadowBlur = 12;
      ctx.fillStyle = tank.bodyColor;
      ctx.fillRect(cx - 15, cy - 12, 30, 24);
      ctx.shadowBlur = 0;

      ctx.fillStyle = tank.bodyColor;
      ctx.beginPath(); ctx.roundRect(cx - 15, cy - 12, 30, 24, 4); ctx.fill();
      ctx.strokeStyle = tank.accentColor; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(cx - 15, cy - 12, 30, 24, 4); ctx.stroke();

      ctx.fillStyle = "#1a1a2a";
      ctx.beginPath(); ctx.roundRect(cx - 19, cy - 14, 5, 28, 2); ctx.fill();
      ctx.beginPath(); ctx.roundRect(cx + 14, cy - 14, 5, 28, 2); ctx.fill();

      ctx.fillStyle = tank.turretColor;
      ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = tank.turretColor;
      ctx.beginPath(); ctx.roundRect(cx + 6, cy - 2.5, 20, 5, 2); ctx.fill();
      ctx.fillStyle = tank.accentColor;
      ctx.fillRect(cx + 24, cy - 2, 3, 4);
    });
  }

  waitForContinue(): Promise<UserData> {
    return new Promise(resolve => {
      this.onContinue = () => resolve(this.userData);
    });
  }

  private close() {
    this.container.style.opacity = "0";
    this.container.style.transition = "opacity 0.4s";
    setTimeout(() => this.container.remove(), 400);
  }
}
