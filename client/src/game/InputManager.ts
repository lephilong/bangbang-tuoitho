/**
 * InputManager — Bắt phím bấm và vị trí chuột
 */
export class InputManager {
  keys: Record<string, boolean> = {};
  mouseX: number = 0;
  mouseY: number = 0;
  mouseDown: boolean = false;
  tabHeld: boolean = false;
  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;

    window.addEventListener("keydown", (e) => {
      this.keys[e.key.toLowerCase()] = true;
      if (e.key === "Tab") {
        e.preventDefault(); // Chặn Tab chuyển focus
        this.tabHeld = true;
      }
      if (e.key === " ") {
        e.preventDefault(); // Chặn Space cuộn trang web xuống gây lỗi focus
      }
    });

    window.addEventListener("keyup", (e) => {
      this.keys[e.key.toLowerCase()] = false;
      if (e.key === "Tab") {
        this.tabHeld = false;
      }
    });

    canvas.addEventListener("mousemove", (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = e.clientX - rect.left;
      this.mouseY = e.clientY - rect.top;
    });

    canvas.addEventListener("mousedown", (e) => {
      if (e.button === 0) this.mouseDown = true;
    });

    canvas.addEventListener("mouseup", (e) => {
      if (e.button === 0) this.mouseDown = false;
    });

    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  /** Lấy screen coords hiện tại của chuột */
  getMouseScreenPos() {
    return { x: this.mouseX, y: this.mouseY };
  }

  /** Tạo input packet để gửi lên server */
  getInput(playerX: number, playerY: number, cameraX: number, cameraY: number) {
    // Chuyển đổi vị trí player trên màn hình
    const screenPlayerX = playerX - cameraX;
    const screenPlayerY = playerY - cameraY;

    // Góc nòng súng tính theo toạ độ màn hình
    const dx = this.mouseX - screenPlayerX;
    const dy = this.mouseY - screenPlayerY;
    const turretAngle = Math.atan2(dy, dx);

    // Tọa độ chuột trên map (world coordinates) để server đặt skill chính xác
    const mouseWorldX = this.mouseX + cameraX;
    const mouseWorldY = this.mouseY + cameraY;

    return {
      up:    this.keys["w"] || false,
      down:  this.keys["s"] || false,
      left:  this.keys["a"] || false,
      right: this.keys["d"] || false,
      turretAngle,
      shoot: this.mouseDown,
      skillQ: this.keys["q"] || false,
      skillSpace: this.keys[" "] || false,   // Phím Space
      skillE: this.keys["e"] || false,
      skillR: this.keys["r"] || false,
      mouseWorldX,
      mouseWorldY,
    };
  }
}
