import * as THREE from 'three';
import { FaceExpression } from './character';
import { HitMarkStyle } from './textures';

export type PropId =
  | 'hand'
  | 'slipper'
  | 'pan'
  | 'chicken'
  | 'duster'
  | 'hammer'
  | 'keyboard'
  | 'fish';

export type VfxStyle =
  | 'slap'
  | 'slipper'
  | 'stars'
  | 'feathers'
  | 'hearts'
  | 'comic'
  | 'keycaps'
  | 'ice';

export interface PropConfig {
  id: PropId;
  name: string;
  emoji: string;
  tagline: string;
  keyHint: string;
  baseScore: number;
  heatGain: number; // positive heats up, negative cools down slightly
  dentDepth: number;
  dentRadius: number;
  jiggleImpulse: number;
  cameraShake: number;
  markStyle: HitMarkStyle;
  vfxStyle: VfxStyle;
  reaction: FaceExpression;
  onomatopoeia: string[];
  memeLines: string[];
  accentColor: string;
}

export const PROP_CONFIGS: PropConfig[] = [
  {
    id: 'hand',
    name: '如来神掌',
    emoji: '🖐️',
    tagline: '清脆五指山',
    keyHint: '1',
    baseScore: 100,
    heatGain: 0.065,
    dentDepth: 0.24,
    dentRadius: 0.36,
    jiggleImpulse: 1.05,
    cameraShake: 0.055,
    markStyle: 'handprint',
    vfxStyle: 'slap',
    reaction: 'wince',
    onomatopoeia: ['啪!!', '脆响!', '啪唧!', '好响!'],
    memeLines: ['好痛！！', '轻点打！', '怎么还带掌印的！', '别拍了别拍了！'],
    accentColor: '#ff7043',
  },
  {
    id: 'slipper',
    name: '人字拖',
    emoji: '🩴',
    tagline: '童年阴影暴击',
    keyHint: '2',
    baseScore: 130,
    heatGain: 0.085,
    dentDepth: 0.28,
    dentRadius: 0.38,
    jiggleImpulse: 1.25,
    cameraShake: 0.075,
    markStyle: 'slipper',
    vfxStyle: 'slipper',
    reaction: 'wince',
    onomatopoeia: ['啪叽!', '抽!!', '嗖啪!', '暴击!'],
    memeLines: ['妈我错了！！', '童年DNA动了！', '42码的鞋底印！', '别上拖鞋啊！'],
    accentColor: '#29b6f6',
  },
  {
    id: 'pan',
    name: '平底锅',
    emoji: '🍳',
    tagline: '铁锅炖大臀',
    keyHint: '3',
    baseScore: 180,
    heatGain: 0.11,
    dentDepth: 0.38,
    dentRadius: 0.48,
    jiggleImpulse: 1.65,
    cameraShake: 0.14,
    markStyle: 'ring',
    vfxStyle: 'stars',
    reaction: 'dizzy',
    onomatopoeia: ['咣!!', '铛!!', 'BONK!', '嗡——!'],
    memeLines: ['眼前全是星星...', '平底锅四级甲也没用！', '脑瓜嗡嗡的！', '系统已降智...'],
    accentColor: '#ffca28',
  },
  {
    id: 'chicken',
    name: '尖叫鸡',
    emoji: '🐔',
    tagline: '魔性惨叫攻击',
    keyHint: '4',
    baseScore: 120,
    heatGain: 0.055,
    dentDepth: 0.22,
    dentRadius: 0.34,
    jiggleImpulse: 1.15,
    cameraShake: 0.06,
    markStyle: 'blush',
    vfxStyle: 'feathers',
    reaction: 'surprised',
    onomatopoeia: ['嘎——!!', '惨叫!', '呃啊啊!', '咕嘎!'],
    memeLines: ['耳朵要聋啦！', '比我还吵！！', '这鸡怎么这么魔性！', '别叫了救命！'],
    accentColor: '#ffd54f',
  },
  {
    id: 'duster',
    name: '鸡毛掸子',
    emoji: '🪶',
    tagline: '连击挠痒痒',
    keyHint: '5',
    baseScore: 95,
    heatGain: 0.045,
    dentDepth: 0.14,
    dentRadius: 0.32,
    jiggleImpulse: 0.78,
    cameraShake: 0.025,
    markStyle: 'feathers',
    vfxStyle: 'hearts',
    reaction: 'tickled',
    onomatopoeia: ['刷刷!', '好痒!', '嘻嘻!', '扑棱!'],
    memeLines: ['哈哈哈好痒！', '停停停笑岔气了！', '别挠那里！！', '这个有点舒服？'],
    accentColor: '#ec407a',
  },
  {
    id: 'hammer',
    name: '100T 气锤',
    emoji: '🔨',
    tagline: '超级果冻回弹',
    keyHint: '6',
    baseScore: 165,
    heatGain: 0.095,
    dentDepth: 0.42,
    dentRadius: 0.52,
    jiggleImpulse: 1.9,
    cameraShake: 0.13,
    markStyle: 'star',
    vfxStyle: 'comic',
    reaction: 'dizzy',
    onomatopoeia: ['哔啵!!', 'BOING!', '咚!!', '弹飞!'],
    memeLines: ['果冻弹性拉满！', '100吨也太夸张了！', 'Q弹到起飞！', '我要被拍扁啦！'],
    accentColor: '#ef5350',
  },
  {
    id: 'keyboard',
    name: '机械键盘',
    emoji: '⌨️',
    tagline: '键帽乱飞 429',
    keyHint: '7',
    baseScore: 190,
    heatGain: 0.12,
    dentDepth: 0.32,
    dentRadius: 0.45,
    jiggleImpulse: 1.45,
    cameraShake: 0.11,
    markStyle: 'keycaps',
    vfxStyle: 'keycaps',
    reaction: 'wince',
    onomatopoeia: ['噼里啪啦!', '429!!', 'CLACK!', 'Token-999!'],
    memeLines: ['429 Too Many Slaps!', 'Context 溢出了！', '别砸青轴键盘啊！', '赔我 ESC 键！'],
    accentColor: '#ab47bc',
  },
  {
    id: 'fish',
    name: '冰冻大咸鱼',
    emoji: '🐟',
    tagline: '冰敷降温暴击',
    keyHint: '8',
    baseScore: 150,
    heatGain: -0.09, // Cools down overheating butt!
    dentDepth: 0.29,
    dentRadius: 0.4,
    jiggleImpulse: 1.35,
    cameraShake: 0.085,
    markStyle: 'frost',
    vfxStyle: 'ice',
    reaction: 'frozen',
    onomatopoeia: ['啪呲!!', '好冰!', '嘎吱!', '咸鱼突刺!'],
    memeLines: ['嘶——冰死了！！', '海鲜味好重！', '物理冰敷降温！', '冻成橘子冰棍了！'],
    accentColor: '#26c6da',
  },
];

