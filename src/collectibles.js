import * as THREE from 'three';

function createGlowSpriteTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  grad.addColorStop(0, 'rgba(240, 171, 252, 0.95)');
  grad.addColorStop(0.45, 'rgba(168, 85, 247, 0.45)');
  grad.addColorStop(1, 'rgba(168, 85, 247, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

export class CollectibleManager {
  constructor(scene, physicsWorld) {
    this.scene = scene;
    this.physics = physicsWorld;
    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.gems = [];
    this.bursts = [];
    this.collectedCount = 0;
    this.glowTex = createGlowSpriteTexture();
    this.sparkGeo = new THREE.OctahedronGeometry(0.14, 0);
  }

  build(gemConfigs) {
    this.clear();
    this.collectedCount = 0;

    const geo = new THREE.OctahedronGeometry(0.56, 0);
    geo.scale(0.85, 1.32, 0.85);

    for (let i = 0; i < gemConfigs.length; i++) {
      const cfg = gemConfigs[i];
      const mat = new THREE.MeshStandardMaterial({
        color: 0xd8b4fe,
        emissive: 0xa855f7,
        emissiveIntensity: 1.6,
        metalness: 0.35,
        roughness: 0.12,
        transparent: true,
        opacity: 0.96,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(cfg.x, cfg.y, cfg.z);

      const haloMat = new THREE.SpriteMaterial({
        map: this.glowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.75,
      });
      const halo = new THREE.Sprite(haloMat);
      halo.scale.set(2.1, 2.1, 1);
      mesh.add(halo);

      this.root.add(mesh);

      const meta = {
        type: 'gem',
        index: i,
        collected: false,
        animTimer: 0,
        baseY: cfg.y,
        pos: { x: cfg.x, y: cfg.y, z: cfg.z },
        mesh,
        halo,
      };

      this.physics.createStaticBox(
        { x: cfg.x, y: cfg.y, z: cfg.z },
        { x: 0.65, y: 0.8, z: 0.65 },
        null,
        meta,
        { isSensor: true, activeEvents: true }
      );

      this.gems.push(meta);
    }
  }

  collectGem(meta) {
    if (!meta || meta.collected) return false;
    meta.collected = true;
    meta.animTimer = 0.001;
    this.collectedCount += 1;
    this._spawnBurst(meta.pos);
    return true;
  }

  _spawnBurst(pos) {
    for (let i = 0; i < 7; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xf0abfc : 0xc084fc,
        transparent: true,
        opacity: 1,
      });
      const spark = new THREE.Mesh(this.sparkGeo, mat);
      spark.position.set(pos.x, pos.y, pos.z);
      const angle = (i / 7) * Math.PI * 2;
      const speed = 3.2 + Math.random() * 2.5;
      this.root.add(spark);
      this.bursts.push({
        mesh: spark,
        vx: Math.cos(angle) * speed,
        vy: 2.5 + Math.random() * 2.5,
        vz: Math.sin(angle) * speed,
        age: 0,
        life: 0.45,
      });
    }
  }

  update(dt, time) {
    for (const gem of this.gems) {
      if (!gem.collected) {
        gem.mesh.rotation.y = time * 2.5 + gem.index * 0.4;
        gem.mesh.position.y = gem.baseY + Math.sin(time * 3.0 + gem.index) * 0.18;
        gem.halo.material.opacity = 0.62 + Math.sin(time * 4.0 + gem.index) * 0.18;
      } else if (gem.animTimer > 0 && gem.animTimer < 0.35) {
        gem.animTimer += dt;
        const p = gem.animTimer / 0.35;
        gem.mesh.scale.setScalar(1 + p * 0.95);
        gem.mesh.position.y = gem.baseY + p * 1.5;
        gem.mesh.material.opacity = Math.max(0, 1 - p);
        gem.halo.material.opacity = Math.max(0, 0.75 * (1 - p));
        if (gem.animTimer >= 0.35) {
          gem.mesh.visible = false;
        }
      }
    }

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.age += dt;
      if (b.age >= b.life) {
        this.root.remove(b.mesh);
        b.mesh.material.dispose();
        this.bursts.splice(i, 1);
        continue;
      }
      b.vy -= 9.8 * dt;
      b.mesh.position.x += b.vx * dt;
      b.mesh.position.y += b.vy * dt;
      b.mesh.position.z += b.vz * dt;
      b.mesh.rotation.y += dt * 8;
      b.mesh.material.opacity = 1 - b.age / b.life;
    }
  }

  clear() {
    while (this.root.children.length > 0) {
      const child = this.root.children.pop();
      if (child.geometry && child.geometry !== this.sparkGeo) child.geometry.dispose();
      if (child.material) child.material.dispose();
    }
    this.gems = [];
    this.bursts = [];
    this.collectedCount = 0;
  }
}
