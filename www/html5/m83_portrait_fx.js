/** Lightweight Canvas2D + WebGL glow particle helpers for tank portraits, skins, halos and lobby ambiance. */
export function getFxMode() { return 'rich'; }

const PALETTES = {
  halo5500002: {primary: [90, 240, 255], accent: [255, 248, 175]},
  halo7003002: {primary: [100, 240, 255], accent: [220, 255, 255]},
  halo5500004: {primary: [255, 145, 35], accent: [255, 235, 120]},
  halo5500005: {primary: [225, 105, 255], accent: [170, 235, 255]},
  halo5500006: {primary: [255, 70, 85], accent: [255, 210, 110]},
  halo5500007: {primary: [255, 220, 55], accent: [255, 255, 210]},
  halo5500008: {primary: [130, 245, 255], accent: [255, 255, 255]},
  skin5: {primary: [255, 165, 40], accent: [255, 240, 140]},
  skin4: {primary: [225, 100, 255], accent: [185, 230, 255]},
  skin3: {primary: [80, 225, 255], accent: [255, 245, 170]},
  skin2: {primary: [255, 215, 75], accent: [160, 255, 185]},
  base: {primary: [120, 240, 255], accent: [255, 235, 145]},
};

function paletteForTank({haloId = 0, skinQuality = 0} = {}) {
  const halo=haloId&&PALETTES[`halo${haloId}`],skin=skinQuality>=2&&PALETTES[`skin${skinQuality}`];
  // Preserve the skin's tier identity while the equipped halo supplies its accent.
  if(halo&&skin)return {primary:skin.primary,accent:halo.primary};
  if(halo)return halo;
  if (skinQuality >= 2 && PALETTES[`skin${skinQuality}`]) return PALETTES[`skin${skinQuality}`];
  return PALETTES.base;
}

const spriteCache = new Map();
function glowSprite(rgb, withStar = false) {
  const key = `${rgb.join(',')}:${withStar ? 1 : 0}`;
  let canvas = spriteCache.get(key);
  if (canvas) return canvas;
  canvas = document.createElement('canvas');
  canvas.width = 32; canvas.height = 32;
  const ctx = canvas.getContext('2d');
  const [r, g, b] = rgb;
  const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 15);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.24, `rgba(${r},${g},${b},0.96)`);
  grad.addColorStop(0.6, `rgba(${r},${g},${b},0.35)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 32);
  if (withStar) {
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.moveTo(16, 3); ctx.lineTo(17.8, 14.2); ctx.lineTo(29, 16);
    ctx.lineTo(17.8, 17.8); ctx.lineTo(16, 29); ctx.lineTo(14.2, 17.8);
    ctx.lineTo(3, 16); ctx.lineTo(14.2, 14.2); ctx.closePath();
    ctx.fill();
  }
  spriteCache.set(key, canvas);
  return canvas;
}

let battleSparkCanvas = null;
export function getBattleGlowSprite() {
  if (battleSparkCanvas) return battleSparkCanvas;
  battleSparkCanvas = glowSprite([255, 200, 85], true);
  return battleSparkCanvas;
}

export function createPortraitFxRenderer(canvas, {haloId = 0, skinQuality = 0, defaultVisual = false} = {}) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const {primary, accent} = paletteForTank({haloId, skinQuality});
  const [r, g, b] = primary;
  const [ar, ag, ab] = accent;
  const mainSprite = glowSprite(primary, false);
  const starSprite = glowSprite(accent, true);
  const hasTier = (haloId > 0 && !defaultVisual) || skinQuality >= 2;
  const count = hasTier ? 24 : 16;
  const sparks = Array.from({length: count}, (_, i) => ({
    angle: (i / count) * Math.PI * 2,
    radiusX: 34 + ((i * 29) % 48),
    speed: 0.52 + ((i * 19) % 9) * 0.06,
    phase: (i * 0.37) % 1,
    size: (hasTier ? 12 : 10) + ((i * 13) % 10),
    drift: ((i % 2 ? 1 : -1) * (5 + (i % 4) * 2.5)),
    star: i % 3 === 0,
  }));

  return elapsedMs => {
    const t = elapsedMs * 0.001;
    ctx.clearRect(0, 0, 200, 200);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if(skinQuality>=2){
      const rays=Math.min(5,skinQuality+1),orbit=hasTier?78:65;
      for(let i=0;i<rays;i++){const angle=t*.38+i*Math.PI*2/rays,sz=7+Math.sin(t*2+i)*2;
        ctx.globalAlpha=.45+.2*Math.sin(t*1.6+i);
        ctx.drawImage(starSprite,100+Math.cos(angle)*orbit-sz,132+Math.sin(angle)*orbit*.4-sz,sz*2,sz*2);}
    }

    // 1. Expanding energy shockwave ring + counter-rotating arcane floor rings
    for (let w = 0; w < 2; w++) {
      const pulse = (t * 0.72 + w * 0.5) % 1;
      const alpha = (1 - pulse) * (hasTier ? 0.68 : 0.45);
      ctx.strokeStyle = `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
      ctx.lineWidth = hasTier ? 2.6 : 1.9;
      ctx.beginPath();
      ctx.ellipse(100, 134, 34 + pulse * 52, (34 + pulse * 52) * 0.4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(100, 132);
    ctx.scale(1, 0.4);
    ctx.rotate(t * 1.15);
    ctx.setLineDash([18, 12, 7, 12]);
    ctx.strokeStyle = `rgba(${ar},${ag},${ab},${hasTier ? 0.62 : 0.4})`;
    ctx.lineWidth = hasTier ? 2.8 : 2.0;
    ctx.beginPath();
    ctx.arc(0, 0, hasTier ? 74 : 64, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(-t * 2.2);
    ctx.setLineDash([10, 16]);
    ctx.strokeStyle = `rgba(255,255,255,${hasTier ? 0.5 : 0.32})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, hasTier ? 56 : 48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 2. Rising glowing light embers & 4-point star flares around silhouette
    for (const s of sparks) {
      const life = (s.phase + t * s.speed) % 1;
      const x = 100 + Math.cos(s.angle + t * 0.55) * s.radiusX + Math.sin(life * Math.PI * 2) * s.drift;
      const y = 148 - life * (hasTier ? 122 : 104);
      const alpha = Math.sin(life * Math.PI) * (hasTier ? 0.96 : 0.78);
      if (alpha <= 0.02) continue;
      ctx.globalAlpha = alpha;
      const sz = s.size * (0.75 + 0.55 * Math.sin(life * Math.PI));
      ctx.drawImage(s.star ? starSprite : mainSprite, x - sz / 2, y - sz / 2, sz, sz);
    }

    // 3. Orbiting comet light wisps circling the tank
    const wisps = hasTier ? 3 : 2;
    for (let k = 0; k < wisps; k++) {
      const a = t * 2.3 + k * ((Math.PI * 2) / wisps);
      const cx = 100 + Math.cos(a) * (hasTier ? 72 : 62);
      const cy = 120 + Math.sin(a) * 28;
      ctx.globalAlpha = hasTier ? 0.95 : 0.72;
      ctx.drawImage(starSprite, cx - 13, cy - 13, 26, 26);
    }
    ctx.restore();
  };
}