// ============================================================================
// PROCEDURAL 3D PROP MODEL BUILDERS
// Each prop is oriented with its striking face pointing roughly toward -Z
// and grip/base around local origin, scaled cleanly for the 3D scene.
// ============================================================================

function buildHandModel(): THREE.Group {
  const g = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xffcda8,
    roughness: 0.55,
    metalness: 0.02,
  });
  const cuffMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.7,
  });

  // Palm
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 0.13), skinMat);
  palm.scale.set(1, 1, 1);
  // Smooth rounded palm with a squashed sphere overlaid
  const palmRound = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 16), skinMat);
  palmRound.scale.set(1.02, 1.05, 0.34);
  palmRound.castShadow = true;
  g.add(palmRound);

  // 4 fingers
  const fingerSpecs = [
    { x: -0.17, y: 0.36, len: 0.24, r: 0.048, rz: 0.12 },
    { x: -0.055, y: 0.41, len: 0.29, r: 0.05, rz: 0.03 },
    { x: 0.06, y: 0.4, len: 0.28, r: 0.05, rz: -0.04 },
    { x: 0.17, y: 0.34, len: 0.22, r: 0.045, rz: -0.14 },
  ];
  for (const f of fingerSpecs) {
    const finger = new THREE.Mesh(new THREE.CapsuleGeometry(f.r, f.len, 8, 12), skinMat);
    finger.position.set(f.x, f.y, 0);
    finger.rotation.z = f.rz;
    finger.castShadow = true;
    g.add(finger);
  }

  // Thumb
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.21, 8, 12), skinMat);
  thumb.position.set(-0.29, 0.04, 0.02);
  thumb.rotation.z = 0.72;
  thumb.castShadow = true;
  g.add(thumb);

  // Wrist & cartoon white glove cuff
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.22, 16), skinMat);
  wrist.position.set(0, -0.34, 0);
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.055, 12, 20), cuffMat);
  cuff.position.set(0, -0.42, 0);
  cuff.rotation.x = Math.PI / 2;
  g.add(wrist, cuff);

  // Avoid unused var lint
  palm.visible = false;

  g.scale.setScalar(1.22);
  return g;
}

