import * as THREE from 'three';

export type CharacterId = 'claude' | 'altman';

export type HitMarkStyle =
  | 'handprint'
  | 'slipper'
  | 'ring'
  | 'feathers'
  | 'star'
  | 'keycaps'
  | 'frost'
  | 'blush';

export interface ActiveHitMark {
  u: number;
  v: number;
  style: HitMarkStyle;
  intensity: number;
  angle: number;
  age: number;
  maxAge: number;
}

/**
 * Generates a fine fuzzy plush/fleece bump map so orange & cream fabric look like real felt/plush.
 */
export function createPlushBumpTexture(size = 512): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const img = ctx.createImageData(size, size);
  const data = img.data;

  // Deterministic pseudo-random noise for cozy plush fleece grain
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < data.length; i += 4) {
    const base = 115 + rand() * 85;
    data[i] = base;
    data[i + 1] = base;
    data[i + 2] = base;
    data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);

  // Add tiny soft fleece tufts / micro-fibers
  ctx.globalAlpha = 0.26;
  for (let i = 0; i < 4800; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.7 + rand() * 2.1;
    const bright = rand() > 0.45 ? '#ffffff' : '#303030';
    ctx.fillStyle = bright;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Short fuzzy threads
  ctx.lineWidth = 0.8;
  ctx.globalAlpha = 0.2;
  for (let i = 0; i < 2400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 2 + rand() * 4.5;
    const ang = rand() * Math.PI * 2;
    ctx.strokeStyle = rand() > 0.5 ? '#f5f5f5' : '#404040';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a subtle flecked light-grey carpet texture matching the meme background.
 */
export function createCarpetTexture(size = 512): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#c4c7cb';
  ctx.fillRect(0, 0, size, size);

  let seed = 4201;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 26000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 2.6;
    const h = 1 + rand() * 2.6;
    const shade = Math.floor(158 + rand() * 68);
    ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 5})`;
    ctx.fillRect(x, y, w, h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates soft warm white cotton bedsheet fabric texture.
 */
export function createSheetTexture(size = 512): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f6f5f2';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(210, 206, 200, 0.25)';
  ctx.lineWidth = 1;
  for (let i = 0; i < size; i += 4) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Dynamic canvas texture for the orange plush butt:
 * - Warm orange fleece base with subtle micro color variation
 * - Iconic white 12-spoke Claude-style starburst logo right on the front dome
 * - Dynamic hit marks (handprints, slipper waffle, stars, frost, redness blush)
 * - Global heat/overheat rosy flush
 */
export class DynamicButtTexture {
  public readonly canvas: HTMLCanvasElement;
  public readonly texture: THREE.CanvasTexture;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly baseCache = new Map<CharacterId, HTMLCanvasElement>();
  private characterId: CharacterId;
  private readonly width: number;
  private readonly height: number;
  private marks: ActiveHitMark[] = [];
  private currentHeat = 0;
  private dirty = true;

  constructor(resolution = 1024, characterId: CharacterId = 'claude') {
    this.width = resolution;
    this.height = resolution;
    this.characterId = characterId;
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.ctx = this.canvas.getContext('2d')!;

    this.getOrBakeBase(characterId);

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;

    this.redraw();
  }

  public setCharacter(characterId: CharacterId): void {
    if (this.characterId === characterId) return;
    this.characterId = characterId;
    this.getOrBakeBase(characterId);
    this.dirty = true;
    this.redraw();
  }

  private getOrBakeBase(characterId: CharacterId): HTMLCanvasElement {
    const cached = this.baseCache.get(characterId);
    if (cached) return cached;

    const baseCanvas = document.createElement('canvas');
    baseCanvas.width = this.width;
    baseCanvas.height = this.height;
    this.bakeBasePlushAndLogo(baseCanvas, characterId);
    this.baseCache.set(characterId, baseCanvas);
    return baseCanvas;
  }

  private bakeBasePlushAndLogo(
    targetCanvas: HTMLCanvasElement,
    characterId: CharacterId
  ): void {
    const ctx = targetCanvas.getContext('2d')!;
    const w = this.width;
    const h = this.height;
    const isAltman = characterId === 'altman';

    // Paint the entire single-mesh unified plush body directly in 3D spherical coordinates:
    // - Claude: vibrant tangerine-orange fleece + cream-white belly + white 12-spoke starburst
    // - Altman (奥肥曼): rich emerald/forest green fleece + warm cream belly + white OpenAI knot
    const img = ctx.createImageData(w, h);
    const data = img.data;

    let seed = isAltman ? 9127 : 8891;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const smoothstep = (edge0: number, edge1: number, x: number) => {
      const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
      return t * t * (3 - 2 * t);
    };

    for (let py = 0; py < h; py++) {
      const theta = ((py + 0.5) / h) * Math.PI;
      const sinT = Math.sin(theta);
      const ny = Math.cos(theta);

      for (let px = 0; px < w; px++) {
        const u = (px + 0.5) / w;
        const phi = -Math.PI / 2 + u * Math.PI * 2;
        const nx = -Math.cos(phi) * sinT;
        const nz = Math.sin(phi) * sinT;

        const frontGlow = Math.max(0, nz * 0.5 + 0.5);
        const grain = (rand() - 0.5) * 14;

        let oR: number;
        let oG: number;
        let oB: number;
        if (isAltman) {
          // Deep velvety emerald-forest green plush matching 奥肥曼!
          oR = 22 + frontGlow * 14 + grain * 0.35;
          oG = 104 + frontGlow * 26 + grain * 0.65;
          oB = 56 + frontGlow * 16 + grain * 0.45;
        } else {
          // Rich, saturated warm tangerine-orange plush fleece matching Claude!
          oR = 248 + frontGlow * 10 + grain;
          oG = 72 + frontGlow * 14 + grain * 0.5;
          oB = 8 + frontGlow * 6 + grain * 0.2;
        }

        // Cozy cream oval belly nestled cleanly right in front of the smiling chin and cradled by plush flanks
        let bellyMix = 0;
        if (ny > 0.22) {
          const rx = isAltman ? 0.62 : 0.58;
          const rz = isAltman ? 0.48 : 0.44;
          const d = Math.hypot(nx / rx, (nz - 0.04) / rz);
          const maskDist = 1 - smoothstep(0.94, 1.0, d);
          const maskTop = smoothstep(0.28, 0.4, ny);
          bellyMix = maskDist * maskTop;
        }

        const cR = (isAltman ? 240 : 246) + grain * 0.4;
        const cG = (isAltman ? 227 : 242) + grain * 0.4;
        const cB = (isAltman ? 208 : 235) + grain * 0.4;

        const idx = (py * w + px) * 4;
        data[idx] = Math.max(0, Math.min(255, oR * (1 - bellyMix) + cR * bellyMix));
        data[idx + 1] = Math.max(0, Math.min(255, oG * (1 - bellyMix) + cG * bellyMix));
        data[idx + 2] = Math.max(0, Math.min(255, oB * (1 - bellyMix) + cB * bellyMix));
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    // Subtle fleece fiber speckle over the whole body for extra cozy plush tactile feel
    const lightSpeckle = isAltman
      ? 'rgba(170, 240, 195, 0.08)'
      : 'rgba(255, 225, 195, 0.08)';
    const darkSpeckle = isAltman
      ? 'rgba(10, 56, 30, 0.08)'
      : 'rgba(145, 38, 8, 0.06)';
    for (let i = 0; i < 22000; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const r = 0.7 + rand() * 1.8;
      ctx.fillStyle = rand() > 0.5 ? lightSpeckle : darkSpeckle;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp pure-white character logo dead-center on the big plush butt!
    if (isAltman) {
      this.drawOpenAILogo(ctx, w * 0.506, h * 0.415, 118 * (w / 1024));
    } else {
      this.drawStarburstLogo(ctx, w * 0.506, h * 0.415, 114 * (w / 1024));
    }
  }

  private drawOpenAILogo(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number
  ): void {
    ctx.save();
    ctx.translate(cx, cy);
    // Visually circular aspect compensation on the front butt dome
    ctx.scale(0.56, 1.0);
    ctx.rotate(-Math.PI / 6);

    ctx.shadowColor = 'rgba(255, 255, 255, 0.25)';
    ctx.shadowBlur = 3;
    ctx.strokeStyle = '#fcfbf9';
    ctx.lineWidth = radius * 0.14;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Exact 6-fold OpenAI blossom geometry:
    // Each loop extends along an inner-hexagon tangent (y = h), curves around an outer circular lobe,
    // and terminates flush on the adjacent petal's straight bar (Line 2: x*√3/2 - y/2 = h) with zero overhang!
    const h = radius * 0.29;
    const r = radius * 0.42;
    const xc = radius * 0.36;
    const yc = h - r;
    const hexHalf = h / Math.sqrt(3);

    const cosVal = THREE.MathUtils.clamp(
      (h - (Math.sqrt(3) / 2) * xc + 0.5 * yc) / r,
      -1,
      1
    );
    const endAngle = -Math.acos(cosVal) - Math.PI / 6;

    for (let k = 0; k < 6; k++) {
      ctx.save();
      ctx.rotate((k * Math.PI) / 3);
      ctx.beginPath();
      ctx.moveTo(-hexHalf, h);
      ctx.lineTo(xc, h);
      ctx.arc(xc, yc, r, Math.PI / 2, endAngle, true);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  private drawStarburstLogo(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number
  ): void {
    ctx.save();
    ctx.translate(cx, cy);
    // Visually circular aspect compensation on the front butt dome (fixes vertical stretch!)
    ctx.scale(0.56, 1.0);

    // Pure bright crisp white matching Image 2
    ctx.shadowColor = 'rgba(255, 248, 240, 0.35)';
    ctx.shadowBlur = 3;
    ctx.fillStyle = '#fcfbf9';

    // Chunky central hub
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.34, 0, Math.PI * 2);
    ctx.fill();

    // 12 chubby, slightly organic rounded radiating petals matching Image 2!
    const spokeSpecs = [
      { deg: -80, len: 1.0, wInner: 0.13, wOuter: 0.17 },
      { deg: -50, len: 0.92, wInner: 0.125, wOuter: 0.16 },
      { deg: -22, len: 0.97, wInner: 0.13, wOuter: 0.165 },
      { deg: 8, len: 0.95, wInner: 0.13, wOuter: 0.165 },
      { deg: 36, len: 1.01, wInner: 0.13, wOuter: 0.17 },
      { deg: 64, len: 0.91, wInner: 0.125, wOuter: 0.155 },
      { deg: 94, len: 0.98, wInner: 0.13, wOuter: 0.165 },
      { deg: 124, len: 0.94, wInner: 0.125, wOuter: 0.16 },
      { deg: 152, len: 0.88, wInner: 0.125, wOuter: 0.155 },
      { deg: 182, len: 0.99, wInner: 0.13, wOuter: 0.17 },
      { deg: 212, len: 0.93, wInner: 0.125, wOuter: 0.16 },
      { deg: 244, len: 1.0, wInner: 0.13, wOuter: 0.17 },
    ];

    for (const spoke of spokeSpecs) {
      ctx.save();
      ctx.rotate((spoke.deg * Math.PI) / 180);
      const length = radius * spoke.len;
      const wi = radius * spoke.wInner * 0.5;
      const wo = radius * spoke.wOuter * 0.5;

      ctx.beginPath();
      ctx.moveTo(0, -wi);
      ctx.lineTo(length - wo, -wo);
      ctx.arc(length - wo, 0, wo, -Math.PI / 2, Math.PI / 2);
      ctx.lineTo(0, wi);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  public addMark(
    u: number,
    v: number,
    style: HitMarkStyle,
    intensity = 1,
    angle = (Math.random() - 0.5) * 0.7
  ): void {
    this.marks.push({
      u,
      v,
      style,
      intensity: Math.min(1.5, intensity),
      angle,
      age: 0,
      maxAge: style === 'frost' ? 11 : 16,
    });
    if (this.marks.length > 26) {
      this.marks.shift();
    }
    this.dirty = true;
  }

  public clearMarks(): void {
    this.marks = [];
    this.currentHeat = 0;
    this.dirty = true;
    this.redraw();
  }

  public update(dt: number, heat: number): void {
    const heatChanged = Math.abs(heat - this.currentHeat) > 0.008;
    this.currentHeat = heat;

    if (this.marks.length > 0) {
      for (let i = this.marks.length - 1; i >= 0; i--) {
        this.marks[i].age += dt;
        if (this.marks[i].age >= this.marks[i].maxAge) {
          this.marks.splice(i, 1);
        }
      }
      this.dirty = true;
    } else if (heatChanged) {
      this.dirty = true;
    }

    if (this.dirty) {
      this.redraw();
      this.dirty = false;
    }
  }

  private redraw(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(this.getOrBakeBase(this.characterId), 0, 0);

    // Global rosy/red heat blush across the front butt dome
    if (this.currentHeat > 0.02) {
      const heatAlpha = Math.min(0.68, this.currentHeat * 0.65);
      const grad = ctx.createRadialGradient(
        w * 0.5,
        h * 0.42,
        w * 0.02,
        w * 0.5,
        h * 0.42,
        w * 0.34
      );
      grad.addColorStop(0, `rgba(225, 14, 24, ${heatAlpha})`);
      grad.addColorStop(0.55, `rgba(215, 24, 30, ${heatAlpha * 0.6})`);
      grad.addColorStop(1, 'rgba(215, 24, 30, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    // Individual hit marks
    for (const m of this.marks) {
      const life = 1 - m.age / m.maxAge;
      const alpha = Math.min(1, life * 1.4) * Math.min(1, m.intensity);
      const cx = m.u * w;
      const cy = (1 - m.v) * h;

      ctx.save();
      ctx.translate(cx, cy);
      // Match visually circular front-dome aspect so handprints & rings look crisp and unstretched
      ctx.scale(0.56, 1.0);
      ctx.rotate(m.angle);

      switch (m.style) {
        case 'handprint':
          this.drawHandprint(ctx, alpha, 54 * (0.85 + m.intensity * 0.25));
          break;
        case 'slipper':
          this.drawSlipperMark(ctx, alpha, 62 * (0.85 + m.intensity * 0.22));
          break;
        case 'ring':
          this.drawPanRing(ctx, alpha, 64 * (0.85 + m.intensity * 0.25));
          break;
        case 'frost':
          this.drawFrostPatch(ctx, alpha, 60 * (0.85 + m.intensity * 0.25));
          break;
        case 'keycaps':
          this.drawKeycapGrid(ctx, alpha, 58 * (0.85 + m.intensity * 0.2));
          break;
        case 'star':
          this.drawComicStarMark(ctx, alpha, 58 * (0.85 + m.intensity * 0.25));
          break;
        case 'feathers':
          this.drawSoftBlush(ctx, alpha * 0.65, 52, '255, 92, 148');
          break;
        case 'blush':
        default:
          this.drawSoftBlush(ctx, alpha, 56, '210, 12, 24');
          break;
      }

      ctx.restore();
    }

    this.texture.needsUpdate = true;
  }

  private drawSoftBlush(
    ctx: CanvasRenderingContext2D,
    alpha: number,
    r: number,
    rgb: string
  ): void {
    const g = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
    g.addColorStop(0, `rgba(${rgb}, ${alpha * 0.7})`);
    g.addColorStop(0.6, `rgba(${rgb}, ${alpha * 0.35})`);
    g.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawHandprint(ctx: CanvasRenderingContext2D, alpha: number, s: number): void {
    // Soft red aura behind handprint
    this.drawSoftBlush(ctx, alpha * 0.75, s * 1.45, '200, 10, 22');

    ctx.fillStyle = `rgba(182, 8, 22, ${alpha * 0.62})`;
    // Palm
    ctx.beginPath();
    ctx.ellipse(0, s * 0.24, s * 0.42, s * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();

    // 4 fingers
    const fingers = [
      { x: -0.34, y: -0.22, len: 0.48, rot: -0.22 },
      { x: -0.12, y: -0.34, len: 0.56, rot: -0.07 },
      { x: 0.12, y: -0.33, len: 0.55, rot: 0.06 },
      { x: 0.34, y: -0.2, len: 0.44, rot: 0.22 },
    ];
    for (const f of fingers) {
      ctx.save();
      ctx.translate(f.x * s, f.y * s);
      ctx.rotate(f.rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.1, s * f.len * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Thumb
    ctx.save();
    ctx.translate(-0.48 * s, 0.22 * s);
    ctx.rotate(-0.75);
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.11, s * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawSlipperMark(ctx: CanvasRenderingContext2D, alpha: number, s: number): void {
    this.drawSoftBlush(ctx, alpha * 0.7, s * 1.4, '205, 14, 28');
    ctx.strokeStyle = `rgba(165, 8, 22, ${alpha * 0.65})`;
    ctx.lineWidth = 3;

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.42, s * 0.82, 0, 0, Math.PI * 2);
    ctx.clip();

    // Classic criss-cross EVA slipper sole tread pattern
    for (let x = -s; x <= s; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x - s, -s);
      ctx.lineTo(x + s, s);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x + s, -s);
      ctx.lineTo(x - s, s);
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = `rgba(170, 10, 20, ${alpha * 0.55})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.42, s * 0.82, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  private drawPanRing(ctx: CanvasRenderingContext2D, alpha: number, s: number): void {
    this.drawSoftBlush(ctx, alpha * 0.8, s * 1.35, '195, 12, 18');
    ctx.strokeStyle = `rgba(55, 18, 12, ${alpha * 0.55})`;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.72, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 220, 80, ${alpha * 0.45})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.88, 0, Math.PI * 2);
    ctx.stroke();
  }

  private drawFrostPatch(ctx: CanvasRenderingContext2D, alpha: number, s: number): void {
    const g = ctx.createRadialGradient(0, 0, s * 0.1, 0, 0, s * 1.25);
    g.addColorStop(0, `rgba(195, 245, 255, ${alpha * 0.8})`);
    g.addColorStop(0.55, `rgba(95, 205, 255, ${alpha * 0.52})`);
    g.addColorStop(1, 'rgba(95, 205, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, s * 1.25, 0, Math.PI * 2);
    ctx.fill();

    // Snowflake cross
    ctx.strokeStyle = `rgba(240, 252, 255, ${alpha * 0.75})`;
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * s * 0.7, Math.sin(a) * s * 0.7);
      ctx.stroke();
    }
  }

  private drawKeycapGrid(ctx: CanvasRenderingContext2D, alpha: number, s: number): void {
    this.drawSoftBlush(ctx, alpha * 0.65, s * 1.35, '200, 15, 25');
    ctx.strokeStyle = `rgba(150, 8, 20, ${alpha * 0.6})`;
    ctx.lineWidth = 2.5;
    const cell = s * 0.28;
    for (let row = -1; row <= 1; row++) {
      for (let col = -2; col <= 2; col++) {
        ctx.strokeRect(
          col * cell * 1.15 - cell * 0.45,
          row * cell * 1.15 - cell * 0.45,
          cell * 0.9,
          cell * 0.9
        );
      }
    }
  }

  private drawComicStarMark(ctx: CanvasRenderingContext2D, alpha: number, s: number): void {
    this.drawSoftBlush(ctx, alpha * 0.85, s * 1.3, '220, 18, 30');
    ctx.strokeStyle = `rgba(255, 235, 95, ${alpha * 0.75})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    const spikes = 8;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? s * 0.82 : s * 0.36;
      const a = (i * Math.PI) / spikes;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  }
}
