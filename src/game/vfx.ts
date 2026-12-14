import * as THREE from 'three';
import { VfxStyle } from './props';

interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  gravity: number;
  drag: number;
  age: number;
  maxAge: number;
  startScale: number;
  endScale: number;
  fadeOpacity: boolean;
}

interface ShockRing {
  mesh: THREE.Mesh;
  age: number;
  maxAge: number;
  maxScale: number;
}

export class VfxManager {
  public readonly group = new THREE.Group();
  private particles: Particle[] = [];
  private rings: ShockRing[] = [];

  // Shared geometries for fast spawning with minimal GC
  private readonly sphereGeo = new THREE.SphereGeometry(0.06, 10, 8);
  private readonly starGeo: THREE.ExtrudeGeometry;
  private readonly heartGeo: THREE.ExtrudeGeometry;
  private readonly featherGeo = new THREE.ConeGeometry(0.045, 0.22, 6);
  private readonly keycapGeo = new THREE.BoxGeometry(0.095, 0.065, 0.095);
  private readonly iceGeo = new THREE.OctahedronGeometry(0.072, 0);
  private readonly ringGeo = new THREE.RingGeometry(0.16, 0.25, 28);

  constructor() {
    this.featherGeo.scale(1, 1, 0.22);

    // 5-pointed cartoon star geometry
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.088 : 0.038;
      const a = (i * Math.PI) / 5;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) starShape.moveTo(x, y);
      else starShape.lineTo(x, y);
    }
    starShape.closePath();
    this.starGeo = new THREE.ExtrudeGeometry(starShape, {
      depth: 0.02,
      bevelEnabled: false,
    });
    this.starGeo.center();

    // Cute floating heart geometry
    const heartShape = new THREE.Shape();
    heartShape.moveTo(0, -0.06);
    heartShape.bezierCurveTo(0.09, 0.01, 0.1, 0.1, 0.045, 0.1);
    heartShape.bezierCurveTo(0.015, 0.1, 0, 0.075, 0, 0.06);
    heartShape.bezierCurveTo(0, 0.075, -0.015, 0.1, -0.045, 0.1);
    heartShape.bezierCurveTo(-0.1, 0.1, -0.09, 0.01, 0, -0.06);
    this.heartGeo = new THREE.ExtrudeGeometry(heartShape, {
      depth: 0.022,
      bevelEnabled: false,
    });
    this.heartGeo.center();
  }

  public spawnImpact(
    worldPos: THREE.Vector3,
    worldNormal: THREE.Vector3,
    style: VfxStyle,
    power: number,
    isCrit: boolean
  ): void {
    // 1. Expanding impact shockwave ring aligned to surface normal
    const ringColor =
      style === 'ice'
        ? 0x70e8ff
        : style === 'hearts'
        ? 0xff70a6
        : isCrit
        ? 0xffd230
        : 0xffffff;
    const ringMat = new THREE.MeshBasicMaterial({
      color: ringColor,
      transparent: true,
      opacity: isCrit ? 0.95 : 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(this.ringGeo, ringMat);
    ring.position.copy(worldPos).addScaledVector(worldNormal, 0.06);
    const lookTarget = worldPos.clone().add(worldNormal);
    ring.lookAt(lookTarget);
    this.group.add(ring);
    this.rings.push({
      mesh: ring,
      age: 0,
      maxAge: isCrit ? 0.38 : 0.28,
      maxScale: (isCrit ? 3.8 : 2.3) * Math.min(1.4, power),
    });

    // 2. Prop-themed 3D flying particles!
    const count = Math.round((isCrit ? 18 : 11) * Math.min(1.4, power));
    for (let i = 0; i < count; i++) {
      let geo: THREE.BufferGeometry = this.sphereGeo;
      let color = 0xffca3a;
      let gravity = 7.8;
      let drag = 0.96;
      let startScale = 0.9 + Math.random() * 0.6;
      let maxAge = 0.65 + Math.random() * 0.45;
      let speed = (2.1 + Math.random() * 3.1) * Math.min(1.5, power);

      if (style === 'slap') {
        const colors = [0xff5252, 0xffd740, 0xffffff, 0xff8a65];
        color = colors[i % colors.length];
        geo = i % 3 === 0 ? this.starGeo : this.sphereGeo;
      } else if (style === 'slipper') {
        const colors = [0x29b6f6, 0xff7043, 0xffeb3b, 0xffffff];
        color = colors[i % colors.length];
        geo = i % 2 === 0 ? this.starGeo : this.sphereGeo;
      } else if (style === 'stars' || style === 'comic') {
        const colors = [0xffd700, 0xff9800, 0xfff176, 0xff5252];
        color = colors[i % colors.length];
        geo = this.starGeo;
        startScale = 1.0 + Math.random() * 0.7;
        speed *= 1.15;
      } else if (style === 'feathers') {
        const colors = [0xffd54f, 0xffee58, 0xffb300, 0xffffff];
        color = colors[i % colors.length];
        geo = this.featherGeo;
        gravity = 2.0;
        drag = 0.91;
        maxAge = 1.05 + Math.random() * 0.55;
        speed *= 0.85;
      } else if (style === 'hearts') {
        const colors = [0xff5c8d, 0xff8fab, 0xffb703, 0xff6b35];
        color = colors[i % colors.length];
        geo = i % 2 === 0 ? this.heartGeo : this.featherGeo;
        gravity = -1.6; // Floats cheerfully upward!
        drag = 0.92;
        maxAge = 0.95 + Math.random() * 0.45;
        speed *= 0.75;
      } else if (style === 'keycaps') {
        const colors = [0xf5f5f0, 0x5c6478, 0xff6229, 0x262936, 0x45e8ff];
        color = colors[i % colors.length];
        geo = this.keycapGeo;
        gravity = 9.5;
        drag = 0.985;
        maxAge = 0.95 + Math.random() * 0.45;
        startScale = 0.9 + Math.random() * 0.45;
        speed *= 1.2;
      } else if (style === 'ice') {
        const colors = [0x80e8ff, 0xd8f8ff, 0x26c6da, 0xffffff];
        color = colors[i % colors.length];
        geo = this.iceGeo;
        gravity = 8.2;
        drag = 0.975;
        startScale = 0.85 + Math.random() * 0.65;
      }

      const mat = new THREE.MeshStandardMaterial({
        color,
        roughness: style === 'ice' ? 0.1 : 0.42,
        metalness: style === 'stars' ? 0.25 : 0.05,
        emissive: style === 'stars' || isCrit ? color : 0x000000,
        emissiveIntensity: style === 'stars' || isCrit ? 0.25 : 0,
        transparent: true,
        opacity: 1,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(worldPos).addScaledVector(worldNormal, 0.05);
      mesh.scale.setScalar(startScale);
      this.group.add(mesh);

      // Spray velocity in a cone around the hit normal + upward pop
      const vel = worldNormal
        .clone()
        .add(
          new THREE.Vector3(
            (Math.random() - 0.5) * 1.8,
            (Math.random() - 0.2) * 1.6,
            (Math.random() - 0.5) * 1.4
          )
        )
        .normalize()
        .multiplyScalar(speed);

      this.particles.push({
        mesh,
        vel,
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14
        ),
        gravity,
        drag,
        age: 0,
        maxAge,
        startScale,
        endScale: style === 'keycaps' ? startScale * 0.55 : 0.05,
        fadeOpacity: true,
      });
    }
  }

  /**
   * Spawns a cozy cartoon white steam puff (for high heat / Fever mode!).
   */
  public spawnSteam(worldPos: THREE.Vector3): void {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 1.0,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.sphereGeo, mat);
    mesh.position.set(
      worldPos.x + (Math.random() - 0.5) * 0.75,
      worldPos.y + (Math.random() - 0.5) * 0.25,
      worldPos.z + (Math.random() - 0.5) * 0.55
    );
    const startScale = 0.8 + Math.random() * 0.65;
    mesh.scale.setScalar(startScale);
    this.group.add(mesh);

    this.particles.push({
      mesh,
      vel: new THREE.Vector3(
        (Math.random() - 0.5) * 0.45,
        0.95 + Math.random() * 0.65,
        (Math.random() - 0.5) * 0.35
      ),
      rotVel: new THREE.Vector3(0, 0, 0),
      gravity: -0.35,
      drag: 0.96,
      age: 0,
      maxAge: 0.95 + Math.random() * 0.4,
      startScale,
      endScale: startScale * 2.4,
      fadeOpacity: true,
    });
  }

  public update(dt: number): void {
    const clampedDt = Math.min(dt, 0.04);

    // Update shockwave rings
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.age += clampedDt;
      const t = r.age / r.maxAge;
      if (t >= 1) {
        this.group.remove(r.mesh);
        (r.mesh.material as THREE.Material).dispose();
        this.rings.splice(i, 1);
      } else {
        const ease = 1 - Math.pow(1 - t, 3);
        r.mesh.scale.setScalar(0.4 + ease * r.maxScale);
        (r.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.82;
      }
    }

    // Update 3D particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += clampedDt;
      const t = p.age / p.maxAge;
      if (t >= 1) {
        this.group.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
      } else {
        p.vel.y -= p.gravity * clampedDt;
        p.vel.multiplyScalar(Math.pow(p.drag, clampedDt * 60));
        p.mesh.position.addScaledVector(p.vel, clampedDt);

        // Bounce cleanly off the bedsheet floor (y = 0.08) for physical keycaps/ice!
        if (p.mesh.position.y < 0.08 && p.vel.y < 0) {
          p.mesh.position.y = 0.08;
          p.vel.y = -p.vel.y * 0.42;
          p.vel.x *= 0.72;
          p.vel.z *= 0.72;
        }

        p.mesh.rotation.x += p.rotVel.x * clampedDt;
        p.mesh.rotation.y += p.rotVel.y * clampedDt;
        p.mesh.rotation.z += p.rotVel.z * clampedDt;

        const sc = THREE.MathUtils.lerp(p.startScale, p.endScale, t);
        p.mesh.scale.setScalar(Math.max(0.001, sc));

        if (p.fadeOpacity) {
          const mat = p.mesh.material as THREE.MeshStandardMaterial;
          mat.opacity = t > 0.55 ? (1 - (t - 0.55) / 0.45) * 0.95 : 0.95;
        }
      }
    }
  }
}