function buildSlipperModel(): THREE.Group {
  const g = new THREE.Group();
  const soleMat = new THREE.MeshStandardMaterial({
    color: 0x19b5fe,
    roughness: 0.65,
  });
  const topPadMat = new THREE.MeshStandardMaterial({
    color: 0xf7fbff,
    roughness: 0.75,
  });
  const strapMat = new THREE.MeshStandardMaterial({
    color: 0xff6b2b,
    roughness: 0.5,
  });

  // Ergonomic flip-flop sole silhouette
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.45);
  shape.bezierCurveTo(0.22, -0.45, 0.25, -0.15, 0.24, 0.08);
  shape.bezierCurveTo(0.27, 0.34, 0.19, 0.52, 0.02, 0.52);
  shape.bezierCurveTo(-0.18, 0.52, -0.25, 0.32, -0.22, 0.06);
  shape.bezierCurveTo(-0.21, -0.18, -0.19, -0.45, 0, -0.45);

  const soleGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.018,
    bevelSegments: 3,
  });
  soleGeo.center();
  const sole = new THREE.Mesh(soleGeo, soleMat);
  sole.castShadow = true;
  g.add(sole);

  const topPad = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: false }),
    topPadMat
  );
  topPad.geometry.center();
  topPad.scale.set(0.88, 0.91, 1);
  topPad.position.z = 0.055;
  g.add(topPad);

  // Classic Y-shaped thong straps on the +Z top side
  const leftCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.03, 0.34, 0.06),
    new THREE.Vector3(-0.08, 0.22, 0.21),
    new THREE.Vector3(-0.19, -0.02, 0.05),
  ]);
  const rightCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.03, 0.34, 0.06),
    new THREE.Vector3(0.14, 0.2, 0.21),
    new THREE.Vector3(0.2, -0.02, 0.05),
  ]);
  const leftStrap = new THREE.Mesh(new THREE.TubeGeometry(leftCurve, 16, 0.036, 10, false), strapMat);
  const rightStrap = new THREE.Mesh(new THREE.TubeGeometry(rightCurve, 16, 0.036, 10, false), strapMat);
  const toePost = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.14, 10), strapMat);
  toePost.rotation.x = Math.PI / 2;
  toePost.position.set(0.03, 0.34, 0.11);
  g.add(leftStrap, rightStrap, toePost);

  g.scale.setScalar(1.25);
  return g;
}

function buildPanModel(): THREE.Group {
  const g = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x26282c,
    roughness: 0.42,
    metalness: 0.72,
  });
  const rimHighlightMat = new THREE.MeshStandardMaterial({
    color: 0x3b3f47,
    roughness: 0.32,
    metalness: 0.8,
  });
  const woodGripMat = new THREE.MeshStandardMaterial({
    color: 0x8b4d2b,
    roughness: 0.65,
  });

  // Main pan base facing -Z / +Z
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.41, 0.12, 32), ironMat);
  base.rotation.x = Math.PI / 2;
  base.position.set(0, 0.24, 0);
  base.castShadow = true;
  g.add(base);

  // Thick raised frying pan rim
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.048, 12, 32), rimHighlightMat);
  rim.position.set(0, 0.24, 0.05);
  g.add(rim);

  // Subtle concentric rings on back of cast iron skillet
  const backRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.015, 8, 24), rimHighlightMat);
  backRing.position.set(0, 0.24, -0.062);
  g.add(backRing);

  // Handle neck
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.28, 0.055), ironMat);
  neck.position.set(0, -0.28, 0.01);
  g.add(neck);

  // Ergonomic wooden grip
  const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.38, 8, 14), woodGripMat);
  grip.position.set(0, -0.56, 0.02);
  grip.castShadow = true;
  g.add(grip);

  // Hanging metal ring at bottom of handle
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.014, 8, 14), rimHighlightMat);
  hook.position.set(0, -0.82, 0.02);
  g.add(hook);

  g.scale.setScalar(1.12);
  return g;
}

