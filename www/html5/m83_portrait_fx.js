/** Lightweight Canvas2D + WebGL glow particle helpers for tank portraits, skins and halos. */
const FX_STORAGE_KEY = 'bb-fx-mode';
const FX_MODES = ['rich', 'basic', 'off'];

export function getFxMode() {
  try {
    const val = globalThis.localStorage?.getItem(FX_STORAGE_KEY);
    return FX_MODES.includes(val) ? val : 'rich';
  } catch {
    return 'rich';
  }
}

export function setFxMode(mode) {
  const next = FX_MODES.includes(mode) ? mode : 'rich';
  try { globalThis.localStorage?.setItem(FX_STORAGE_KEY, next); } catch {}
  return next;
}

export function cycleFxMode() {
  const cur = getFxMode();
  return setFxMode(FX_MODES[(FX_MODES.indexOf(cur) + 1) % FX_MODES.length]);
}

export function fxModeLabel(mode = getFxMode()) {
  if (mode === 'off') return 'Tắt';
  if (mode === 'basic') return 'Nhẹ';
  return 'Rực rỡ';
}

const PALETTES = {
  halo5500002: [70, 225, 255],
  halo7003002: [85, 225, 255],
  halo5500004: [255, 145, 35],
  halo5500005: [220, 95, 255],
  halo5500006: [255, 70, 85],
  halo5500007: [255, 220, 55],
  halo5500008: [120, 240, 255],
  skin5: [255, 165, 40],
  skin4: [225, 100, 255],
  skin3: [70, 215, 255],
  skin2: [255, 215, 75],
  base: [125, 225, 255],
};

export function fxRgbForTank({haloId = 0, skinQuality = 0} = {}) {
  if (haloId && PALETTES[`halo${haloId}`]) return PALETTES[`halo${haloId}`];
  if (skinQuality >= 2 && PALETTES[`skin${skinQuality}`]) return PALETTES[`skin${skinQuality}`];
  return PALETTES.base;
}

const spriteCache = new Map();
function glowSprite(rgb) {
  const key = rgb.join(',');
  let canvas = spriteCache.get(key);
  if (canvas) return canvas;
  canvas = document.createElement('canvas');
  canvas.width = 24; canvas.height = 24;
  const ctx = canvas.getContext('2d');
  const [r, g, b] = rgb;
  const grad = ctx.createRadialGradient(12, 12, 0, 12, 12, 12);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.28, `rgba(${r},${g},${b},0.92)`);
  grad.addColorStop(0.65, `rgba(${r},${g},${b},0.28)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 24, 24);
  spriteCache.set(key, canvas);
  return canvas;
}

let battleSparkCanvas = null;
export function getBattleGlowSprite() {
  if (battleSparkCanvas) return battleSparkCanvas;
  battleSparkCanvas = document.createElement('canvas');
  battleSparkCanvas.width = 32; battleSparkCanvas.height = 32;
  const ctx = battleSparkCanvas.getContext('2d');
  const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.32, 'rgba(255,235,170,0.85)');
  grad.addColorStop(0.68, 'rgba(255,185,80,0.28)');
  grad.addColorStop(1, 'rgba(255,160,50,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 32);
  return battleSparkCanvas;
}

export function createPortraitFxRenderer(canvas, {haloId = 0, skinQuality = 0, mode = 'rich'} = {}) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const rgb = fxRgbForTank({haloId, skinQuality});
  const [r, g, b] = rgb;
  const sprite = glowSprite(rgb);
  const hasTier = haloId > 0 || skinQuality >= 2;
  const count = mode === 'basic' ? (hasTier ? 10 : 6) : (hasTier ? 22 : 12);
  const sparks = Array.from({length: count}, (_, i) => ({
    angle: (i / count) * Math.PI * 2,
    radiusX: 36 + ((i * 29) % 44),
    speed: 0.48 + ((i * 17) % 10) * 0.06,
    phase: (i * 0.37) % 1,
    size: (hasTier ? 9 : 7) + ((i * 13) % 8),
    drift: ((i % 2 ? 1 : -1) * (4 + (i % 5) * 2)),
  }));

  return elapsedMs => {
    const t = elapsedMs * 0.001;
    ctx.clearRect(0, 0, 200, 200);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 1. Expanding energy ripple + rotating dashed floor arc under the tank
    const pulse = (t * 0.65) % 1;
    const rippleAlpha = (1 - pulse) * (hasTier ? 0.55 : 0.32);
    ctx.strokeStyle = `rgba(${r},${g},${b},${rippleAlpha.toFixed(3)})`;
    ctx.lineWidth = hasTier ? 2.2 : 1.5;
    ctx.beginPath();
    ctx.ellipse(100, 128, 36 + pulse * 48, (36 + pulse * 48) * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();

    if (mode === 'rich') {
      ctx.save();
      ctx.translate(100, 126);
      ctx.scale(1, 0.42);
      ctx.rotate(t * 0.9);
      ctx.setLineDash([16, 12, 6, 12]);
      ctx.strokeStyle = `rgba(255,255,255,${hasTier ? 0.42 : 0.24})`;
      ctx.lineWidth = hasTier ? 2.5 : 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, hasTier ? 72 : 60, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Rising glowing light embers / energy motes around tank silhouette
    for (const s of sparks) {
      const life = (s.phase + t * s.speed) % 1;
      const x = 100 + Math.cos(s.angle + t * 0.45) * s.radiusX + Math.sin(life * Math.PI * 2) * s.drift;
      const y = 142 - life * (hasTier ? 108 : 84);
      const alpha = Math.sin(life * Math.PI) * (hasTier ? 0.92 : 0.62);
      if (alpha <= 0.02) continue;
      ctx.globalAlpha = alpha;
      const sz = s.size * (0.7 + 0.5 * Math.sin(life * Math.PI));
      ctx.drawImage(sprite, x - sz / 2, y - sz / 2, sz, sz);
    }

    // 3. Orbiting energy comet wisps for skin/halo Showcase
    if (mode === 'rich' && hasTier) {
      for (let k = 0; k < 3; k++) {
        const a = t * 2.1 + k * ((Math.PI * 2) / 3);
        const cx = 100 + Math.cos(a) * 68;
        const cy = 122 + Math.sin(a) * 28;
        ctx.globalAlpha = 0.85;
        ctx.drawImage(sprite, cx - 11, cy - 11, 22, 22);
      }
    }
    ctx.restore();
  };
}
