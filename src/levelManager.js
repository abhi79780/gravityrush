import * as THREE from 'three';
import { ObstacleManager } from './obstacles.js';
import { CollectibleManager } from './collectibles.js';

function createTrackDeckTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Metallic slate base with subtle gradient
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, '#334155');
  grad.addColorStop(0.5, '#475569');
  grad.addColorStop(1, '#334155');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Recessed panel seams
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 5;
  ctx.strokeRect(2, 2, 252, 252);

  // Inner subtle highlight bevel
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.16)';
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 8, 240, 240);

  // Center guide stripe & cross seam
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 256);
  ctx.moveTo(0, 128);
  ctx.lineTo(256, 128);
  ctx.stroke();

  // Subtle corner rivets
  ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
  for (const [rx, ry] of [
    [18, 18],
    [238, 18],
    [18, 238],
    [238, 238],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createCheckerTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const size = 32;
  for (let y = 0; y < 128; y += size) {
    for (let x = 0; x < 128; x += size) {
      ctx.fillStyle = (x / size + y / size) % 2 === 0 ? '#ffffff' : '#0f172a';
      ctx.fillRect(x, y, size, size);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export class LevelManager {
  constructor(scene, physicsWorld) {
    this.scene = scene;
    this.physics = physicsWorld;
    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.obstacles = new ObstacleManager(scene, physicsWorld);
    this.collectibles = new CollectibleManager(scene, physicsWorld);

    this.deckTex = createTrackDeckTexture();
    this.checkerTex = createCheckerTexture();
    this.currentLevel = null;
    this.rings = [];
  }

  loadLevel(levelConfig) {
    this.unload();
    this.currentLevel = levelConfig;

    for (const seg of levelConfig.segments) {
      this._buildSegment(seg);
    }

    for (const r of levelConfig.rings || []) {
      this._buildGateRing(r);
    }

    this._buildFinishGate(levelConfig.finishPos);
    this.obstacles.build(levelConfig.obstacles);
    this.collectibles.build(levelConfig.gems);
  }

  _buildSegment(seg) {
    const x = seg.x ?? 0;
    const yStart = seg.y ?? 0;
    const yEnd = seg.yEnd ?? yStart;
    const zStart = seg.zStart;
    const zEnd = seg.zEnd;

    const dz = zEnd - zStart;
    const dy = yEnd - yStart;
    const length = Math.hypot(dz, dy);
    const pitch = Math.atan2(dy, -dz);

    const midX = x;
    const midY = (yStart + yEnd) / 2 - 0.4;
    const midZ = (zStart + zEnd) / 2;

    const tex = this.deckTex.clone();
    tex.needsUpdate = true;
    tex.repeat.set(Math.max(1, Math.round(seg.width / 2)), Math.max(1, Math.round(length / 4)));

    const deckGeo = new THREE.BoxGeometry(seg.width, 0.8, length);
    const deckMat = new THREE.MeshStandardMaterial({
      map: tex,
      metalness: 0.48,
      roughness: 0.42,
      envMapIntensity: 1.1,
    });
    const deck = new THREE.Mesh(deckGeo, deckMat);
    deck.position.set(midX, midY, midZ);
    deck.rotation.x = pitch;
    deck.receiveShadow = true;
    this.root.add(deck);

    // Underside structural keel for suspended 3D depth
    const keelGeo = new THREE.BoxGeometry(seg.width * 0.58, 0.55, length);
    const keelMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.65,
      roughness: 0.5,
    });
    const keel = new THREE.Mesh(keelGeo, keelMat);
    keel.position.set(midX, midY - 0.62, midZ);
    keel.rotation.x = pitch;
    this.root.add(keel);

    this.physics.createStaticBox(
      { x: midX, y: midY, z: midZ },
      { x: seg.width / 2, y: 0.4, z: length / 2 },
      { x: pitch, y: 0, z: 0 },
      { type: 'track' },
      { friction: 0.7, restitution: 0.1 }
    );

    // Polished golden edge rails with top neon trim
    if (seg.rails !== false) {
      const railBaseMat = new THREE.MeshStandardMaterial({
        color: 0xd97706,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.85,
        metalness: 0.6,
        roughness: 0.25,
      });
      const railGlowMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfbbf24,
        emissiveIntensity: 1.85,
        roughness: 0.15,
      });
      const railGeo = new THREE.BoxGeometry(0.32, 0.44, length);
      const stripGeo = new THREE.BoxGeometry(0.16, 0.12, length);
      const halfW = seg.width / 2 - 0.16;

      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(railGeo, railBaseMat);
        rail.position.set(midX + side * halfW, midY + 0.5, midZ);
        rail.rotation.x = pitch;
        this.root.add(rail);

        const strip = new THREE.Mesh(stripGeo, railGlowMat);
        strip.position.set(midX + side * halfW, midY + 0.74, midZ);
        strip.rotation.x = pitch;
        this.root.add(strip);
      }
    }
  }

  _buildGateRing(ringCfg) {
    const group = new THREE.Group();
    group.position.set(ringCfg.x, ringCfg.y + 2.8, ringCfg.z);

    const outerGeo = new THREE.TorusGeometry(4.2, 0.3, 12, 36);
    const outerMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.25,
      metalness: 0.78,
      roughness: 0.18,
    });
    const outer = new THREE.Mesh(outerGeo, outerMat);
    group.add(outer);

    const innerGeo = new THREE.TorusGeometry(3.75, 0.12, 8, 36);
    const innerMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.8,
    });
    const inner = new THREE.Mesh(innerGeo, innerMat);
    group.add(inner);

    this.root.add(group);
    this.rings.push(inner);
  }

  _buildFinishGate(pos) {
    const group = new THREE.Group();
    group.position.set(pos.x, pos.y, pos.z);

    const padGeo = new THREE.BoxGeometry(7, 0.15, 3);
    const padMat = new THREE.MeshStandardMaterial({
      map: this.checkerTex,
      roughness: 0.35,
      metalness: 0.2,
    });
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.y = 0.08;
    group.add(pad);

    const pillarGeo = new THREE.CylinderGeometry(0.32, 0.38, 5, 12);
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.0,
      metalness: 0.75,
      roughness: 0.2,
    });
    const leftPillar = new THREE.Mesh(pillarGeo, pillarMat);
    leftPillar.position.set(-3.4, 2.5, 0);
    group.add(leftPillar);

    const rightPillar = new THREE.Mesh(pillarGeo, pillarMat);
    rightPillar.position.set(3.4, 2.5, 0);
    group.add(rightPillar);

    const bannerGeo = new THREE.BoxGeometry(7.2, 1.15, 0.42);
    const bannerMat = new THREE.MeshStandardMaterial({
      map: this.checkerTex,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.3,
    });
    const banner = new THREE.Mesh(bannerGeo, bannerMat);
    banner.position.set(0, 4.8, 0);
    group.add(banner);

    this.root.add(group);

    this.physics.createStaticBox(
      { x: pos.x, y: pos.y + 1.8, z: pos.z },
      { x: 4.0, y: 2.2, z: 1.5 },
      null,
      { type: 'finish' },
      { isSensor: true, activeEvents: true }
    );
  }

  getProgress(playerZ) {
    if (!this.currentLevel) return 0;
    const startZ = this.currentLevel.startPos.z;
    const finishZ = this.currentLevel.finishPos.z;
    const raw = (startZ - playerZ) / (startZ - finishZ);
    return Math.max(0, Math.min(1, raw));
  }

  update(dt, time) {
    this.obstacles.update(dt, time);
    this.collectibles.update(dt, time);
    for (const r of this.rings) {
      r.rotation.z = time * 1.4;
    }
  }

  syncPhysicsVisuals() {
    this.obstacles.syncVisuals();
  }

  unload() {
    while (this.root.children.length > 0) {
      const child = this.root.children.pop();
      child.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
      });
    }
    this.rings = [];
    this.obstacles.clear();
    this.collectibles.clear();
  }
}
