import * as THREE from 'three';
import { CharacterId, DynamicButtTexture, HitMarkStyle } from './textures';

export type { CharacterId };

export interface CharacterConfig {
  id: CharacterId;
  name: string;
  shortName: string;
  accentColor: string;
  skinHex: string;
  switchLine: string;
  feverLine: string;
}

export const CHARACTER_CONFIGS: CharacterConfig[] = [
  {
    id: 'claude',
    name: '克劳德',
    shortName: '橙肥',
    accentColor: '#ff5c1a',
    skinHex: '#ff5a10',
    switchLine: '🟠 克劳德已就位！',
    feverLine: '🔥 红温过载！429 Too Many Slaps!',
  },
  {
    id: 'altman',
    name: '奥肥曼',
    shortName: '奥肥曼',
    accentColor: '#1d8a52',
    skinHex: '#1d7845',
    switchLine: '🟢 奥肥曼登场！这不代表我介意…',
    feverLine: '🔥 算力过载！GPU 已冒烟！',
  },
];

export function getCharacterConfig(id: CharacterId): CharacterConfig {
  return CHARACTER_CONFIGS.find((c) => c.id === id) ?? CHARACTER_CONFIGS[0];
}

export type FaceExpression =
  | 'happy'
  | 'surprised'
  | 'wince'
  | 'dizzy'
  | 'tickled'
  | 'frozen'
  | 'overheat';

interface ImpactWave {
  localPoint: THREE.Vector3;
  localNormal: THREE.Vector3;
  strength: number;
  radius: number;
  age: number;
}

/**
 * Smooth rounded-rectangle eyeglass frame for the character's dark nerd glasses.
 */
function createRoundedRectFrame(
  width: number,
  height: number,
  radius: number,
  thickness: number,
  depth: number
): THREE.ExtrudeGeometry {
  const makeRoundedRect = (w: number, h: number, r: number): THREE.Shape => {
    const s = new THREE.Shape();
    const hw = w / 2;
    const hh = h / 2;
    const cr = Math.min(r, hw, hh);
    s.moveTo(-hw + cr, -hh);
    s.lineTo(hw - cr, -hh);
    s.quadraticCurveTo(hw, -hh, hw, -hh + cr);
    s.lineTo(hw, hh - cr);
    s.quadraticCurveTo(hw, hh, hw - cr, hh);
    s.lineTo(-hw + cr, hh);
    s.quadraticCurveTo(-hw, hh, -hw, hh - cr);
    s.lineTo(-hw, -hh + cr);
    s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
    return s;
  };

  const outer = makeRoundedRect(width, height, radius);
  const inner = makeRoundedRect(
    width - thickness * 2,
    height - thickness * 2,
    Math.max(0.01, radius - thickness * 0.7)
  );
  outer.holes.push(inner);

  const geo = new THREE.ExtrudeGeometry(outer, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.006,
    bevelSegments: 3,
    curveSegments: 16,
  });
  geo.center();
  return geo;
}

/**
 * Sculpted Pixar chubby-cheeked head silhouette for 奥肥曼 (Sam Altman):
 * - Clean slightly taller forehead/cranium
 * - Plump rounded lower cheeks & cozy chubby jaw/chin
 */
function createAltmanHeadGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.49, 44, 34);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const nx = v.x / 0.49;
    const ny = v.y / 0.49;
    const nz = v.z / 0.49;

    // Taller cranium/forehead, slightly narrower upper temples
    let sx = 0.99;
    let sy = 1.08;
    let sz = 0.98;

    // Slight temple narrowing above eyes so ears & forehead read cleanly
    if (ny > 0.15) {
      const topT = Math.min(1, (ny - 0.15) / 0.85);
      sx -= topT * 0.06;
    }

    let x = v.x * sx;
    let y = v.y * sy;
    let z = v.z * sz;

    // Adorable plump Pixar cheeks on lower-front sides
    const cheekZone =
      Math.exp(-Math.pow((ny + 0.22) / 0.38, 2)) *
      Math.exp(-Math.pow((Math.abs(nx) - 0.62) / 0.42, 2)) *
      THREE.MathUtils.smoothstep(nz, -0.35, 0.35);
    x += Math.sign(nx) * cheekZone * 0.085;
    z += cheekZone * 0.045;
    y -= cheekZone * 0.025;

    // Soft full rounded chin & chubby lower jaw
    if (ny < -0.25) {
      const jawT = Math.min(1, (-ny - 0.25) / 0.75);
      x *= 1 + jawT * 0.11;
      z += jawT * 0.025 * Math.max(0, nz);
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Smooth, soft, plush curly hair tuft (high-segment smooth shading — ZERO rocky low-poly facets!).
 */
function createFluffyCurlGeometry(radius: number, seedOffset: number): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, 16, 12);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n1 = Math.sin(v.x * 20 + seedOffset) * Math.cos(v.y * 18 - seedOffset);
    const bump = 1 + n1 * 0.09;
    pos.setXYZ(i, v.x * bump * 1.1, v.y * bump * 0.92, v.z * bump * 1.04);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Clean, single-piece unified plush meme character (head + ONE continuous unbroken body!):
 * - ONE smooth, elongated, monotonic pear/egg plush body lying along Z (no waist pinch, no multi-segment lumps!)
 * - Cream-white belly integrated seamlessly flush into the exact same body surface (no glued-on second dome!)
 * - Plump round front butt with crisp white 12-spoke starburst logo + real-time squishy jiggle physics
 * - Adorable peeking orange head with soft fluffy curls, dark nerd glasses & 7 dynamic expressions
 */
export class MemeCharacter {
  public readonly group = new THREE.Group();
  public readonly buttMesh: THREE.Mesh;
  public readonly buttTexture: DynamicButtTexture;

  private readonly buttGeo: THREE.BufferGeometry;
  private readonly restPositions: Float32Array;
  private readonly buttMaterial: THREE.MeshStandardMaterial;
  private readonly skinMaterial: THREE.MeshStandardMaterial;
  private characterId: CharacterId = 'claude';

  private readonly headPivot = new THREE.Group();
  private readonly claudeHeadMesh: THREE.Mesh;
  private readonly altmanHeadMesh: THREE.Mesh;
  private readonly hairGroup = new THREE.Group();
  private readonly claudeHairGroup = new THREE.Group();
  private readonly altmanHairGroup = new THREE.Group();
  private readonly claudeNoseMesh: THREE.Mesh;
  private readonly altmanNoseGroup = new THREE.Group();
  private readonly glassesGroup = new THREE.Group();
  private readonly earsGroup = new THREE.Group();
  private readonly altmanEyelidsGroup = new THREE.Group();
  private readonly dizzyHaloGroup = new THREE.Group();
  private readonly irisMaterial: THREE.MeshStandardMaterial;

  // Animated facial pieces
  private readonly leftPupil = new THREE.Group();
  private readonly rightPupil = new THREE.Group();
  private readonly normalEyesGroup = new THREE.Group();
  private readonly winceEyesGroup = new THREE.Group();
  private readonly dizzyEyesGroup = new THREE.Group();
  private readonly tickleEyesGroup = new THREE.Group();
  private readonly tearsGroup = new THREE.Group();
  private readonly leftSpiral = new THREE.Group();
  private readonly rightSpiral = new THREE.Group();

  private readonly leftBrow: THREE.Mesh;
  private readonly rightBrow: THREE.Mesh;

  private readonly happyMouthGroup = new THREE.Group();
  private readonly gaspMouthMesh: THREE.Mesh;
  private readonly winceMouthMesh: THREE.Mesh;
  private readonly dizzyMouthGroup = new THREE.Group();