function buildChickenModel(): THREE.Group {
  const g = new THREE.Group();
  const yellowMat = new THREE.MeshStandardMaterial({
    color: 0xffd41f,
    roughness: 0.42,
    metalness: 0.02,
  });
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xe52521,
    roughness: 0.4,
  });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.2 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xff6d1c, roughness: 0.45 });

  // Plump rubber chicken body
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 16), yellowMat);
  belly.scale.set(0.92, 1.32, 0.88);
  belly.position.set(0, 0.02, 0);
  belly.castShadow = true;
  g.add(belly);

  // Long skinny rubber neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.115, 0.44, 14), yellowMat);
  neck.position.set(0, 0.44, 0);
  neck.castShadow = true;
  g.add(neck);

  // Goofy screaming head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 18, 16), yellowMat);
  head.scale.set(0.95, 1.12, 1.05);
  head.position.set(0, 0.72, 0.02);
  head.castShadow = true;
  g.add(head);

  // Wide open screaming beak!
  const upperBeak = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.19, 12), beakMat);
  upperBeak.rotation.x = Math.PI / 2 - 0.35;
  upperBeak.position.set(0, 0.74, 0.18);
  const lowerBeak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.17, 12), beakMat);
  lowerBeak.rotation.x = Math.PI / 2 + 0.45;
  lowerBeak.position.set(0, 0.63, 0.16);
  const mouthHole = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), redMat);
  mouthHole.position.set(0, 0.69, 0.13);
  g.add(upperBeak, lowerBeak, mouthHole);

  // Red rubber comb on top of head
  for (let i = 0; i < 3; i++) {
    const bump = new THREE.Mesh(new THREE.SphereGeometry(0.048 - i * 0.006, 10, 10), redMat);
    bump.position.set(0, 0.87 - i * 0.02, 0.05 - i * 0.07);
    g.add(bump);
  }

  // Huge panicked cartoon eyes
  for (const side of [-1, 1]) {
    const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), whiteMat);
    eyeW.position.set(side * 0.085, 0.76, 0.11);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), blackMat);
    pupil.position.set(side * 0.095, 0.76, 0.155);
    g.add(eyeW, pupil);
  }

  // Floppy little wings
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), yellowMat);
    wing.scale.set(0.45, 1.35, 0.75);
    wing.position.set(side * 0.23, 0.04, 0);
    wing.rotation.z = side * 0.25;
    g.add(wing);
  }

  // Two yellow legs as the handle grip!
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.44, 10), yellowMat);
    leg.position.set(side * 0.09, -0.42, 0);
    leg.castShadow = true;
    g.add(leg);
  }

  g.scale.setScalar(1.08);
  return g;
}

function buildDusterModel(): THREE.Group {
  const g = new THREE.Group();
  const bambooMat = new THREE.MeshStandardMaterial({
    color: 0xd9a05b,
    roughness: 0.55,
  });
  const wrapMat = new THREE.MeshStandardMaterial({
    color: 0xd83232,
    roughness: 0.6,
  });

  // Bamboo stick handle
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 1.15, 12), bambooMat);
  stick.position.set(0, -0.15, 0);
  stick.castShadow = true;
  g.add(stick);

  // Red cord wrap
  const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.048, 0.16, 12), wrapMat);
  wrap.position.set(0, 0.14, 0);
  g.add(wrap);

  // Fluffy multi-colored plume of feathers!
  const featherColors = [0xff6b35, 0xffb703, 0xfb5607, 0xffe6a7, 0xe63946, 0xff9f1c];
  const featherGeo = new THREE.ConeGeometry(0.072, 0.44, 7);
  featherGeo.scale(1.0, 1.0, 0.25);

  for (let i = 0; i < 34; i++) {
    const tier = i / 34;
    const angle = i * 2.39996; // golden angle spiral!
    const mat = new THREE.MeshStandardMaterial({
      color: featherColors[i % featherColors.length],
      roughness: 0.85,
    });
    const feather = new THREE.Mesh(featherGeo, mat);
    const y = 0.22 + tier * 0.46;
    const spread = 0.28 + (1 - tier) * 0.35;
    feather.position.set(
      Math.cos(angle) * 0.12 * spread,
      y,
      Math.sin(angle) * 0.12 * spread
    );
    feather.rotation.set(
      Math.sin(angle) * 0.85 * spread,
      angle,
      -Math.cos(angle) * 0.85 * spread
    );
    feather.castShadow = true;
    g.add(feather);
  }

  g.scale.setScalar(1.1);
  return g;
}

