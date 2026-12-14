import * as THREE from 'three';
import { CHARACTER_CONFIGS, CharacterId, MemeCharacter } from './character';
import { PropConfig, PropController, PropId } from './props';
import {
  createCarpetTexture,
  createPlushBumpTexture,
  createSheetTexture,
} from './textures';
import { VfxManager } from './vfx';
import { SoundEngine } from './audio';

export interface HudSnapshot {
  score: number;
  hits: number;
  combo: number;
  maxCombo: number;
  heat: number; // 0..1
  isFever: boolean;
  feverRemaining: number; // 0..1
  chargeRatio: number; // 0..1
  activeProp: PropId;
  activeCharacter: CharacterId;
  orbitMode: boolean;
  muted: boolean;
  bgmEnabled: boolean;
}

export interface HitPopupEvent {
  screenX: number;
  screenY: number;
  onomatopoeia: string;
  memeLine?: string;
  scoreDelta: number;
  isCrit: boolean;
  accentColor: string;
}

export class SpankGameEngine {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;

  private readonly character: MemeCharacter;
  private readonly propCtrl: PropController;
  private readonly vfx: VfxManager;
  public readonly audio: SoundEngine;

  // Camera spherical orbit state — Image-2 diagonal perspective with higher elevation so flecked grey carpet fills the top backdrop!
  private readonly defaultCamSpherical = {
    azimuth: -0.22,
    elevation: 0.48,
    distance: 6.0,
  };
  private camTargetSpherical = { ...this.defaultCamSpherical };
  private camCurrentSpherical = { ...this.defaultCamSpherical };
  private readonly lookAtPoint = new THREE.Vector3(0, 1.0, 0.04);
  private isPortrait = false;
  private portraitDistScale = 1.0;

  private orbitMode = false;
  private isOrbitDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pointerNdc = new THREE.Vector2(0, 0);
  private pointerClient = new THREE.Vector2(0, 0);
  // Multi-touch tracking for 2-finger pinch zoom & orbit on mobile portrait
  private activePointers = new Map<number, { x: number; y: number }>();
  private lastPinchDist = 0;
  private lastPinchMid = { x: 0, y: 0 };

  // Charging & strike input state
  private isCharging = false;
  private chargeStartTime = 0;
  private chargeRatio = 0;
  private lastHitRay: {
    point: THREE.Vector3;
    normal: THREE.Vector3;
    uv?: THREE.Vector2;
  } | null = null;

  // Gameplay stats
  private score = 0;
  private hits = 0;
  private combo = 0;
  private maxCombo = 0;
  private comboTimer = 0;
  private heat = 0;
  private isFever = false;
  private feverTimer = 0;
  private readonly feverDuration = 8.0;

  // Juice & feedback
  private hitstopTimer = 0;
  private shakeIntensity = 0;
  private camZoomPunch = 0;
  private steamAccum = 0;
  private lastMemeSpeechTime = 0;

  private readonly raycaster = new THREE.Raycaster();
  private readonly isMobileDevice: boolean;
  private resizeObserver: ResizeObserver | null = null;
  private rafId = 0;
  private lastTime = 0;

  public onHudUpdate?: (snap: HudSnapshot) => void;
  public onHitPopup?: (ev: HitPopupEvent) => void;
  public onFeverChange?: (active: boolean) => void;