  private readonly leftBlushMat: THREE.MeshBasicMaterial;
  private readonly rightBlushMat: THREE.MeshBasicMaterial;

  // Soft-body jiggle spring state
  private jigglePos = new THREE.Vector3();
  private jiggleVel = new THREE.Vector3();
  private squashVal = 0;
  private squashVel = 0;
  private twistVal = 0;
  private twistVel = 0;

  private headBounce = 0;
  private headBounceVel = 0;
  private headTilt = 0;
  private headTiltVel = 0;
  private glassesTilt = 0;
  private glassesTiltVel = 0;
  private shiverTime = 0;

  private impactWaves: ImpactWave[] = [];
  private expression: FaceExpression = 'happy';
  private expressionTimer = 0;
  private elapsed = 0;
  private lookTarget = new THREE.Vector2(0, 0);
  private currentLook = new THREE.Vector2(0, 0);
  private currentHeat = 0;
  private isFever = false;
  private needsNormalUpdate = false;

  public wholeBasePos = new THREE.Vector3(0, 0, 0);
  public wholeBaseRot = new THREE.Euler(-0.45, -0.02, 0);
  public wholeBaseScale = 1.0;
  public headBasePos = new THREE.Vector3(0, 1.92, -1.18);
  public headBaseRot = new THREE.Euler(-0.36, -0.04, 0.0);
  public headBaseScale = 1.0;
  public bodyBasePos = new THREE.Vector3(0, 1.1, 0.05);
  public bodyBaseRotX = 0.5;