function buildHammerModel(): THREE.Group {
  const g = new THREE.Group();
  const redPlastic = new THREE.MeshStandardMaterial({
    color: 0xf43636,
    roughness: 0.26,
    metalness: 0.05,
  });
  const yellowPlastic = new THREE.MeshStandardMaterial({
    color: 0xffd626,
    roughness: 0.28,
    metalness: 0.05,
  });
  const whitePlastic = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.3,
  });

  // Yellow handle grip
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.85, 16), yellowPlastic);
  handle.position.set(0, -0.22, 0);
  handle.castShadow = true;
  g.add(handle);

  // Red grip pommel
  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 12), redPlastic);
  pommel.position.set(0, -0.66, 0);
  g.add(pommel);

  // Iconic ribbed accordion squeaky hammer head (aligned along Z so face hits butt squarely!)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.3, 0);
  g.add(headGroup);

  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.72, 24), redPlastic);
  core.rotation.x = Math.PI / 2;
  core.castShadow = true;
  headGroup.add(core);

  // Accordion ribs
  for (let i = -2; i <= 2; i++) {
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(0.245, 0.048, 10, 24),
      i % 2 === 0 ? yellowPlastic : redPlastic
    );
    rib.position.z = i * 0.125;
    headGroup.add(rib);
  }

  // Yellow flat squeaker end caps
  for (const zDir of [-1, 1]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.07, 24), yellowPlastic);
    cap.rotation.x = Math.PI / 2;
    cap.position.z = zDir * 0.38;
    const innerDot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 18), whitePlastic);
    innerDot.rotation.x = Math.PI / 2;
    innerDot.position.z = zDir * 0.385;
    headGroup.add(cap, innerDot);
  }

  g.scale.setScalar(1.08);
  return g;
}

function buildKeyboardModel(): THREE.Group {
  const g = new THREE.Group();
  const caseMat = new THREE.MeshStandardMaterial({
    color: 0x262936,
    roughness: 0.42,
    metalness: 0.25,
  });
  const keyBaseMat = new THREE.MeshStandardMaterial({
    color: 0xf1f0ea,
    roughness: 0.55,
  });
  const modKeyMat = new THREE.MeshStandardMaterial({
    color: 0x606980,
    roughness: 0.55,
  });
  const accentKeyMat = new THREE.MeshStandardMaterial({
    color: 0xff6229,
    roughness: 0.45,
  });

  // Compact 65% mechanical keyboard chassis
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.44, 0.085), caseMat);
  chassis.castShadow = true;
  g.add(chassis);

  // Subtle RGB light bar along the top edge
  const rgbBar = new THREE.Mesh(
    new THREE.BoxGeometry(1.08, 0.025, 0.09),
    new THREE.MeshBasicMaterial({ color: 0x45e8ff })
  );
  rgbBar.position.set(0, 0.215, 0);
  g.add(rgbBar);

  // Rows of sculpted PBT keycaps on +Z face
  const rows = 4;
  const cols = 11;
  const keyGeo = new THREE.BoxGeometry(0.072, 0.072, 0.042);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // Spacebar on bottom row middle
      if (r === 3 && c >= 3 && c <= 7) {
        if (c === 5) {
          const spacebar = new THREE.Mesh(
            new THREE.BoxGeometry(0.41, 0.072, 0.044),
            accentKeyMat
          );
          spacebar.position.set(0, -0.14, 0.056);
          g.add(spacebar);
        }
        continue;
      }

      const isEsc = r === 0 && c === 0;
      const isEnter = r === 2 && c === cols - 1;
      const isMod = c === 0 || c === cols - 1 || r === 3;
      const mat = isEsc || isEnter ? accentKeyMat : isMod ? modKeyMat : keyBaseMat;

      const cap = new THREE.Mesh(keyGeo, mat);
      cap.position.set(
        -0.46 + c * 0.092,
        0.13 - r * 0.09,
        0.056
      );
      g.add(cap);
    }
  }

  // Slight angle so hitting feels like swinging a whole keyboard by one side!
  g.rotation.z = -0.18;
  g.scale.setScalar(1.02);
  return g;
}