  constructor(container: HTMLElement) {
    this.container = container;
    this.audio = new SoundEngine();
    this.isMobileDevice =
      /Android|iPhone|iPad|iPod|Mobile|MicroMessenger/i.test(navigator.userAgent) ||
      window.innerWidth <= 820;

    // Mobile-safe WebGLRenderer initialization with graceful fallback if MSAA fails on low-end GPUs
    const initW = container.clientWidth || window.innerWidth || 390;
    const initH = container.clientHeight || window.innerHeight || 844;
    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'default',
      });
    } catch {
      this.renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: false,
        powerPreference: 'default',
      });
    }
    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, this.isMobileDevice ? 1.5 : 2)
    );
    this.renderer.setSize(initW, initH);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = this.isMobileDevice
      ? THREE.PCFShadowMap
      : THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    container.appendChild(this.renderer.domElement);

    // Prevent silent black screen on mobile tab backgrounding / WebGL context loss
    this.renderer.domElement.addEventListener('webglcontextlost', (ev) => {
      ev.preventDefault();
    });

    // Scene & cozy bright bedroom daylight background matching meme photo
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#c8cacd');
    this.scene.fog = new THREE.Fog('#c8cacd', 16, 36);

    this.camera = new THREE.PerspectiveCamera(45, initW / Math.max(1, initH), 0.1, 60);

    // Lighting rig: warm natural bedroom sunlight + soft sky bounce + rim highlight for plush fleece!
    this.setupLighting();

    // Environment: flecked grey carpet + draped white bedsheet matching the meme image!
    const plushBumpTex = createPlushBumpTexture(this.isMobileDevice ? 256 : 512);
    this.buildEnvironment();

    // Centerpiece 3D meme character!
    this.character = new MemeCharacter(plushBumpTex, this.isMobileDevice);
    this.scene.add(this.character.group);

    // 3D selectable prop rig & 3D particle VFX
    this.propCtrl = new PropController();
    this.scene.add(this.propCtrl.root);

    this.vfx = new VfxManager();
    this.scene.add(this.vfx.group);

    // Apply portrait/landscape responsive framing immediately & observe mobile viewport layout changes
    this.updateViewportMetrics();
    this.updateCameraTransform(0, 0);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.updateViewportMetrics());
      this.resizeObserver.observe(container);
    }
    requestAnimationFrame(() => this.updateViewportMetrics());
    window.setTimeout(() => this.updateViewportMetrics(), 250);

    this.bindEvents();
    this.lastTime = performance.now();
    this.emitHud();
    this.loop(this.lastTime);
  }

  private setupLighting(): void {
    // Soft studio lighting: warm bright daylight + soft bounce so drop shadow stays cozy and orange fleece stays super vibrant!
    const hemi = new THREE.HemisphereLight(0xfffaf6, 0xb8bec7, 1.55);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff5ea, 1.38);
    keyLight.position.set(2.4, 6.2, 4.4);
    keyLight.castShadow = true;
    const shadowRes = this.isMobileDevice ? 1024 : 2048;
    keyLight.shadow.mapSize.set(shadowRes, shadowRes);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    const d = 3.6;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.radius = 6;
    this.scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xfff0e2, 0.85);
    fillLight.position.set(-4.0, 2.8, 3.4);
    this.scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xf2f7ff, 0.55);
    rimLight.position.set(0.5, 3.2, -4.5);
    this.scene.add(rimLight);
  }

  private buildEnvironment(): void {
    // 1. Wide flecked light-grey carpet floor so carpet fills the entire top background behind the head!
    const carpetTex = createCarpetTexture(512);
    carpetTex.repeat.set(16, 16);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 60),
      new THREE.MeshStandardMaterial({
        map: carpetTex,
        roughness: 0.96,
        metalness: 0.0,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.06;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // 2. Draped crisp white bedsheet/duvet under the supine plushie (elongated along Z for Naiwa body!)
    const sheetTex = createSheetTexture(512);
    const sheetGeo = new THREE.PlaneGeometry(5.6, 6.4, 48, 48);
    sheetGeo.rotateX(-Math.PI / 2);

    const pos = sheetGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const distCenter = Math.hypot(x * 0.82, z * 0.72);
      const edgeFade = THREE.MathUtils.smoothstep(2.85 - distCenter, 0, 1.35);
      const folds =
        Math.sin(x * 2.1 + z * 1.4) * 0.028 +
        Math.cos(x * 3.8 - z * 2.6) * 0.016;
      const weightDent = -Math.exp(-distCenter * distCenter * 0.48) * 0.05;
      const y = edgeFade * (0.09 + folds + weightDent) - 0.055;
      pos.setY(i, y);
    }
    sheetGeo.computeVertexNormals();

    const sheet = new THREE.Mesh(
      sheetGeo,
      new THREE.MeshStandardMaterial({
        map: sheetTex,
        color: 0xf8f7f4,
        roughness: 0.88,
        metalness: 0.0,
      })
    );
    sheet.position.set(-0.55, 0.0, 0.12);
    sheet.rotation.y = 0.14;
    sheet.receiveShadow = true;
    this.scene.add(sheet);
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleResize);
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
    dom.addEventListener('wheel', this.handleWheel, { passive: false });
    dom.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.resizeObserver?.disconnect();
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleResize);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
    this.renderer.dispose();
  }

  private updateViewportMetrics(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    if (w === 0 || h === 0) return;

    const aspect = w / h;
    this.isPortrait = aspect < 0.92;

    const targetFov = this.isPortrait ? 48 : 43;
    if (this.camera.fov !== targetFov) {
      this.camera.fov = targetFov;
    }
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();

    if (this.isPortrait) {
      // Comfortable ~70% width framing for the diagonal Image-2 view on portrait phones!
      const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(targetFov * 0.5));
      const idealDist = 1.75 / (tanHalfFov * Math.max(aspect, 0.38));
      this.portraitDistScale = THREE.MathUtils.clamp(
        idealDist / this.defaultCamSpherical.distance,
        1.0,
        2.15
      );
      this.lookAtPoint.set(0, 0.96, 0.06);
    } else {
      this.portraitDistScale = 1.0;
      this.lookAtPoint.set(0, 1.06, 0.06);
    }

    this.propCtrl.setPortraitMode(this.isPortrait);
    this.renderer.setSize(w, h);
  }

  private handleResize = (): void => {
    this.updateViewportMetrics();
  };

  private updatePointerCoords(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerClient.set(e.clientX - rect.left, e.clientY - rect.top);
    this.pointerNdc.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
  }

  private raycastButt(): {
    point: THREE.Vector3;
    normal: THREE.Vector3;
    uv?: THREE.Vector2;
    directButtHit: boolean;
  } | null {
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    // 1. Direct precise hit on the giant orange butt mesh
    const buttHits = this.raycaster.intersectObject(this.character.buttMesh, false);
    if (buttHits.length > 0) {
      const hit = buttHits[0];
      const worldNormal = hit.face
        ? hit.face.normal
            .clone()
            .transformDirection(this.character.buttMesh.matrixWorld)
            .normalize()
        : new THREE.Vector3(0, 0.1, 1);
      return {
        point: hit.point.clone(),
        normal: worldNormal,
        uv: hit.uv ? hit.uv.clone() : undefined,
        directButtHit: true,
      };
    }

    // 2. Fallback: if user clicked head/back, snap gracefully to front center butt face
    const charHits = this.raycaster.intersectObject(this.character.group, true);
    if (charHits.length > 0) {
      const centerFront = new THREE.Vector3(0, 0.85, 1.48);
      return {
        point: centerFront,
        normal: new THREE.Vector3(0, 0.14, 1).normalize(),
        uv: new THREE.Vector2(0.5, 0.57),
        directButtHit: false,
      };
    }

    return null;
  }

  private handlePointerMove = (e: PointerEvent): void => {
    this.updatePointerCoords(e);

    // Update active pointer tracking for 2-finger pinch & orbit on touchscreens
    if (this.activePointers.has(e.pointerId)) {
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (this.activePointers.size >= 2) {
      const pts = Array.from(this.activePointers.values());
      const dx = pts[0].x - pts[1].x;
      const dy = pts[0].y - pts[1].y;
      const dist = Math.hypot(dx, dy);
      const mid = { x: (pts[0].x + pts[1].x) * 0.5, y: (pts[0].y + pts[1].y) * 0.5 };

      if (this.lastPinchDist > 0) {
        const deltaDist = dist - this.lastPinchDist;
        this.camTargetSpherical.distance = THREE.MathUtils.clamp(
          this.camTargetSpherical.distance - deltaDist * 0.014,
          4.0,
          11.5
        );
        const mdx = mid.x - this.lastPinchMid.x;
        const mdy = mid.y - this.lastPinchMid.y;
        this.camTargetSpherical.azimuth -= mdx * 0.009;
        this.camTargetSpherical.elevation = THREE.MathUtils.clamp(
          this.camTargetSpherical.elevation + mdy * 0.007,
          0.08,
          1.28
        );
      }
      this.lastPinchDist = dist;
      this.lastPinchMid = mid;
      return;
    }

    if (this.isOrbitDragging) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;

      this.camTargetSpherical.azimuth -= dx * 0.0085;
      this.camTargetSpherical.elevation = THREE.MathUtils.clamp(
        this.camTargetSpherical.elevation + dy * 0.007,
        0.08,
        1.28
      );
      return;
    }

    // Eye tracking toward cursor/prop!
    this.character.setLookTarget(this.pointerNdc.x * 1.15, this.pointerNdc.y * 1.15);

    const hit = this.raycastButt();
    if (hit) {
      this.lastHitRay = hit;
      this.propCtrl.setAim(hit.point, hit.normal);
      this.renderer.domElement.style.cursor = this.orbitMode ? 'grab' : 'pointer';
    } else {
      // Hover prop softly in front of butt following pointer
      const fallback = new THREE.Vector3(
        THREE.MathUtils.clamp(this.pointerNdc.x * 1.1, -1.0, 1.0),
        THREE.MathUtils.clamp(1.0 + this.pointerNdc.y * 0.7, 0.4, 1.7),
        1.5
      );
      this.propCtrl.setAim(fallback, new THREE.Vector3(0, 0.08, 1));
      this.renderer.domElement.style.cursor = this.orbitMode ? 'grab' : 'default';
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.audio.unlockAndStartBgm();
    this.updatePointerCoords(e);
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Second finger down -> switch cleanly to 2-finger pinch/orbit without firing an unintended slap!
    if (this.activePointers.size >= 2) {
      this.isCharging = false;
      this.chargeRatio = 0;
      this.propCtrl.setCharge(0, false);
      const pts = Array.from(this.activePointers.values());
      this.lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      this.lastPinchMid = {
        x: (pts[0].x + pts[1].x) * 0.5,
        y: (pts[0].y + pts[1].y) * 0.5,
      };
      this.emitHud();
      return;
    }

    // Right-click / middle-click OR Orbit Mode toggles camera rotation!
    if (e.button === 2 || e.button === 1 || this.orbitMode) {
      this.isOrbitDragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.renderer.domElement.style.cursor = 'grabbing';
      return;
    }

    if (e.button !== 0) return;

    const hit = this.raycastButt();
    if (!hit) return;

    this.lastHitRay = hit;
    this.propCtrl.setAim(hit.point, hit.normal);
    this.isCharging = true;
    this.chargeStartTime = performance.now();
    this.chargeRatio = 0;
    this.propCtrl.setCharge(0, true);
  };

  private handlePointerUp = (e: PointerEvent): void => {
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size < 2) {
      this.lastPinchDist = 0;
    }

    if (this.isOrbitDragging) {
      this.isOrbitDragging = false;
      this.renderer.domElement.style.cursor = this.orbitMode ? 'grab' : 'default';
      return;
    }

    if (!this.isCharging) return;
    this.isCharging = false;

    const heldMs = performance.now() - this.chargeStartTime;
    // Quick tap (<180ms) => instant crisp slap (power 1.0); holding >220ms charges up to 2.25x SUPER CRIT!
    const chargeNorm = heldMs < 180 ? 0 : THREE.MathUtils.clamp((heldMs - 180) / 850, 0, 1);
    const isCrit = chargeNorm >= 0.42;
    const power = 1.0 + chargeNorm * 1.25;

    this.chargeRatio = 0;
    this.propCtrl.setCharge(0, false);

    // Refresh target under release cursor if still over character, otherwise use last hit spot
    this.updatePointerCoords(e);
    const hit = this.raycastButt() ?? this.lastHitRay;
    if (!hit) return;

    this.executeSpank(hit.point, hit.normal, hit.uv, power, isCrit);

    // On touch devices, gently park the prop slightly to the right after a tap so it never hides the starburst logo
    if (e.pointerType === 'touch') {
      this.propCtrl.setAim(new THREE.Vector3(0.4, 0.86, 1.48), new THREE.Vector3(0.15, 0.12, 1));
    }
  };

  private handleWheel = (e: WheelEvent): void => {
    e.preventDefault();
    this.camTargetSpherical.distance = THREE.MathUtils.clamp(
      this.camTargetSpherical.distance + e.deltaY * 0.0032,
      4.0,
      11.5
    );
  };

  private executeSpank(
    point: THREE.Vector3,
    normal: THREE.Vector3,
    uv: THREE.Vector2 | undefined,
    power: number,
    isCrit: boolean
  ): void {
    const cfg: PropConfig = this.propCtrl.getActiveConfig();

    this.propCtrl.triggerSwing(point, normal, power, () => {
      // === EXACT IMPACT FRAME ===
      this.hits += 1;
      this.combo += 1;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      this.comboTimer = 2.6;

      // Update Heat & trigger 红温过载 (Fever Mode) at 100%!
      const prevFever = this.isFever;
      if (cfg.heatGain > 0) {
        if (!this.isFever) {
          this.heat = Math.min(1, this.heat + cfg.heatGain * power);
          if (this.heat >= 1) {
            this.isFever = true;
            this.feverTimer = this.feverDuration;
            this.audio.setFeverMode(true);
            this.audio.playFeverStart();
            this.onFeverChange?.(true);
          }
        } else {
          // Extend fever slightly on hits!
          this.feverTimer = Math.min(this.feverDuration, this.feverTimer + 0.14);
        }
      } else {
        // Frozen fish cools down the butt!
        this.heat = Math.max(0, this.heat + cfg.heatGain * power);
        if (this.isFever && this.heat < 0.45) {
          this.isFever = false;
          this.feverTimer = 0;
          this.audio.setFeverMode(false);
          this.onFeverChange?.(false);
        }
      }

      const comboMult = 1 + Math.min(4, Math.floor(this.combo / 5) * 0.25);
      const feverMult = this.isFever ? 2 : 1;
      const critMult = isCrit ? 2.2 : 1;
      const scoreDelta = Math.round(cfg.baseScore * comboMult * feverMult * critMult);
      this.score += scoreDelta;

      // 1. Deform squishy butt, wobble head/glasses, paint hit mark, trigger expression!
      const effectiveReaction =
        isCrit && cfg.id !== 'duster' && cfg.id !== 'fish'
          ? 'dizzy'
          : this.isFever && !prevFever
          ? 'overheat'
          : cfg.reaction;

      this.character.applySpank({
        worldPoint: point,
        worldNormal: normal,
        uv,
        power: power * (this.isFever ? 1.18 : 1.0),
        dentDepth: cfg.dentDepth,
        dentRadius: cfg.dentRadius,
        jiggleImpulse: cfg.jiggleImpulse,
        markStyle: cfg.markStyle,
        reaction: effectiveReaction,
      });

      // 2. 3D Particle VFX & impact shockwave ring!
      this.vfx.spawnImpact(point, normal, cfg.vfxStyle, power, isCrit);

      // 3. Procedural Web Audio foley + character reaction sound + mobile haptic tap!
      this.audio.playPropHit(cfg.id, power, isCrit);
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(isCrit ? [22, 16, 34] : 14);
      }

      // 4. Camera shake, zoom punch, and fighting-game hitstop on charged crits!
      this.shakeIntensity = Math.min(
        0.32,
        this.shakeIntensity + cfg.cameraShake * power * (isCrit ? 1.55 : 1.0)
      );
      this.camZoomPunch = Math.min(0.42, this.camZoomPunch + (isCrit ? 0.28 : 0.08));
      if (isCrit) {
        this.hitstopTimer = 0.048;
      }

      // 5. Project 3D hit point to 2D screen coordinates for crisp comic popups!
      const proj = point.clone().project(this.camera);
      const rect = this.renderer.domElement.getBoundingClientRect();
      const sx = ((proj.x + 1) * 0.5) * rect.width;
      const sy = ((-proj.y + 1) * 0.5) * rect.height;

      const onomatopoeia =
        cfg.onomatopoeia[Math.floor(Math.random() * cfg.onomatopoeia.length)];
      const now = performance.now();
      let memeLine: string | undefined;
      if (isCrit || now - this.lastMemeSpeechTime > 1500) {
        this.lastMemeSpeechTime = now;
        memeLine = cfg.memeLines[Math.floor(Math.random() * cfg.memeLines.length)];
      }

      this.onHitPopup?.({
        screenX: sx,
        screenY: sy,
        onomatopoeia: isCrit ? `暴击! ${onomatopoeia}` : onomatopoeia,
        memeLine,
        scoreDelta,
        isCrit,
        accentColor: cfg.accentColor,
      });

      this.emitHud();
    });
  }

  // =========================================================================
  // PUBLIC CONTROLS FOR UI BUTTONS / SHORTCUTS
  // =========================================================================
  public selectProp(id: PropId): void {
    this.audio.unlockAndStartBgm();
    this.propCtrl.setProp(id);
    this.audio.playUiPop(580);
    this.emitHud();
  }

  public selectCharacter(id: CharacterId): void {
    this.audio.unlockAndStartBgm();
    if (this.character.getCharacterId() === id) return;
    this.character.setCharacter(id);
    this.audio.playUiPop(id === 'altman' ? 660 : 540);
    this.emitHud();
  }

  public toggleCharacter(): CharacterId {
    const cur = this.character.getCharacterId();
    const idx = CHARACTER_CONFIGS.findIndex((c) => c.id === cur);
    const next = CHARACTER_CONFIGS[(idx + 1) % CHARACTER_CONFIGS.length].id;
    this.selectCharacter(next);
    return next;
  }

  public toggleOrbitMode(): void {
    this.orbitMode = !this.orbitMode;
    this.propCtrl.setVisible(!this.orbitMode);
    this.isCharging = false;
    this.chargeRatio = 0;
    this.propCtrl.setCharge(0, false);
    this.renderer.domElement.style.cursor = this.orbitMode ? 'grab' : 'default';
    this.audio.playUiPop(this.orbitMode ? 440 : 660);
    this.emitHud();
  }

  public setCameraPreset(preset: 'meme' | 'side' | 'closeup'): void {
    if (preset === 'meme') {
      this.camTargetSpherical = { ...this.defaultCamSpherical };
    } else if (preset === 'side') {
      this.camTargetSpherical = { azimuth: 1.05, elevation: 0.34, distance: 6.2 };
    } else if (preset === 'closeup') {
      this.camTargetSpherical = { azimuth: -0.15, elevation: 0.3, distance: 4.4 };
    }
    this.audio.playUiPop(520);
  }

  public toggleMute(): void {
    this.audio.setMuted(!this.audio.muted);
    if (!this.audio.muted) {
      this.audio.playUiPop(620);
    }
    this.emitHud();
  }

  public toggleBgm(): void {
    this.audio.setBgmEnabled(!this.audio.bgmEnabled);
    if (!this.audio.muted) {
      this.audio.playUiPop(this.audio.bgmEnabled ? 680 : 420);
    }
    this.emitHud();
  }

  public coolDownAndResetMarks(): void {
    this.heat = 0;
    if (this.isFever) {
      this.isFever = false;
      this.feverTimer = 0;
      this.audio.setFeverMode(false);
      this.onFeverChange?.(false);
    }
    this.character.clearMarks();
    this.audio.playUiPop(760);
    this.emitHud();
  }

  public getTunerState() {
    return {
      wholeX: Number(this.character.wholeBasePos.x.toFixed(2)),
      wholeY: Number(this.character.wholeBasePos.y.toFixed(2)),
      wholeZ: Number(this.character.wholeBasePos.z.toFixed(2)),
      wholeRotX: Number(this.character.wholeBaseRot.x.toFixed(2)),
      wholeRotY: Number(this.character.wholeBaseRot.y.toFixed(2)),
      wholeRotZ: Number(this.character.wholeBaseRot.z.toFixed(2)),
      wholeScale: Number(this.character.wholeBaseScale.toFixed(2)),
      bodyY: Number(this.character.bodyBasePos.y.toFixed(2)),
      bodyZ: Number(this.character.bodyBasePos.z.toFixed(2)),
      bodyRotX: Number(this.character.bodyBaseRotX.toFixed(2)),
      headX: Number(this.character.headBasePos.x.toFixed(2)),
      headY: Number(this.character.headBasePos.y.toFixed(2)),
      headZ: Number(this.character.headBasePos.z.toFixed(2)),
      headRotX: Number(this.character.headBaseRot.x.toFixed(2)),
      headRotY: Number(this.character.headBaseRot.y.toFixed(2)),
      headRotZ: Number(this.character.headBaseRot.z.toFixed(2)),
      headScale: Number(this.character.headBaseScale.toFixed(2)),
      camAz: Number(this.camTargetSpherical.azimuth.toFixed(2)),
      camEl: Number(this.camTargetSpherical.elevation.toFixed(2)),
      camDist: Number(this.camTargetSpherical.distance.toFixed(2)),
      lookY: Number(this.lookAtPoint.y.toFixed(2)),
    };
  }

  public applyTunerState(patch: Partial<ReturnType<SpankGameEngine['getTunerState']>>): void {
    if (patch.wholeX !== undefined) this.character.wholeBasePos.x = patch.wholeX;
    if (patch.wholeY !== undefined) this.character.wholeBasePos.y = patch.wholeY;
    if (patch.wholeZ !== undefined) this.character.wholeBasePos.z = patch.wholeZ;
    if (patch.wholeRotX !== undefined) this.character.wholeBaseRot.x = patch.wholeRotX;
    if (patch.wholeRotY !== undefined) this.character.wholeBaseRot.y = patch.wholeRotY;
    if (patch.wholeRotZ !== undefined) this.character.wholeBaseRot.z = patch.wholeRotZ;
    if (patch.wholeScale !== undefined) this.character.wholeBaseScale = patch.wholeScale;
    if (patch.bodyY !== undefined) this.character.bodyBasePos.y = patch.bodyY;
    if (patch.bodyZ !== undefined) this.character.bodyBasePos.z = patch.bodyZ;
    if (patch.bodyRotX !== undefined) this.character.bodyBaseRotX = patch.bodyRotX;
    if (patch.headX !== undefined) this.character.headBasePos.x = patch.headX;
    if (patch.headY !== undefined) this.character.headBasePos.y = patch.headY;
    if (patch.headZ !== undefined) this.character.headBasePos.z = patch.headZ;
    if (patch.headRotX !== undefined) this.character.headBaseRot.x = patch.headRotX;
    if (patch.headRotY !== undefined) this.character.headBaseRot.y = patch.headRotY;
    if (patch.headRotZ !== undefined) this.character.headBaseRot.z = patch.headRotZ;
    if (patch.headScale !== undefined) this.character.headBaseScale = patch.headScale;
    if (patch.camAz !== undefined) {
      this.camTargetSpherical.azimuth = patch.camAz;
      this.defaultCamSpherical.azimuth = patch.camAz;
    }
    if (patch.camEl !== undefined) {
      this.camTargetSpherical.elevation = patch.camEl;
      this.defaultCamSpherical.elevation = patch.camEl;
    }
    if (patch.camDist !== undefined) {
      this.camTargetSpherical.distance = patch.camDist;
      this.defaultCamSpherical.distance = patch.camDist;
    }
    if (patch.lookY !== undefined) {
      this.lookAtPoint.y = patch.lookY;
    }
  }

  public triggerDemoSpank(): void {
    const center = new THREE.Vector3(
      (Math.random() - 0.5) * 0.55,
      0.85 + (Math.random() - 0.5) * 0.25,
      1.48
    );
    const normal = new THREE.Vector3(center.x * 0.35, 0.14, 1).normalize();
    const uv = new THREE.Vector2(0.5 + center.x * 0.1, 0.57 + (center.y - 0.85) * 0.22);
    this.executeSpank(center, normal, uv, 1.15, false);
  }

  private emitHud(): void {
    this.onHudUpdate?.({
      score: this.score,
      hits: this.hits,
      combo: this.combo,
      maxCombo: this.maxCombo,
      heat: this.heat,
      isFever: this.isFever,
      feverRemaining: this.isFever ? this.feverTimer / this.feverDuration : 0,
      chargeRatio: this.chargeRatio,
      activeProp: this.propCtrl.getActiveConfig().id,
      activeCharacter: this.character.getCharacterId(),
      orbitMode: this.orbitMode,
      muted: this.audio.muted,
      bgmEnabled: this.audio.bgmEnabled,
    });
  }

  private updateCameraTransform(dt: number, shake: number): void {
    const damp = dt > 0 ? Math.min(1, dt * 8) : 1;
    this.camCurrentSpherical.azimuth = THREE.MathUtils.lerp(
      this.camCurrentSpherical.azimuth,
      this.camTargetSpherical.azimuth,
      damp
    );
    this.camCurrentSpherical.elevation = THREE.MathUtils.lerp(
      this.camCurrentSpherical.elevation,
      this.camTargetSpherical.elevation,
      damp
    );
    this.camCurrentSpherical.distance = THREE.MathUtils.lerp(
      this.camCurrentSpherical.distance,
      this.camTargetSpherical.distance,
      damp
    );

    // Subtle interactive mouse parallax on desktop (muted slightly on portrait touch so framing stays rock-solid)
    const parallaxScale = this.isOrbitDragging ? 0 : this.isPortrait ? 0.025 : 0.075;
    const parallaxAz = this.pointerNdc.x * parallaxScale;
    const parallaxEl = this.pointerNdc.y * (parallaxScale * 0.6);

    const az = this.camCurrentSpherical.azimuth + parallaxAz;
    const el = THREE.MathUtils.clamp(
      this.camCurrentSpherical.elevation + parallaxEl,
      0.06,
      1.35
    );
    const dist = Math.max(
      2.6,
      this.camCurrentSpherical.distance * this.portraitDistScale - this.camZoomPunch
    );

    const cx = this.lookAtPoint.x + dist * Math.cos(el) * Math.sin(az);
    const cy = this.lookAtPoint.y + dist * Math.sin(el);
    const cz = this.lookAtPoint.z + dist * Math.cos(el) * Math.cos(az);

    const shakeX = (Math.random() - 0.5) * shake;
    const shakeY = (Math.random() - 0.5) * shake;

    this.camera.position.set(cx + shakeX, cy + shakeY, cz);
    this.camera.lookAt(
      this.lookAtPoint.x + shakeX * 0.3,
      this.lookAtPoint.y + shakeY * 0.3,
      this.lookAtPoint.z
    );
  }

  private loop = (now: number): void => {
    this.rafId = requestAnimationFrame(this.loop);
    const rawDt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    // Micro hitstop freeze-frame for punchy critical smashes!
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= rawDt;
      this.updateCameraTransform(rawDt, this.shakeIntensity * 1.4);
      this.renderer.render(this.scene, this.camera);
      return;
    }

    // Live charge progress update
    if (this.isCharging) {
      const heldMs = now - this.chargeStartTime;
      const newCharge = heldMs < 180 ? 0 : THREE.MathUtils.clamp((heldMs - 180) / 850, 0, 1);
      if (Math.abs(newCharge - this.chargeRatio) > 0.01) {
        this.chargeRatio = newCharge;
        this.propCtrl.setCharge(this.chargeRatio, true);
        this.emitHud();
      }
    }

    // Combo decay
    let hudDirty = false;
    if (this.combo > 0) {
      this.comboTimer -= rawDt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        hudDirty = true;
      }
    }

    // Heat cooling & Fever timer
    if (this.isFever) {
      this.feverTimer -= rawDt;
      this.heat = 0.85 + Math.sin(now * 0.012) * 0.15;
      if (this.feverTimer <= 0) {
        this.isFever = false;
        this.feverTimer = 0;
        this.heat = 0.25;
        this.audio.setFeverMode(false);
        this.onFeverChange?.(false);
      }
      hudDirty = true;
    } else if (this.heat > 0) {
      this.heat = Math.max(0, this.heat - rawDt * 0.032);
      hudDirty = true;
    }

    // Steam clouds rising from head & butt when very hot or in Fever mode!
    if (this.heat > 0.62 || this.isFever) {
      this.steamAccum += rawDt * (this.isFever ? 11 : 4.5);
      while (this.steamAccum >= 1) {
        this.steamAccum -= 1;
        this.vfx.spawnSteam(this.character.getHeadSteamWorldPosition());
        if (this.isFever) {
          this.vfx.spawnSteam(new THREE.Vector3(0, 1.35, 1.25));
        }
      }
    }

    // Decay camera shake & zoom punch smoothly
    this.shakeIntensity = Math.max(0, this.shakeIntensity - rawDt * 0.85);
    this.camZoomPunch = THREE.MathUtils.lerp(this.camZoomPunch, 0, Math.min(1, rawDt * 12));

    this.character.update(rawDt, this.heat, this.isFever, this.chargeRatio);
    this.propCtrl.update(rawDt);
    this.vfx.update(rawDt);
    this.updateCameraTransform(rawDt, this.shakeIntensity);

    if (hudDirty) {
      this.emitHud();
    }

    this.renderer.render(this.scene, this.camera);
  };
}
