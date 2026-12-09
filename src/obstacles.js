import * as THREE from 'three';

function eulerToQuat(rx, ry, rz) {
  const c1 = Math.cos(rx / 2);
  const c2 = Math.cos(ry / 2);
  const c3 = Math.cos(rz / 2);
  const s1 = Math.sin(rx / 2);
  const s2 = Math.sin(ry / 2);
  const s3 = Math.sin(rz / 2);
  return {
    x: s1 * c2 * c3 + c1 * s2 * s3,
    y: c1 * s2 * c3 - s1 * c2 * s3,
    z: c1 * c2 * s3 + s1 * s2 * c3,
    w: c1 * c2 * c3 - s1 * s2 * s3,
  };
}

function createHazardTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#1e293b';
  for (let i = -128; i < 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 16, 0);
    ctx.lineTo(i - 112, 128);
    ctx.lineTo(i - 128, 128);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export class ObstacleManager {
  constructor(scene, physicsWorld) {
    this.scene = scene;
    this.physics = physicsWorld;
    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.items = [];
    this.hazardTex = createHazardTexture();
  }

  build(obstacleConfigs) {
    this.clear();

    for (const cfg of obstacleConfigs) {
      if (cfg.type === 'hazardBlock') {
        this._addHazardBlock(cfg);
      } else if (cfg.type === 'movingBarrier') {
        this._addMovingBarrier(cfg);
      } else if (cfg.type === 'rotatingHammer') {
        this._addRotatingHammer(cfg);
      } else if (cfg.type === 'fallingPlatform') {
        this._addFallingPlatform(cfg);
      }
    }
  }

  _addHazardBlock(cfg) {
    const geo = new THREE.BoxGeometry(cfg.width, cfg.height, cfg.depth);
    const mat = new THREE.MeshStandardMaterial({
      map: this.hazardTex,
      roughness: 0.35,
      metalness: 0.4,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cfg.x, cfg.y, cfg.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.root.add(mesh);

    const meta = {
      type: 'obstacle',
      kind: 'hazardBlock',
      pos: { x: cfg.x, y: cfg.y, z: cfg.z },
      impactTimer: 0,
      mesh,
    };

    const { collider } = this.physics.createStaticBox(
      { x: cfg.x, y: cfg.y, z: cfg.z },
      { x: cfg.width / 2, y: cfg.height / 2, z: cfg.depth / 2 },
      null,
      meta,
      { activeEvents: true, restitution: 0.45 }
    );
    meta.collider = collider;

    this.items.push({ ...meta, type: 'hazardBlock' });
  }

  _addMovingBarrier(cfg) {
    const group = new THREE.Group();
    const bodyGeo = new THREE.BoxGeometry(cfg.width, cfg.height, cfg.depth);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0x991b1b,
      emissiveIntensity: 0.55,
      metalness: 0.58,
      roughness: 0.25,
    });
    const mesh = new THREE.Mesh(bodyGeo, bodyMat);
    mesh.castShadow = true;
    group.add(mesh);

    const trimGeo = new THREE.BoxGeometry(cfg.width + 0.1, 0.22, cfg.depth + 0.1);
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.25,
    });
    const trim = new THREE.Mesh(trimGeo, trimMat);
    trim.position.y = cfg.height * 0.35;
    group.add(trim);

    group.position.set(cfg.x, cfg.y, cfg.z);
    this.root.add(group);

    const meta = {
      type: 'obstacle',
      kind: 'movingBarrier',
      mesh: group,
      bodyMat,
      trimMat,
      body: null,
      collider: null,
      baseX: cfg.x,
      y: cfg.y,
      z: cfg.z,
      range: cfg.range ?? 2.2,
      speed: cfg.speed ?? 2.0,
      impactTimer: 0,
      getWorldPos: () => ({
        x: group.position.x,
        y: group.position.y,
        z: group.position.z,
      }),
    };

    const { body, collider } = this.physics.createKinematicBox(
      { x: cfg.x, y: cfg.y, z: cfg.z },
      { x: cfg.width / 2, y: cfg.height / 2, z: cfg.depth / 2 },
      meta,
      { restitution: 0.55 }
    );
    meta.body = body;
    meta.collider = collider;

    this.items.push({ ...meta, type: 'movingBarrier' });
  }

  _addRotatingHammer(cfg) {
    const group = new THREE.Group();
    group.position.set(cfg.x, cfg.y, cfg.z);

    // Metallic pivot hub with glowing core
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.48, 1.25, 16),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.85, roughness: 0.2 })
    );
    hub.rotation.x = Math.PI / 2;
    group.add(hub);

    const hubGlow = new THREE.Mesh(
      new THREE.TorusGeometry(0.52, 0.08, 8, 20),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 1.4 })
    );
    hubGlow.position.z = 0.62;
    group.add(hubGlow);

    const armLen = cfg.armLength ?? 3.4;
    const armGeo = new THREE.BoxGeometry(0.42, armLen, 0.42);
    const armMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.2 });
    const arm = new THREE.Mesh(armGeo, armMat);
    arm.position.y = -armLen / 2;
    arm.castShadow = true;
    group.add(arm);

    const headGeo = new THREE.CylinderGeometry(0.58, 0.58, 1.3, 14);
    const headMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xb91c1c,
      emissiveIntensity: 0.55,
      metalness: 0.45,
      roughness: 0.25,
    });
    const head = new THREE.Mesh(headGeo, headMat);
    head.rotation.x = Math.PI / 2;
    head.position.y = -armLen;
    head.castShadow = true;
    group.add(head);

    const initialAngle = (cfg.z * 0.35) % (Math.PI * 2);
    group.rotation.z = initialAngle;
    this.root.add(group);

    const meta = {
      type: 'obstacle',
      kind: 'rotatingHammer',
      mesh: group,
      headMesh: head,
      headMat,
      body: null,
      origin: { x: cfg.x, y: cfg.y, z: cfg.z },
      armLen,
      speed: cfg.speed ?? 2.2,
      angle: initialAngle,
      impactTimer: 0,
      getWorldPos: () => {
        const a = meta.angle;
        return {
          x: meta.origin.x + Math.sin(a) * meta.armLen,
          y: meta.origin.y - Math.cos(a) * meta.armLen,
          z: meta.origin.z,
        };
      },
    };

    const { body } = this.physics.createKinematicHammer(
      { x: cfg.x, y: cfg.y, z: cfg.z },
      armLen,
      0.6,
      0.65,
      initialAngle,
      meta
    );
    meta.body = body;

    this.items.push({ ...meta, type: 'rotatingHammer', ref: meta });
  }

  _addFallingPlatform(cfg) {
    const thickness = 0.7;
    const geo = new THREE.BoxGeometry(cfg.width, thickness, cfg.depth);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.45,
      metalness: 0.55,
      roughness: 0.3,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cfg.x, cfg.y - thickness / 2, cfg.z);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    this.root.add(mesh);

    const meta = {
      type: 'fallingPlatform',
      triggered: false,
      timer: 0,
      fallen: false,
      respawnTimer: 0,
      basePos: { x: cfg.x, y: cfg.y - thickness / 2, z: cfg.z },
      mesh,
      body: null,
    };

    const { body, collider } = this.physics.createKinematicBox(
      meta.basePos,
      { x: cfg.width / 2, y: thickness / 2, z: cfg.depth / 2 },
      meta,
      { friction: 0.65, restitution: 0.1 }
    );
    meta.body = body;
    meta.collider = collider;

    this.items.push(meta);
  }

  update(dt, time) {
    for (const item of this.items) {
      if (item.type === 'movingBarrier') {
        const nx = item.baseX + Math.sin(time * item.speed) * item.range;
        item.body.setNextKinematicTranslation({ x: nx, y: item.y, z: item.z });
        item.trimMat.emissiveIntensity = 1.0 + Math.sin(time * 6.0) * 0.4;
        if (item.impactTimer > 0) {
          item.impactTimer = Math.max(0, item.impactTimer - dt);
          item.bodyMat.emissiveIntensity = 0.55 + (item.impactTimer / 0.25) * 1.4;
        } else {
          item.bodyMat.emissiveIntensity = 0.55;
        }
      } else if (item.type === 'rotatingHammer') {
        const m = item.ref;
        m.angle += dt * m.speed;
        m.body.setNextKinematicTranslation({ x: m.origin.x, y: m.origin.y, z: m.origin.z });
        m.body.setNextKinematicRotation(eulerToQuat(0, 0, m.angle));
        if (m.impactTimer > 0) {
          m.impactTimer = Math.max(0, m.impactTimer - dt);
          m.headMat.emissiveIntensity = 0.55 + (m.impactTimer / 0.25) * 1.6;
        } else {
          m.headMat.emissiveIntensity = 0.55;
        }
      } else if (item.type === 'fallingPlatform') {
        if (item.triggered && !item.fallen) {
          item.timer += dt;
          const shake = Math.sin(time * 52) * 0.09;
          item.mesh.position.x = item.basePos.x + shake;
          item.mesh.material.emissive.setHex(0xef4444);
          item.mesh.material.emissiveIntensity = 1.1;

          if (item.timer >= 0.42) {
            item.fallen = true;
            item.respawnTimer = 0;
          }
        } else if (item.fallen) {
          item.respawnTimer += dt;
          const fallY = item.basePos.y - Math.min(24, item.respawnTimer * 26);
          item.mesh.position.set(item.basePos.x, fallY, item.basePos.z);
          item.body.setNextKinematicTranslation({
            x: item.basePos.x,
            y: fallY,
            z: item.basePos.z,
          });

          if (item.respawnTimer >= 2.8) {
            item.triggered = false;
            item.fallen = false;
            item.timer = 0;
            item.respawnTimer = 0;
            item.mesh.position.set(item.basePos.x, item.basePos.y, item.basePos.z);
            item.mesh.material.emissive.setHex(0x1d4ed8);
            item.mesh.material.emissiveIntensity = 0.45;
            item.body.setNextKinematicTranslation(item.basePos);
          }
        }
      }
    }
  }

  syncVisuals() {
    for (const item of this.items) {
      if (item.type === 'movingBarrier') {
        const t = item.body.translation();
        item.mesh.position.set(t.x, t.y, t.z);
      } else if (item.type === 'rotatingHammer') {
        const m = item.ref;
        const t = m.body.translation();
        const r = m.body.rotation();
        m.mesh.position.set(t.x, t.y, t.z);
        m.mesh.quaternion.set(r.x, r.y, r.z, r.w);
      }
    }
  }

  clear() {
    while (this.root.children.length > 0) {
      const child = this.root.children.pop();
      child.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
      });
    }
    this.items = [];
  }
}