function buildFishModel(): THREE.Group {
  const g = new THREE.Group();
  const fishMat = new THREE.MeshPhysicalMaterial({
    color: 0x6ec3e8,
    roughness: 0.18,
    metalness: 0.45,
    clearcoat: 1.0,
    clearcoatRoughness: 0.12,
  });
  const bellyMat = new THREE.MeshPhysicalMaterial({
    color: 0xdff5ff,
    roughness: 0.2,
    metalness: 0.25,
    clearcoat: 0.9,
  });
  const iceMat = new THREE.MeshPhysicalMaterial({
    color: 0xaef1ff,
    roughness: 0.08,
    transparent: true,
    opacity: 0.72,
    clearcoat: 1.0,
  });

  // Plump icy fish body
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 18), fishMat);
  body.scale.set(0.72, 2.2, 0.48);
  body.position.set(0, 0.12, 0);
  body.castShadow = true;
  g.add(body);

  // Silver-white belly stripe
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 14), bellyMat);
  belly.scale.set(0.58, 1.8, 0.35);
  belly.position.set(0.06, 0.12, 0.03);
  g.add(belly);

  // Forked tail fin (bottom handle!)
  const tailGeo = new THREE.ConeGeometry(0.18, 0.32, 4);
  tailGeo.scale(1.0, 1.0, 0.24);
  const tail = new THREE.Mesh(tailGeo, fishMat);
  tail.position.set(0, -0.48, 0);
  tail.castShadow = true;
  g.add(tail);

  // Dorsal & pectoral fins
  const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 4), fishMat);
  dorsal.scale.set(0.8, 1, 0.2);
  dorsal.rotation.z = 1.2;
  dorsal.position.set(-0.2, 0.18, 0);
  g.add(dorsal);

  // Deadpan googly fish eyes on both sides
  const eyeWhite = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const eyeBlack = new THREE.MeshBasicMaterial({ color: 0x111111 });
  for (const side of [-1, 1]) {
    const ew = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), eyeWhite);
    ew.position.set(-0.04, 0.44, side * 0.085);
    const ep = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 10), eyeBlack);
    ep.position.set(-0.04, 0.45, side * 0.13);
    g.add(ew, ep);
  }

  // Sparkling crystalline ice chunks encrusted on the frozen fish!
  const crystalGeo = new THREE.OctahedronGeometry(0.085, 0);
  const crystalCoords: [number, number, number, number][] = [
    [0.12, 0.34, 0.08, 0.9],
    [-0.14, 0.02, 0.09, 1.15],
    [0.13, -0.14, -0.07, 0.85],
    [-0.08, 0.48, -0.08, 0.75],
    [0.08, 0.16, -0.1, 1.0],
  ];
  for (const [cx, cy, cz, cs] of crystalCoords) {
    const c = new THREE.Mesh(crystalGeo, iceMat);
    c.position.set(cx, cy, cz);
    c.rotation.set(cx * 9, cy * 7, cz * 11);
    c.scale.set(cs, cs * 1.4, cs);
    g.add(c);
  }

  g.scale.setScalar(1.08);
  return g;
}

export function createPropMesh(id: PropId): THREE.Group {
  switch (id) {
    case 'hand':
      return buildHandModel();
    case 'slipper':
      return buildSlipperModel();
    case 'pan':
      return buildPanModel();
    case 'chicken':
      return buildChickenModel();
    case 'duster':
      return buildDusterModel();
    case 'hammer':
      return buildHammerModel();
    case 'keyboard':
      return buildKeyboardModel();
    case 'fish':
      return buildFishModel();
  }
}