  constructor(
    plushBumpTex: THREE.CanvasTexture,
    isMobile = false,
    initialCharacter: CharacterId = 'claude'
  ) {
    this.characterId = initialCharacter;
    const initCfg = getCharacterConfig(initialCharacter);
    this.buttTexture = new DynamicButtTexture(isMobile ? 768 : 1024, initialCharacter);

    // Rich vibrant plush skin material (MeshStandardMaterial for 100% iOS/Android/WeChat WebGL compatibility!)
    this.skinMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color(initCfg.skinHex),
      roughness: 0.88,
      metalness: 0.0,
      bumpMap: plushBumpTex,
      bumpScale: 0.02,
    });
    const skinMat = this.skinMaterial;

    // =========================================================================
    // 1. ONE SINGLE UNIFIED SMOOTH PLUMP PEAR PLUSH BODY!
    // Soft plush U-cradle contour around the white belly flanks (NO arms/legs — 100% ONE smooth mesh!)
    // =========================================================================
    const rawSphere = new THREE.SphereGeometry(
      1.0,
      96,
      68,
      -Math.PI / 2,
      Math.PI * 2,
      0,
      Math.PI
    );

    const posAttr = rawSphere.attributes.position as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    for (let i = 0; i < posAttr.count; i++) {
      v.fromBufferAttribute(posAttr, i);
      const nx = v.x;
      const ny = v.y;
      const nz = v.z; // -1 = head/chest end, +1 = big plump front butt end

      const t = (nz + 1) * 0.5;

      // Plump cozy elongated oval/pear body (~2.76 units front-to-back, wide & plush!)
      const z = nz * 1.38;
      const rx = 0.68 + 0.56 * Math.pow(t, 0.68);
      const ry = 0.52 + 0.44 * Math.pow(t, 0.68);

      let x = nx * rx;
      let y = ny * ry;

      // Subtle, soft plush U-cradle fullness along the left & right flanks around the white belly
      // (so orange plush gently rises & hugs BOTH sides of the white belly like Image 2, while staying 100% ONE seamless piece!)
      if (ny > 0.15) {
        const flankZone =
          Math.exp(-Math.pow((Math.abs(nx) - 0.72) / 0.28, 2)) *
          Math.exp(-Math.pow((nz + 0.08) / 0.62, 2));
        y += flankZone * ny * 0.11;
        x *= 1 + flankZone * 0.04;
      }

      // Soft cozy underside settling onto the white bedsheet
      if (ny < -0.56) {
        const flatT = (-ny - 0.56) / 0.44;
        y += flatT * flatT * 0.15;
        x *= 1 + flatT * 0.03;
      }

      posAttr.setXYZ(i, x, y, z);
    }

    rawSphere.computeVertexNormals();
    this.buttGeo = rawSphere;
    this.restPositions = new Float32Array(posAttr.array.length);
    this.restPositions.set(posAttr.array as Float32Array);

    this.buttMaterial = new THREE.MeshStandardMaterial({
      map: this.buttTexture.texture,
      roughness: 0.89,
      metalness: 0.0,
      bumpMap: plushBumpTex,
      bumpScale: 0.022,
    });

    this.buttMesh = new THREE.Mesh(this.buttGeo, this.buttMaterial);
    this.buttMesh.position.copy(this.bodyBasePos);
    this.buttMesh.rotation.x = this.bodyBaseRotX;
    this.buttMesh.castShadow = true;
    this.buttMesh.receiveShadow = true;
    this.buttMesh.name = 'spank-butt';
    this.group.add(this.buttMesh);

    // =========================================================================
    // 2. HEAD ATTACHED DIRECTLY AT THE OUTERMOST TAPERED END OF THE BODY!
    // =========================================================================
    this.headPivot.position.copy(this.headBasePos);
    this.headPivot.rotation.copy(this.headBaseRot);
    this.headPivot.scale.setScalar(this.headBaseScale);
    this.group.add(this.headPivot);

    // --- CHARACTER-SPECIFIC HEAD SILHOUETTES ---
    const headGeo = new THREE.SphereGeometry(0.49, 40, 32);
    headGeo.scale(1.08, 0.98, 0.96);
    this.claudeHeadMesh = new THREE.Mesh(headGeo, skinMat);
    this.claudeHeadMesh.position.set(0, 0.18, 0);
    this.claudeHeadMesh.castShadow = true;
    this.claudeHeadMesh.receiveShadow = true;
    this.claudeHeadMesh.visible = initialCharacter === 'claude';
    this.headPivot.add(this.claudeHeadMesh);

    const altmanHeadGeo = createAltmanHeadGeometry();
    this.altmanHeadMesh = new THREE.Mesh(altmanHeadGeo, skinMat);
    this.altmanHeadMesh.position.set(0, 0.19, 0);
    this.altmanHeadMesh.castShadow = true;
    this.altmanHeadMesh.receiveShadow = true;
    this.altmanHeadMesh.visible = initialCharacter === 'altman';
    this.headPivot.add(this.altmanHeadMesh);

    // --- SCULPTED CUP-SHAPED GREEN EARS (visible on 奥肥曼) ---
    const earOuterGeo = new THREE.SphereGeometry(0.115, 18, 14);
    earOuterGeo.scale(0.62, 1.05, 0.72);
    const earInnerMat = new THREE.MeshStandardMaterial({
      color: 0x104c2a,
      roughness: 0.92,
      metalness: 0.0,
    });
    const earInnerGeo = new THREE.SphereGeometry(0.068, 14, 10);
    earInnerGeo.scale(0.45, 0.85, 0.42);

    const buildEar = (side: -1 | 1) => {
      const g = new THREE.Group();
      const outer = new THREE.Mesh(earOuterGeo, skinMat);
      outer.castShadow = true;
      const inner = new THREE.Mesh(earInnerGeo, earInnerMat);
      inner.position.set(side * 0.015, -0.005, 0.045);
      g.add(outer, inner);
      g.position.set(side * 0.49, 0.145, 0.03);
      g.rotation.z = -side * 0.1;
      g.rotation.y = side * 0.18;
      return g;
    };
    this.earsGroup.add(buildEar(-1), buildEar(1));
    this.earsGroup.visible = initialCharacter === 'altman';
    this.headPivot.add(this.earsGroup);

    // --- HAIR (Claude messy curls vs Altman swept-up wavy Pixar quiff) ---
    this.hairGroup.position.set(0, 0.21, -0.02);
    this.headPivot.add(this.hairGroup);
    this.hairGroup.add(this.claudeHairGroup, this.altmanHairGroup);
    this.buildFluffyCurlyHair(plushBumpTex);
    this.buildAltmanWavyHair(plushBumpTex);
    this.claudeHairGroup.visible = initialCharacter === 'claude';
    this.altmanHairGroup.visible = initialCharacter === 'altman';

    // --- CHARACTER-SPECIFIC NOSES ---
    const noseGeo = new THREE.SphereGeometry(0.06, 16, 14);
    noseGeo.scale(1.24, 0.88, 0.92);
    this.claudeNoseMesh = new THREE.Mesh(noseGeo, skinMat);
    this.claudeNoseMesh.position.set(0, 0.165, 0.44);
    this.claudeNoseMesh.visible = initialCharacter === 'claude';
    this.headPivot.add(this.claudeNoseMesh);

    // Plump Pixar button nose + cute rounded nostril wings for 奥肥曼
    const altNoseTipGeo = new THREE.SphereGeometry(0.088, 20, 16);
    altNoseTipGeo.scale(1.22, 0.88, 1.02);
    const altNoseTip = new THREE.Mesh(altNoseTipGeo, skinMat);
    const nostrilWingGeo = new THREE.SphereGeometry(0.044, 14, 12);
    nostrilWingGeo.scale(1.15, 0.8, 0.9);
    const lWing = new THREE.Mesh(nostrilWingGeo, skinMat);
    lWing.position.set(-0.068, -0.02, -0.022);
    const rWing = new THREE.Mesh(nostrilWingGeo, skinMat);
    rWing.position.set(0.068, -0.02, -0.022);
    this.altmanNoseGroup.add(altNoseTip, lWing, rWing);
    this.altmanNoseGroup.position.set(0, 0.155, 0.452);
    this.altmanNoseGroup.visible = initialCharacter === 'altman';
    this.headPivot.add(this.altmanNoseGroup);

    // --- ROSY CHEEK BLUSHES ---
    const blushGeo = new THREE.CircleGeometry(0.088, 20);
    this.leftBlushMat = new THREE.MeshBasicMaterial({
      color: 0xff2848,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
    });
    this.rightBlushMat = this.leftBlushMat.clone();
    const leftBlush = new THREE.Mesh(blushGeo, this.leftBlushMat);
    leftBlush.position.set(-0.26, 0.105, 0.39);
    leftBlush.rotation.y = -0.5;
    const rightBlush = new THREE.Mesh(blushGeo, this.rightBlushMat);
    rightBlush.position.set(0.26, 0.105, 0.39);
    rightBlush.rotation.y = 0.5;
    this.headPivot.add(leftBlush, rightBlush);

    // --- SOFT EXPRESSIVE EYEBROWS ---
    const browMat = new THREE.MeshStandardMaterial({
      color: 0x3b2214,
      roughness: 0.9,
    });
    const browGeo = new THREE.CapsuleGeometry(0.023, 0.135, 6, 12);
    browGeo.rotateZ(Math.PI / 2);
    this.leftBrow = new THREE.Mesh(browGeo, browMat);
    this.leftBrow.position.set(-0.155, 0.375, 0.43);
    this.leftBrow.rotation.z = 0.18;
    this.rightBrow = new THREE.Mesh(browGeo, browMat);
    this.rightBrow.position.set(0.155, 0.375, 0.43);
    this.rightBrow.rotation.z = -0.18;
    this.headPivot.add(this.leftBrow, this.rightBrow);

    // --- EYES ---
    this.irisMaterial = new THREE.MeshStandardMaterial({
      color: initialCharacter === 'altman' ? 0x4b2912 : 0x1d1614,
      roughness: 0.14,
    });
    this.buildEyes(skinMat);

    // --- SOFT ROUNDED DARK-ESPRESSO GLASSES (Claude signature; hidden on 奥肥曼) ---
    this.glassesGroup.position.set(0, 0.24, 0.445);
    this.glassesGroup.visible = initialCharacter === 'claude';
    this.headPivot.add(this.glassesGroup);
    this.buildGlasses();

    // --- MOUTH VARIANTS ---
    this.gaspMouthMesh = this.buildMouths();

    const winceCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.14, -0.02, 0),
      new THREE.Vector3(-0.07, 0.025, 0.01),
      new THREE.Vector3(0, -0.02, 0.015),
      new THREE.Vector3(0.07, 0.025, 0.01),
      new THREE.Vector3(0.14, -0.02, 0),
    ]);
    const winceGeo = new THREE.TubeGeometry(winceCurve, 20, 0.02, 10, false);
    this.winceMouthMesh = new THREE.Mesh(
      winceGeo,
      new THREE.MeshStandardMaterial({ color: 0x3a140d, roughness: 0.7 })
    );
    this.winceMouthMesh.position.set(0, 0.025, 0.44);
    this.winceMouthMesh.visible = false;
    this.headPivot.add(this.winceMouthMesh);

    // --- ORBITING GOLDEN DIZZY STARS HALO ---
    this.dizzyHaloGroup.position.set(0, 0.78, -0.04);
    this.dizzyHaloGroup.visible = false;
    this.headPivot.add(this.dizzyHaloGroup);
    this.buildDizzyHalo();

    this.group.position.copy(this.wholeBasePos);
    this.group.rotation.copy(this.wholeBaseRot);
    this.group.scale.setScalar(this.wholeBaseScale);

    this.setExpression('happy', 0);
  }

  private buildFluffyCurlyHair(plushBumpTex: THREE.CanvasTexture): void {
    const hairShades = [0x3b2214, 0x4c2d19, 0x5c3720, 0x2f1a0e, 0x674026];
    const hairMats = hairShades.map(
      (c) =>
        new THREE.MeshStandardMaterial({
          color: c,
          roughness: 0.9,
          metalness: 0.0,
          bumpMap: plushBumpTex,
          bumpScale: 0.02,
        })
    );

    const hairCapGeo = new THREE.SphereGeometry(0.465, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.6);
    const hairCap = new THREE.Mesh(hairCapGeo, hairMats[3]);
    hairCap.position.set(0, 0.05, -0.04);
    hairCap.rotation.x = -0.35;
    this.claudeHairGroup.add(hairCap);

    // Neater, tighter fluffy curls hugging the head silhouette closely like Image 2 (not an oversized mushroom afro!)
    const curlGeos = [0, 1, 2, 3, 4].map((k) =>
      createFluffyCurlGeometry(0.066 + (k % 3) * 0.011, k * 2.17)
    );

    const wispCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.032, 0, 0),
      new THREE.Vector3(-0.012, 0.036, 0.02),
      new THREE.Vector3(0.028, 0.028, 0.01),
      new THREE.Vector3(0.036, -0.016, -0.012),
    ]);
    const wispGeo = new THREE.TubeGeometry(wispCurve, 12, 0.018, 7, false);

    let seed = 31415;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 168; i++) {
      const u = rand();
      const v = rand();
      const phi = u * Math.PI * 2;
      const theta = Math.acos(1 - v * 1.4);

      const nx = Math.sin(theta) * Math.sin(phi);
      const ny = Math.cos(theta);
      const nz = Math.sin(theta) * Math.cos(phi);

      if (nz > 0.24 && ny < 0.54 && Math.abs(nx) < 0.8) {
        continue;
      }

      const mat = hairMats[i % hairMats.length];
      const useWisp = i % 6 === 0 && ny > 0.15;
      const geo = useWisp ? wispGeo : curlGeos[i % curlGeos.length];
      const mesh = new THREE.Mesh(geo, mat);

      const radius = 0.445 + rand() * 0.062;
      mesh.position.set(
        nx * radius * 1.1,
        ny * radius * 1.02 + 0.045,
        nz * radius * 0.96 - 0.03
      );
      mesh.rotation.set(rand() * Math.PI * 2, rand() * Math.PI * 2, rand() * Math.PI * 2);
      const s = useWisp ? 0.85 + rand() * 0.45 : 0.72 + rand() * 0.48;
      mesh.scale.setScalar(s);
      mesh.castShadow = true;
      this.claudeHairGroup.add(mesh);
    }

    const bangSpots: [number, number, number, number][] = [
      [-0.42, 0.15, 0.2, 0.9],
      [-0.36, 0.26, 0.25, 0.95],
      [-0.25, 0.36, 0.3, 0.98],
      [-0.13, 0.41, 0.33, 1.0],
      [0.0, 0.43, 0.34, 1.02],
      [0.13, 0.41, 0.33, 0.98],
      [0.25, 0.36, 0.3, 0.98],
      [0.36, 0.25, 0.25, 0.95],
      [0.42, 0.14, 0.2, 0.9],
      [-0.44, 0.04, 0.13, 0.85],
      [0.44, 0.04, 0.13, 0.85],
    ];
    bangSpots.forEach(([x, y, z, s], idx) => {
      const puff = new THREE.Mesh(curlGeos[idx % curlGeos.length], hairMats[idx % hairMats.length]);
      puff.position.set(x, y, z);
      puff.rotation.set(rand() * 3, rand() * 3, rand() * 3);
      puff.scale.setScalar(s);
      puff.castShadow = true;
      this.claudeHairGroup.add(puff);
    });
  }

  /**
   * Sculpted Pixar swept-up wavy brown short hair for 奥肥曼 (Sam Altman):
   * - 100% SOLID closed plush hair volume hugging the cranium (ZERO open tube ends, ZERO gaps!)
   * - Clean exposed forehead above the eyebrows
   * - Tapered neat sides above the green ears
   * - Lush smooth wavy brushed-up quiff silhouette matching Image 1 & 2!
   */
  private buildAltmanWavyHair(plushBumpTex: THREE.CanvasTexture): void {
    const baseHairMat = new THREE.MeshStandardMaterial({
      color: 0x462916,
      roughness: 0.88,
      metalness: 0.0,
      bumpMap: plushBumpTex,
      bumpScale: 0.022,
    });
    const highlightHairMat = new THREE.MeshStandardMaterial({
      color: 0x57341d,
      roughness: 0.86,
      metalness: 0.0,
      bumpMap: plushBumpTex,
      bumpScale: 0.02,
    });
    const darkHairMat = new THREE.MeshStandardMaterial({
      color: 0x392011,
      roughness: 0.9,
      metalness: 0.0,
      bumpMap: plushBumpTex,
      bumpScale: 0.022,
    });

    // 1. ONE SOLID, SEAMLESS sculpted wavy hair volume wrapping the top, temples & back
    // (Closed sphere deformed into a high-forehead Pixar quiff so light can NEVER leak through!)
    const volGeo = new THREE.SphereGeometry(0.515, 48, 36);
    const pos = volGeo.attributes.position as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const nx = v.x / 0.515;
      const ny = v.y / 0.515;
      const nz = v.z / 0.515;

      // Tuck the front-face region INSIDE the green head so the forehead, face & ears emerge cleanly
      // Hairline sits high on the forehead (ny ~ 0.42 at center, dipping gently at the temples)
      const hairlineY = 0.42 - 0.24 * Math.pow(Math.min(1, Math.abs(nx) / 0.85), 2);
      const inFaceMask =
        THREE.MathUtils.smoothstep(nz, -0.05, 0.28) *
        (1 - THREE.MathUtils.smoothstep(ny, hairlineY - 0.14, hairlineY + 0.1));

      // Also tuck cleanly around the ear zones so both green ears pop out unobstructed
      const earZone =
        Math.exp(-Math.pow((Math.abs(nx) - 0.92) / 0.24, 2)) *
        Math.exp(-Math.pow((ny + 0.12) / 0.28, 2)) *
        Math.exp(-Math.pow((nz - 0.04) / 0.34, 2));

      const tuck = Math.min(1, inFaceMask + earZone * 0.85);

      // Lush swept-up Pixar pompadour crown volume on top (higher in front-top, sweeping back)
      const topQuiff =
        THREE.MathUtils.smoothstep(ny, 0.32, 0.88) *
        THREE.MathUtils.smoothstep(nz, -0.45, 0.55) *
        (1 - Math.abs(nx) * 0.32);

      // Smooth organic wavy hair ridges flowing up & back (zero faceted spikes!)
      const wave =
        Math.sin(nx * 14.0 + nz * 5.0) * 0.018 +
        Math.cos(nx * 9.0 - ny * 11.0 + nz * 6.0) * 0.014;

      const radialScale = 1.0 - tuck * 0.22 + topQuiff * 0.14 + (1 - tuck) * wave;

      let x = v.x * radialScale * 1.02;
      let y = v.y * radialScale * 1.08 + topQuiff * 0.05;
      let z = v.z * radialScale * 1.02 - 0.025;

      // Slight charming rightward sweep on the very top quiff like Image 1
      x += topQuiff * 0.032;

      pos.setXYZ(i, x, y, z);
    }
    volGeo.computeVertexNormals();
    const hairVolume = new THREE.Mesh(volGeo, baseHairMat);
    hairVolume.position.set(0, 0.015, 0);
    hairVolume.castShadow = true;
    hairVolume.receiveShadow = true;
    this.altmanHairGroup.add(hairVolume);

    // 2. Soft, closed, rounded plush wave-cushions along the top quiff & hairline for rich 3D Pixar curls
    const cushionGeo = new THREE.SphereGeometry(0.095, 20, 16);
    const quiffCushions: {
      pos: [number, number, number];
      scale: [number, number, number];
      rot: [number, number, number];
      mat: THREE.MeshStandardMaterial;
    }[] = [
      // Front-top swept wavy hairline locks (nested flush into hairVolume, zero gaps!)
      { pos: [-0.31, 0.36, 0.22], scale: [1.15, 0.85, 1.05], rot: [0.2, -0.4, 0.3], mat: darkHairMat },
      { pos: [-0.21, 0.44, 0.25], scale: [1.25, 0.92, 1.1], rot: [0.15, -0.2, 0.18], mat: highlightHairMat },
      { pos: [-0.09, 0.48, 0.26], scale: [1.32, 0.98, 1.15], rot: [0.1, -0.08, 0.08], mat: baseHairMat },
      { pos: [0.05, 0.49, 0.25], scale: [1.35, 1.0, 1.15], rot: [0.1, 0.06, -0.06], mat: highlightHairMat },
      { pos: [0.18, 0.46, 0.23], scale: [1.25, 0.94, 1.1], rot: [0.15, 0.2, -0.16], mat: baseHairMat },
      { pos: [0.30, 0.38, 0.19], scale: [1.15, 0.86, 1.05], rot: [0.2, 0.38, -0.28], mat: darkHairMat },
      // Second crown wave layer
      { pos: [-0.18, 0.54, 0.06], scale: [1.35, 0.92, 1.25], rot: [-0.15, -0.15, 0.12], mat: baseHairMat },
      { pos: [0.0, 0.57, 0.04], scale: [1.45, 0.96, 1.3], rot: [-0.18, 0.0, 0.0], mat: highlightHairMat },
      { pos: [0.19, 0.54, 0.05], scale: [1.35, 0.92, 1.25], rot: [-0.15, 0.15, -0.12], mat: baseHairMat },
      // Neat tapered upper-temple waves hugging above the ears
      { pos: [-0.41, 0.24, 0.08], scale: [0.85, 0.95, 1.25], rot: [0.1, -0.2, 0.15], mat: darkHairMat },
      { pos: [0.41, 0.24, 0.08], scale: [0.85, 0.95, 1.25], rot: [0.1, 0.2, -0.15], mat: darkHairMat },
      // Soft back-crown waves
      { pos: [-0.16, 0.48, -0.22], scale: [1.35, 0.95, 1.2], rot: [-0.35, -0.2, 0.1], mat: darkHairMat },
      { pos: [0.04, 0.50, -0.24], scale: [1.4, 0.95, 1.2], rot: [-0.38, 0.05, 0.0], mat: baseHairMat },
      { pos: [0.20, 0.46, -0.20], scale: [1.3, 0.92, 1.15], rot: [-0.32, 0.2, -0.1], mat: darkHairMat },
    ];

    for (const c of quiffCushions) {
      const m = new THREE.Mesh(cushionGeo, c.mat);
      m.position.set(c.pos[0], c.pos[1], c.pos[2]);
      m.scale.set(c.scale[0], c.scale[1], c.scale[2]);
      m.rotation.set(c.rot[0], c.rot[1], c.rot[2]);
      m.castShadow = true;
      this.altmanHairGroup.add(m);
    }
  }

  private buildGlasses(): void {
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x362a24,
      roughness: 0.38,
      metalness: 0.14,
    });
    // Mobile-safe translucent glass (NO transmission renderTarget pass — avoids iOS Safari / WeChat blank WebGL bug!)
    const lensMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.12,
      metalness: 0.05,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });

    // Larger, softer rounded frames with sleek rim thickness matching Image 2!
    const frameGeo = createRoundedRectFrame(0.28, 0.22, 0.088, 0.019, 0.018);

    const leftFrame = new THREE.Mesh(frameGeo, frameMat);
    leftFrame.position.set(-0.158, 0, 0.014);
    leftFrame.rotation.y = -0.15;
    leftFrame.rotation.z = 0.04;

    const rightFrame = new THREE.Mesh(frameGeo, frameMat);
    rightFrame.position.set(0.158, 0, 0.014);
    rightFrame.rotation.y = 0.15;
    rightFrame.rotation.z = -0.04;

    const bridgeGeo = new THREE.CapsuleGeometry(0.011, 0.052, 6, 10);
    bridgeGeo.rotateZ(Math.PI / 2);
    const bridge = new THREE.Mesh(bridgeGeo, frameMat);
    bridge.position.set(0, 0.028, 0.032);

    const templeGeo = new THREE.BoxGeometry(0.015, 0.019, 0.34);
    const leftTemple = new THREE.Mesh(templeGeo, frameMat);
    leftTemple.position.set(-0.305, 0.025, -0.14);
    leftTemple.rotation.y = -0.18;
    const rightTemple = new THREE.Mesh(templeGeo, frameMat);
    rightTemple.position.set(0.305, 0.025, -0.14);
    rightTemple.rotation.y = 0.18;

    const lensGeo = new THREE.PlaneGeometry(0.23, 0.17);
    const leftLens = new THREE.Mesh(lensGeo, lensMat);
    leftLens.position.set(-0.158, 0, 0.018);
    leftLens.rotation.y = -0.15;
    const rightLens = new THREE.Mesh(lensGeo, lensMat);
    rightLens.position.set(0.158, 0, 0.018);
    rightLens.rotation.y = 0.15;

    this.glassesGroup.add(
      leftFrame,
      rightFrame,
      bridge,
      leftTemple,
      rightTemple,
      leftLens,
      rightLens
    );
  }

  private buildEyes(skinMat: THREE.MeshStandardMaterial): void {
    const whiteMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.22,
    });
    const innerPupilMat = new THREE.MeshStandardMaterial({
      color: 0x15100e,
      roughness: 0.1,
    });
    const highlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const darkLineMat = new THREE.MeshStandardMaterial({
      color: 0x261710,
      roughness: 0.7,
    });

    // Big glossy expressive Pixar cartoon eyes!
    const scleraGeo = new THREE.SphereGeometry(0.104, 24, 20);
    scleraGeo.scale(1.06, 1.02, 0.44);

    const buildEyeSide = (side: -1 | 1, pupilGroup: THREE.Group) => {
      const container = new THREE.Group();
      container.position.set(side * 0.155, 0.24, 0.415);
      container.rotation.y = side * 0.16;

      const sclera = new THREE.Mesh(scleraGeo, whiteMat);
      container.add(sclera);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.068, 20, 18), this.irisMaterial);
      iris.scale.set(1.0, 1.0, 0.4);
      iris.position.set(0, 0, 0.032);
      pupilGroup.add(iris);

      const innerPupil = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 14), innerPupilMat);
      innerPupil.scale.set(1.0, 1.0, 0.42);
      innerPupil.position.set(0, 0, 0.044);
      pupilGroup.add(innerPupil);

      const bigDot = new THREE.Mesh(new THREE.CircleGeometry(0.023, 14), highlightMat);
      bigDot.position.set(0.023, 0.024, 0.065);
      const tinyDot = new THREE.Mesh(new THREE.CircleGeometry(0.01, 10), highlightMat);
      tinyDot.position.set(-0.02, -0.02, 0.065);
      pupilGroup.add(bigDot, tinyDot);

      container.add(pupilGroup);
      this.normalEyesGroup.add(container);

      // Subtle high upper-eyelid rim for 奥肥曼 (sits cleanly above the sclera so eyes stay wide & cheerful!)
      const lidCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.088, 0.062, 0.012),
        new THREE.Vector3(0, 0.112, 0.028),
        new THREE.Vector3(0.088, 0.062, 0.012),
      ]);
      const lidGeo = new THREE.TubeGeometry(lidCurve, 14, 0.012, 8, false);
      const lidMesh = new THREE.Mesh(lidGeo, skinMat);
      lidMesh.position.set(side * 0.155, 0.245, 0.415);
      lidMesh.rotation.y = side * 0.16;
      this.altmanEyelidsGroup.add(lidMesh);
    };

    buildEyeSide(-1, this.leftPupil);
    buildEyeSide(1, this.rightPupil);
    this.headPivot.add(this.normalEyesGroup);
    this.altmanEyelidsGroup.visible = this.characterId === 'altman';
    this.headPivot.add(this.altmanEyelidsGroup);

    const buildChevron = (side: -1 | 1) => {
      const g = new THREE.Group();
      const segGeo = new THREE.CapsuleGeometry(0.014, 0.085, 4, 8);
      const topBar = new THREE.Mesh(segGeo, darkLineMat);
      topBar.position.set(0, 0.026, 0);
      topBar.rotation.z = side * 1.15;
      const botBar = new THREE.Mesh(segGeo, darkLineMat);
      botBar.position.set(0, -0.026, 0);
      botBar.rotation.z = -side * 1.15;
      g.add(topBar, botBar);
      g.position.set(side * 0.142, 0.23, 0.43);
      g.rotation.y = side * 0.16;
      return g;
    };
    this.winceEyesGroup.add(buildChevron(-1), buildChevron(1));
    this.winceEyesGroup.visible = false;
    this.headPivot.add(this.winceEyesGroup);

    const buildSpiral = (targetGroup: THREE.Group, side: -1 | 1) => {
      const container = new THREE.Group();
      container.position.set(side * 0.142, 0.23, 0.405);
      container.rotation.y = side * 0.16;

      const bg = new THREE.Mesh(scleraGeo, whiteMat);
      container.add(bg);

      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 28; i++) {
        const t = i / 28;
        const angle = t * Math.PI * 4.5;
        const r = 0.008 + t * 0.062;
        pts.push(new THREE.Vector3(Math.cos(angle) * r, Math.sin(angle) * r, 0.044));
      }
      const spiralCurve = new THREE.CatmullRomCurve3(pts);
      const spiralGeo = new THREE.TubeGeometry(spiralCurve, 34, 0.0085, 6, false);
      const spiralMesh = new THREE.Mesh(spiralGeo, darkLineMat);
      targetGroup.add(spiralMesh);
      container.add(targetGroup);
      return container;
    };
    this.dizzyEyesGroup.add(
      buildSpiral(this.leftSpiral, -1),
      buildSpiral(this.rightSpiral, 1)
    );
    this.dizzyEyesGroup.visible = false;
    this.headPivot.add(this.dizzyEyesGroup);

    const buildHappyArc = (side: -1 | 1) => {
      const arcCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.068, -0.02, 0),
        new THREE.Vector3(0, 0.042, 0.01),
        new THREE.Vector3(0.068, -0.02, 0),
      ]);
      const geo = new THREE.TubeGeometry(arcCurve, 16, 0.015, 8, false);
      const mesh = new THREE.Mesh(geo, darkLineMat);
      mesh.position.set(side * 0.142, 0.23, 0.43);
      mesh.rotation.y = side * 0.16;
      return mesh;
    };
    this.tickleEyesGroup.add(buildHappyArc(-1), buildHappyArc(1));
    this.tickleEyesGroup.visible = false;
    this.headPivot.add(this.tickleEyesGroup);

    const tearMat = new THREE.MeshStandardMaterial({
      color: 0x7be0ff,
      roughness: 0.15,
      metalness: 0.05,
      transparent: true,
      opacity: 0.85,
    });
    const tearGeo = new THREE.SphereGeometry(0.028, 12, 10);
    tearGeo.scale(1.15, 0.72, 0.8);
    const lTear = new THREE.Mesh(tearGeo, tearMat);
    lTear.position.set(-0.205, 0.17, 0.42);
    const rTear = new THREE.Mesh(tearGeo, tearMat);
    rTear.position.set(0.205, 0.17, 0.42);
    this.tearsGroup.add(lTear, rTear);
    this.tearsGroup.visible = false;
    this.headPivot.add(this.tearsGroup);
  }

  private buildMouths(): THREE.Mesh {
    const mouthCavityShape = new THREE.Shape();
    mouthCavityShape.moveTo(-0.165, 0.048);
    mouthCavityShape.quadraticCurveTo(0, 0.015, 0.165, 0.048);
    mouthCavityShape.quadraticCurveTo(0.14, -0.105, 0, -0.115);
    mouthCavityShape.quadraticCurveTo(-0.14, -0.105, -0.165, 0.048);

    const cavityMat = new THREE.MeshStandardMaterial({
      color: 0x3b120c,
      roughness: 0.9,
    });
    const cavityMesh = new THREE.Mesh(new THREE.ShapeGeometry(mouthCavityShape, 18), cavityMat);
    this.happyMouthGroup.add(cavityMesh);

    const teethShape = new THREE.Shape();
    teethShape.moveTo(-0.145, 0.042);
    teethShape.quadraticCurveTo(0, 0.015, 0.145, 0.042);
    teethShape.lineTo(0.132, -0.008);
    teethShape.quadraticCurveTo(0, -0.025, -0.132, -0.008);
    teethShape.closePath();

    const teethMesh = new THREE.Mesh(
      new THREE.ShapeGeometry(teethShape, 14),
      new THREE.MeshStandardMaterial({ color: 0xfbfaf7, roughness: 0.3 })
    );
    teethMesh.position.z = 0.008;
    this.happyMouthGroup.add(teethMesh);

    const tongueGeo = new THREE.SphereGeometry(0.068, 16, 12);
    tongueGeo.scale(1.22, 0.46, 0.12);
    const tongueMesh = new THREE.Mesh(
      tongueGeo,
      new THREE.MeshStandardMaterial({ color: 0xef6c6c, roughness: 0.75 })
    );
    tongueMesh.position.set(0, -0.068, 0.005);
    this.happyMouthGroup.add(tongueMesh);

    // Tilt mouth to follow the exact lower-face sphere curvature so tongue & lips hug flush with zero floating!
    this.happyMouthGroup.position.set(0, 0.052, 0.442);
    this.happyMouthGroup.scale.set(1.12, 1.06, 1.0);
    this.happyMouthGroup.rotation.x = 0.34;
    this.headPivot.add(this.happyMouthGroup);

    const gaspGeo = new THREE.SphereGeometry(0.068, 18, 16);
    gaspGeo.scale(0.92, 1.15, 0.22);
    const gaspMesh = new THREE.Mesh(gaspGeo, cavityMat);
    gaspMesh.position.set(0, 0.036, 0.442);
    gaspMesh.rotation.x = 0.3;
    gaspMesh.visible = false;
    this.headPivot.add(gaspMesh);

    const dCavity = new THREE.Mesh(
      new THREE.SphereGeometry(0.078, 16, 14).scale(1.35, 0.72, 0.24),
      cavityMat
    );
    const flopTongue = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.042, 0.075, 8, 12),
      new THREE.MeshStandardMaterial({ color: 0xff6e7a, roughness: 0.65 })
    );
    flopTongue.position.set(0.055, -0.055, 0.028);
    flopTongue.rotation.set(0.35, 0, 0.38);
    this.dizzyMouthGroup.add(dCavity, flopTongue);
    this.dizzyMouthGroup.position.set(0, 0.038, 0.442);
    this.dizzyMouthGroup.rotation.x = 0.28;
    this.dizzyMouthGroup.visible = false;
    this.headPivot.add(this.dizzyMouthGroup);

    return gaspMesh;
  }

  private buildDizzyHalo(): void {
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.075 : 0.032;
      const a = (i * Math.PI) / 5;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) starShape.moveTo(x, y);
      else starShape.lineTo(x, y);
    }
    starShape.closePath();

    const starGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.018,
      bevelEnabled: true,
      bevelSize: 0.005,
      bevelThickness: 0.005,
      bevelSegments: 2,
    });
    starGeo.center();

    const starMat = new THREE.MeshStandardMaterial({
      color: 0xffd738,
      emissive: 0xff9d00,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.2,
    });

    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI * 2) / 4;
      const star = new THREE.Mesh(starGeo, starMat);
      star.position.set(Math.cos(a) * 0.42, 0, Math.sin(a) * 0.34);
      star.rotation.x = Math.PI / 2;
      this.dizzyHaloGroup.add(star);
    }
  }

  public setLookTarget(nx: number, ny: number): void {
    this.lookTarget.set(
      THREE.MathUtils.clamp(nx, -1, 1),
      THREE.MathUtils.clamp(ny, -1, 1)
    );
  }

  public setExpression(expr: FaceExpression, duration = 0.85): void {
    this.expression = expr;
    this.expressionTimer = duration;

    this.normalEyesGroup.visible =
      expr === 'happy' || expr === 'surprised' || expr === 'overheat' || expr === 'frozen';
    this.altmanEyelidsGroup.visible =
      this.characterId === 'altman' && this.normalEyesGroup.visible;
    this.winceEyesGroup.visible = expr === 'wince';
    this.dizzyEyesGroup.visible = expr === 'dizzy';
    this.tickleEyesGroup.visible = expr === 'tickled';
    this.tearsGroup.visible = expr === 'overheat';
    this.dizzyHaloGroup.visible = expr === 'dizzy';

    this.happyMouthGroup.visible = expr === 'happy' || expr === 'tickled';
    this.gaspMouthMesh.visible = expr === 'surprised' || expr === 'overheat';
    this.winceMouthMesh.visible = expr === 'wince' || expr === 'frozen';
    this.dizzyMouthGroup.visible = expr === 'dizzy';

    const pupilScale = expr === 'surprised' || expr === 'frozen' ? 0.72 : 1.0;
    this.leftPupil.scale.setScalar(pupilScale);
    this.rightPupil.scale.setScalar(pupilScale);
  }

  public applySpank(params: {
    worldPoint: THREE.Vector3;
    worldNormal: THREE.Vector3;
    uv?: THREE.Vector2;
    power: number;
    dentDepth: number;
    dentRadius: number;
    jiggleImpulse: number;
    markStyle: HitMarkStyle;
    reaction: FaceExpression;
    markIntensity?: number;
  }): void {
    const localPoint = this.buttMesh.worldToLocal(params.worldPoint.clone());
    const invQuat = this.buttMesh.getWorldQuaternion(new THREE.Quaternion()).invert();
    const localNormal = params.worldNormal.clone().applyQuaternion(invQuat).normalize();

    this.impactWaves.push({
      localPoint,
      localNormal,
      strength: params.dentDepth * params.power * 0.9,
      radius: params.dentRadius * 0.95,
      age: 0,
    });
    if (this.impactWaves.length > 10) {
      this.impactWaves.shift();
    }

    const imp = params.jiggleImpulse * params.power;
    this.jiggleVel.x -= localNormal.x * imp * 3.8 + (Math.random() - 0.5) * imp * 1.4;
    this.jiggleVel.y -= localNormal.y * imp * 3.2 - imp * 1.2;
    this.jiggleVel.z -= localNormal.z * imp * 4.4;

    this.squashVel += imp * 2.9;
    this.twistVel += localPoint.x * imp * 2.5;

    this.headBounceVel += imp * 3.0;
    this.headTiltVel += (localPoint.x > 0 ? -1 : 1) * imp * 2.5;
    if (params.power > 0.95) {
      this.glassesTiltVel += (Math.random() > 0.5 ? 1 : -1) * imp * 2.4;
    }

    if (params.reaction === 'frozen') {
      this.shiverTime = 1.6;
    }

    if (params.uv) {
      this.buttTexture.addMark(
        params.uv.x,
        params.uv.y,
        params.markStyle,
        (params.markIntensity ?? 1.0) * Math.min(1.4, params.power)
      );
    }

    this.setExpression(
      params.reaction,
      params.reaction === 'dizzy' ? 2.1 : Math.min(1.6, 0.75 + params.power * 0.45)
    );
    this.needsNormalUpdate = true;
  }

  public getCharacterId(): CharacterId {
    return this.characterId;
  }

  public setCharacter(id: CharacterId): void {
    if (this.characterId === id) return;
    this.characterId = id;
    const isAltman = id === 'altman';
    const cfg = getCharacterConfig(id);
    this.skinMaterial.color.set(cfg.skinHex);
    this.irisMaterial.color.setHex(isAltman ? 0x4b2912 : 0x1d1614);

    this.claudeHeadMesh.visible = !isAltman;
    this.altmanHeadMesh.visible = isAltman;
    this.claudeHairGroup.visible = !isAltman;
    this.altmanHairGroup.visible = isAltman;
    this.claudeNoseMesh.visible = !isAltman;
    this.altmanNoseGroup.visible = isAltman;
    this.glassesGroup.visible = !isAltman;
    this.earsGroup.visible = isAltman;
    this.altmanEyelidsGroup.visible = isAltman;

    // Subtle facial proportion tweaks: friendly compact Pixar smile & thicker brows for 奥肥曼
    if (isAltman) {
      this.happyMouthGroup.position.set(0, 0.045, 0.448);
      this.happyMouthGroup.scale.set(0.95, 0.9, 1.0);
      this.leftBrow.scale.set(1.12, 1.24, 1.12);
      this.rightBrow.scale.set(1.12, 1.24, 1.12);
    } else {
      this.happyMouthGroup.position.set(0, 0.052, 0.442);
      this.happyMouthGroup.scale.set(1.12, 1.06, 1.0);
      this.leftBrow.scale.set(1, 1, 1);
      this.rightBrow.scale.set(1, 1, 1);
    }

    this.buttTexture.setCharacter(id);

    // Lively bouncy pop on character swap!
    this.squashVel += 2.2;
    this.headBounceVel += 2.6;
    this.headTiltVel += (Math.random() > 0.5 ? 1 : -1) * 1.4;
    this.setExpression('happy', 0);
    this.needsNormalUpdate = true;
  }

  public clearMarks(): void {
    this.buttTexture.clearMarks();
    this.shiverTime = 0;
    this.setExpression('happy', 0);
  }

  public getHeadSteamWorldPosition(out = new THREE.Vector3()): THREE.Vector3 {
    return out
      .set(this.headBasePos.x, this.headBasePos.y + 0.78, this.headBasePos.z)
      .applyMatrix4(this.group.matrixWorld);
  }

  public update(dt: number, heat: number, isFever: boolean, chargeRatio: number): void {
    const clampedDt = Math.min(dt, 0.04);
    this.elapsed += clampedDt;
    this.currentHeat = heat;
    this.isFever = isFever;

    this.buttTexture.update(clampedDt, heat);

    if (this.expressionTimer > 0) {
      this.expressionTimer -= clampedDt;
      if (this.expressionTimer <= 0) {
        if (isFever) {
          this.setExpression('overheat', 0.5);
        } else if (chargeRatio > 0.25) {
          this.setExpression('surprised', 0.2);
        } else {
          this.setExpression('happy', 0);
        }
      }
    } else if (chargeRatio > 0.25 && this.expression === 'happy') {
      this.setExpression('surprised', 0.18);
    } else if (isFever && this.expression === 'happy') {
      this.setExpression('overheat', 0.4);
    }

    const kBody = 175;
    const dBody = 8.4;

    this.jiggleVel.x += (-kBody * this.jigglePos.x - dBody * this.jiggleVel.x) * clampedDt;
    this.jiggleVel.y += (-kBody * this.jigglePos.y - dBody * this.jiggleVel.y) * clampedDt;
    this.jiggleVel.z += (-kBody * this.jigglePos.z - dBody * this.jiggleVel.z) * clampedDt;
    this.jigglePos.addScaledVector(this.jiggleVel, clampedDt);

    this.squashVel += (-155 * this.squashVal - 7.8 * this.squashVel) * clampedDt;
    this.squashVal += this.squashVel * clampedDt;

    this.twistVel += (-140 * this.twistVal - 7.5 * this.twistVel) * clampedDt;
    this.twistVal += this.twistVel * clampedDt;

    this.headBounceVel += (-120 * this.headBounce - 7.2 * this.headBounceVel) * clampedDt;
    this.headBounce += this.headBounceVel * clampedDt;

    this.headTiltVel += (-110 * this.headTilt - 7.0 * this.headTiltVel) * clampedDt;
    this.headTilt += this.headTiltVel * clampedDt;

    this.glassesTiltVel += (-85 * this.glassesTilt - 5.2 * this.glassesTiltVel) * clampedDt;
    this.glassesTilt += this.glassesTiltVel * clampedDt;

    for (let i = this.impactWaves.length - 1; i >= 0; i--) {
      this.impactWaves[i].age += clampedDt;
      if (this.impactWaves[i].age > 1.85) {
        this.impactWaves.splice(i, 1);
      }
    }

    const breath = Math.sin(this.elapsed * 2.2) * 0.015;
    if (this.shiverTime > 0) {
      this.shiverTime = Math.max(0, this.shiverTime - clampedDt);
    }
    const shiverAmp =
      (this.shiverTime > 0 ? 0.025 : 0) +
      (chargeRatio > 0.3 ? chargeRatio * 0.018 : 0) +
      (isFever ? 0.015 : 0);
    const shiverX = shiverAmp > 0 ? Math.sin(this.elapsed * 58) * shiverAmp : 0;

    // Real-time Vertex Soft-Body Deformation rippling across the entire elongated plush body!
    const energy =
      this.jigglePos.lengthSq() +
      this.squashVal * this.squashVal +
      this.twistVal * this.twistVal +
      this.impactWaves.length;

    if (energy > 0.00004 || this.needsNormalUpdate || breath !== 0) {
      const posAttr = this.buttGeo.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const rest = this.restPositions;
      const count = posAttr.count;

      const sqX = 1 + this.squashVal * 0.14 + breath;
      const sqY = 1 - this.squashVal * 0.11 + breath * 1.1;
      const sqZ = 1 - this.squashVal * 0.15 - breath * 0.4;

      const jx = this.jigglePos.x;
      const jy = this.jigglePos.y;
      const jz = this.jigglePos.z;
      const tw = this.twistVal * 0.13;
      const waves = this.impactWaves;
      const waveCount = waves.length;

      for (let i = 0; i < count; i++) {
        const idx = i * 3;
        const rx = rest[idx];
        const ry = rest[idx + 1];
        const rz = rest[idx + 2];

        const groundWeight = THREE.MathUtils.clamp((ry + 0.68) / 0.56, 0.08, 1.0);

        let x = rx * sqX + jx * groundWeight * 0.14 - ry * tw * groundWeight;
        let y = ry * sqY + jy * groundWeight * 0.13 + rx * tw * 0.38 * groundWeight;
        let z = rz * sqZ + jz * groundWeight * 0.15;

        for (let w = 0; w < waveCount; w++) {
          const wave = waves[w];
          const dx = rx - wave.localPoint.x;
          const dy = ry - wave.localPoint.y;
          const dz = rz - wave.localPoint.z;
          const distSq = dx * dx + dy * dy + dz * dz;
          const radSq = wave.radius * wave.radius;

          if (distSq < radSq * 6.5) {
            const dist = Math.sqrt(distSq);
            const env = Math.exp(-distSq / (2 * radSq)) * Math.exp(-wave.age * 4.4);
            const osc = Math.cos(wave.age * 21.0 - dist * 4.2);
            const disp = -wave.strength * env * osc * groundWeight;
            x += wave.localNormal.x * disp;
            y += wave.localNormal.y * disp;
            z += wave.localNormal.z * disp;
          }
        }

        arr[idx] = x;
        arr[idx + 1] = y;
        arr[idx + 2] = z;
      }

      posAttr.needsUpdate = true;
      this.buttGeo.computeVertexNormals();
      this.needsNormalUpdate = energy > 0.0001;
    }

    // Keep live-tuned whole-character (head + body together) & individual body base transforms synced
    this.group.position.copy(this.wholeBasePos);
    this.group.rotation.copy(this.wholeBaseRot);
    this.group.scale.setScalar(this.wholeBaseScale);
    this.buttMesh.position.copy(this.bodyBasePos);
    this.buttMesh.rotation.x = this.bodyBaseRotX;

    // Head springs & goofy tilt relative to live-tuned headBasePos / headBaseRot / headBaseScale
    const altmanHeadLift = this.characterId === 'altman' ? 0.08 : 0;
    this.headPivot.position.set(
      this.headBasePos.x + shiverX + this.jigglePos.x * 0.05,
      this.headBasePos.y + altmanHeadLift + this.headBounce * 0.09 + breath * 0.6,
      this.headBasePos.z + this.jigglePos.z * 0.05
    );
    this.headPivot.rotation.set(
      this.headBaseRot.x - this.headBounce * 0.24,
      this.headBaseRot.y + this.currentLook.x * 0.14,
      this.headBaseRot.z + THREE.MathUtils.clamp(this.headTilt * 0.26, -0.4, 0.4)
    );
    this.headPivot.scale.setScalar(this.headBaseScale);

    this.hairGroup.position.y = 0.21 + Math.max(-0.04, -this.headBounceVel * 0.012);
    this.hairGroup.rotation.z = -this.headTilt * 0.14;

    this.glassesGroup.rotation.z = THREE.MathUtils.clamp(this.glassesTilt * 0.22, -0.35, 0.35);
    this.glassesGroup.position.y = 0.24 + Math.abs(this.headBounce) * 0.02;

    this.currentLook.lerp(this.lookTarget, Math.min(1, clampedDt * 8));
    const eyeOffX = this.currentLook.x * 0.022;
    const eyeOffY = this.currentLook.y * 0.016;
    this.leftPupil.position.set(eyeOffX, eyeOffY, 0);
    this.rightPupil.position.set(eyeOffX, eyeOffY, 0);

    const browLift =
      this.expression === 'surprised' || this.expression === 'overheat'
        ? 0.032
        : this.expression === 'wince'
        ? -0.022
        : 0;
    const isAltman = this.characterId === 'altman';
    const browBaseY = isAltman ? 0.392 : 0.375;
    const browIdleTilt = isAltman ? 0.04 : 0.18;
    this.leftBrow.position.y = browBaseY + browLift;
    this.rightBrow.position.y = browBaseY + browLift;
    this.leftBrow.rotation.z = this.expression === 'wince' ? -0.22 : browIdleTilt;
    this.rightBrow.rotation.z = this.expression === 'wince' ? 0.22 : -browIdleTilt;

    if (this.dizzyEyesGroup.visible) {
      this.leftSpiral.rotation.z -= clampedDt * 7.5;
      this.rightSpiral.rotation.z += clampedDt * 7.5;
      this.dizzyHaloGroup.rotation.y += clampedDt * 3.4;
      this.dizzyHaloGroup.position.y = 0.78 + Math.sin(this.elapsed * 5) * 0.03;
    }

    if (this.tearsGroup.visible) {
      const pulse = 0.92 + Math.sin(this.elapsed * 14) * 0.18;
      this.tearsGroup.scale.setScalar(pulse);
    }

    const targetBlush = Math.min(
      0.82,
      0.08 +
        heat * 0.65 +
        (this.expression === 'tickled' || this.expression === 'wince' ? 0.35 : 0) +
        (isFever ? 0.3 : 0)
    );
    this.leftBlushMat.opacity = targetBlush;
    this.rightBlushMat.opacity = targetBlush;

    this.buttMaterial.emissive.setHex(isFever ? 0x6b1000 : 0x260500);
    this.buttMaterial.emissiveIntensity = isFever
      ? 0.22 + Math.sin(this.elapsed * 10) * 0.08
      : Math.max(0, (heat - 0.55) * 0.22);
  }
}