/**
 * Manages the active 3D prop in the scene: smooth cursor hovering,
 * windup charging pose, super-snappy swing-to-impact arc, and bouncy recoil.
 */
export class PropController {
  public readonly root = new THREE.Group();
  private readonly holder = new THREE.Group();
  private readonly meshes = new Map<PropId, THREE.Group>();
  private activeId: PropId = 'hand';

  private hoverPos = new THREE.Vector3(1.05, 1.02, 1.88);
  private aimWorldPos = new THREE.Vector3(0.36, 0.86, 1.48);
  private aimNormal = new THREE.Vector3(0, 0.12, 1);
  private readonly basePropScale = 0.58;

  private swingState: 'idle' | 'charging' | 'striking' | 'recovering' = 'idle';
  private swingTimer = 0;
  private strikeDuration = 0.068;
  private recoverDuration = 0.24;
  private chargeRatio = 0;
  private swingPower = 1;
  private popScale = 1;
  private elapsed = 0;

  private strikeStartPos = new THREE.Vector3();
  private strikeTargetPos = new THREE.Vector3();
  private strikeNormal = new THREE.Vector3(0, 0, 1);
  private pendingImpactCallback: (() => void) | null = null;
  private visible = true;
  private portraitMode = false;

  constructor() {
    this.root.add(this.holder);
    for (const cfg of PROP_CONFIGS) {
      const m = createPropMesh(cfg.id);
      m.visible = cfg.id === this.activeId;
      this.meshes.set(cfg.id, m);
      this.holder.add(m);
    }
    this.root.position.copy(this.hoverPos);
  }

  public getActiveConfig(): PropConfig {
    return PROP_CONFIGS.find((c) => c.id === this.activeId) ?? PROP_CONFIGS[0];
  }

  public setProp(id: PropId): void {
    if (id === this.activeId) return;
    this.meshes.forEach((m, key) => {
      m.visible = key === id;
    });
    this.activeId = id;
    this.popScale = 0.25;
  }

  public setVisible(v: boolean): void {
    this.visible = v;
    this.root.visible = v;
  }

  public setPortraitMode(isPortrait: boolean): void {
    this.portraitMode = isPortrait;
  }

  public setAim(worldPoint: THREE.Vector3, worldNormal: THREE.Vector3): void {
    this.aimWorldPos.copy(worldPoint);
    this.aimNormal.copy(worldNormal).normalize();
  }

  public setCharge(ratio: number, isCharging: boolean): void {
    this.chargeRatio = ratio;
    if (isCharging && this.swingState === 'idle') {
      this.swingState = 'charging';
    } else if (!isCharging && this.swingState === 'charging') {
      this.swingState = 'idle';
    }
  }

  public triggerSwing(
    targetPoint: THREE.Vector3,
    targetNormal: THREE.Vector3,
    power: number,
    onImpact: () => void
  ): void {
    // If a previous strike hasn't fired its impact yet (ultra-fast clicking), fire it immediately!
    if (this.pendingImpactCallback) {
      const cb = this.pendingImpactCallback;
      this.pendingImpactCallback = null;
      cb();
    }

    this.swingState = 'striking';
    this.swingTimer = 0;
    this.swingPower = power;
    this.strikeDuration = Math.max(0.052, 0.072 - (power - 1) * 0.012);
    this.strikeStartPos.copy(this.root.position);
    this.strikeTargetPos
      .copy(targetPoint)
      .addScaledVector(targetNormal, 0.14);
    this.strikeNormal.copy(targetNormal).normalize();
    this.pendingImpactCallback = onImpact;
  }

  public update(dt: number): void {
    if (!this.visible) return;
    const clampedDt = Math.min(dt, 0.04);
    this.elapsed += clampedDt;

    // Pop-in bounce when switching props
    this.popScale = THREE.MathUtils.lerp(this.popScale, 1.0, Math.min(1, clampedDt * 18));

    // Ready stance hovers cleanly off to the right-side of the aimed target (tighter on portrait so it stays in frame!)
    const windupPull = this.swingState === 'charging' ? this.chargeRatio * 0.72 : 0;
    const xIdle = this.portraitMode ? 0.44 : 0.68;
    const yIdle = this.portraitMode ? -0.06 : 0.08;
    const readyPos = this.aimWorldPos
      .clone()
      .addScaledVector(this.aimNormal, (this.portraitMode ? 0.36 : 0.42) + windupPull * 0.42)
      .add(new THREE.Vector3(xIdle + windupPull * 0.28, yIdle + windupPull * 0.24, 0.08));

    if (this.swingState === 'idle' || this.swingState === 'charging') {
      this.hoverPos.lerp(readyPos, Math.min(1, clampedDt * 18));
      const tremble =
        this.swingState === 'charging' && this.chargeRatio > 0.15
          ? this.chargeRatio * 0.04
          : 0;
      this.root.position.set(
        this.hoverPos.x + (Math.random() - 0.5) * tremble,
        this.hoverPos.y + Math.sin(this.elapsed * 3.5) * 0.03 + (Math.random() - 0.5) * tremble,
        this.hoverPos.z
      );

      const chargeTilt = this.swingState === 'charging' ? this.chargeRatio * 0.92 : 0;
      this.holder.rotation.x = THREE.MathUtils.lerp(
        this.holder.rotation.x,
        -0.25 - chargeTilt * 0.7,
        Math.min(1, clampedDt * 16)
      );
      this.holder.rotation.y = THREE.MathUtils.lerp(
        this.holder.rotation.y,
        -0.42 - chargeTilt * 0.4,
        Math.min(1, clampedDt * 16)
      );
      this.holder.rotation.z = THREE.MathUtils.lerp(
        this.holder.rotation.z,
        -0.38 - chargeTilt * 0.55,
        Math.min(1, clampedDt * 16)
      );

      const chargeScale = 1 + (this.swingState === 'charging' ? this.chargeRatio * 0.18 : 0);
      this.holder.scale.setScalar(this.basePropScale * this.popScale * chargeScale);
    } else if (this.swingState === 'striking') {
      this.swingTimer += clampedDt;
      const t = Math.min(1, this.swingTimer / this.strikeDuration);
      // Fast ease-in slam curve!
      const eased = t * t * (2.2 - 1.2 * t);

      this.root.position.lerpVectors(this.strikeStartPos, this.strikeTargetPos, eased);
      // Add slight whipping arc outward mid-swing
      this.root.position.x += Math.sin(t * Math.PI) * 0.14;

      // Whip wrist forward flat into the butt face!
      this.holder.rotation.x = THREE.MathUtils.lerp(-0.9, 0.32, eased);
      this.holder.rotation.y = THREE.MathUtils.lerp(-0.6, 0.18, eased);
      this.holder.rotation.z = THREE.MathUtils.lerp(-0.8, 0.36, eased);

      // Squash stretch during fast swing
      const stretch = 1 + Math.sin(t * Math.PI) * 0.18 * Math.min(1.4, this.swingPower);
      this.holder.scale.set(
        (this.basePropScale * this.popScale) / Math.sqrt(stretch),
        this.basePropScale * this.popScale * stretch,
        this.basePropScale * this.popScale
      );

      if (t >= 1) {
        this.swingState = 'recovering';
        this.swingTimer = 0;
        if (this.pendingImpactCallback) {
          const cb = this.pendingImpactCallback;
          this.pendingImpactCallback = null;
          cb();
        }
      }
    } else if (this.swingState === 'recovering') {
      this.swingTimer += clampedDt;
      const t = Math.min(1, this.swingTimer / this.recoverDuration);
      // Elastic spring-back rebound
      const easeOut = 1 - Math.pow(1 - t, 3);

      const bouncePos = this.strikeTargetPos
        .clone()
        .addScaledVector(this.strikeNormal, 0.35 * Math.sin(t * Math.PI));
      this.root.position.lerpVectors(bouncePos, readyPos, easeOut);

      this.holder.rotation.x = THREE.MathUtils.lerp(0.32, -0.25, easeOut);
      this.holder.rotation.y = THREE.MathUtils.lerp(0.18, -0.42, easeOut);
      this.holder.rotation.z = THREE.MathUtils.lerp(0.36, -0.38, easeOut);
      this.holder.scale.setScalar(this.basePropScale * this.popScale);

      if (t >= 1) {
        this.swingState = 'idle';
        this.hoverPos.copy(this.root.position);
      }
    }
  }
}
