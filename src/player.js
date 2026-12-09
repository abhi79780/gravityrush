import * as THREE from 'three';

function createEnergyBallTextures() {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = 512;
  colorCanvas.height = 512;
  const ctx = colorCanvas.getContext('2d');

  // Brushed chrome & gunmetal base
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#94a3b8');
  grad.addColorStop(0.35, '#334155');
  grad.addColorStop(0.65, '#1e293b');
  grad.addColorStop(1, '#64748b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle metallic panel seams
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, 256);
  ctx.lineTo(512, 256);
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 512);
  ctx.stroke();

  // Glowing cyan energy lines
  ctx.strokeStyle = '#7dd3fc';
  ctx.shadowColor = '#0ea5e9';
  ctx.shadowBlur = 18;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(256, 256, 152, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.bezierCurveTo(180, 165, 330, 345, 512, 384);
  ctx.moveTo(0, 384);
  ctx.bezierCurveTo(180, 345, 330, 165, 512, 128);
  ctx.stroke();

  // Emissive map
  const emissiveCanvas = document.createElement('canvas');
  emissiveCanvas.width = 512;
  emissiveCanvas.height = 512;
  const ectx = emissiveCanvas.getContext('2d');
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, 512, 512);

  ectx.strokeStyle = '#38bdf8';
  ectx.shadowColor = '#38bdf8';
  ectx.shadowBlur = 24;
  ectx.lineWidth = 12;
  ectx.beginPath();
  ectx.arc(256, 256, 152, 0, Math.PI * 2);
  ectx.stroke();

  ectx.lineWidth = 8;
  ectx.beginPath();
  ectx.moveTo(0, 128);
  ectx.bezierCurveTo(180, 165, 330, 345, 512, 384);
  ectx.moveTo(0, 384);
  ectx.bezierCurveTo(180, 345, 330, 165, 512, 128);
  ectx.stroke();

  return {
    colorMap: new THREE.CanvasTexture(colorCanvas),
    emissiveMap: new THREE.CanvasTexture(emissiveCanvas),
  };
}

export class PlayerBall {
  constructor(scene) {
    this.scene = scene;
    this.radius = 0.85;
    this.body = null;
    this.collider = null;

    const { colorMap, emissiveMap } = createEnergyBallTextures();

    const geo = new THREE.SphereGeometry(this.radius, 36, 36);
    const mat = new THREE.MeshStandardMaterial({
      map: colorMap,
      emissive: new THREE.Color(0x38bdf8),
      emissiveMap,
      emissiveIntensity: 2.0,
      metalness: 0.92,
      roughness: 0.14,
      envMapIntensity: 1.45,
    });

    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.scene.add(this.mesh);

    this.glowLight = new THREE.PointLight(0x38bdf8, 1.8, 7);
    this.mesh.add(this.glowLight);

    // Smooth glowing ribbon trail (triangle strip)
    this.trailCount = 24;
    this.trailPositions = Array.from({ length: this.trailCount }, () => new THREE.Vector3(0, 0, 0));
    const ribbonGeo = new THREE.BufferGeometry();
    const ribbonVerts = new Float32Array(this.trailCount * 2 * 3);
    const ribbonAlphas = new Float32Array(this.trailCount * 2);
    ribbonGeo.setAttribute('position', new THREE.BufferAttribute(ribbonVerts, 3));
    ribbonGeo.setAttribute('aAlpha', new THREE.BufferAttribute(ribbonAlphas, 1));

    const indices = [];
    for (let i = 0; i < this.trailCount - 1; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
    ribbonGeo.setIndex(indices);

    const ribbonMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color(0x7dd3fc) },
        uOpacity: { value: 0.65 },
      },
      vertexShader: `
        attribute float aAlpha;
        varying float vAlpha;
        void main() {
          vAlpha = aAlpha;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying float vAlpha;
        void main() {
          gl_FragColor = vec4(uColor, vAlpha * uOpacity);
        }
      `,
    });

    this.trailLine = new THREE.Mesh(ribbonGeo, ribbonMat);
    this.trailLine.frustumCulled = false;
    this.scene.add(this.trailLine);

    this.input = {
      left: false,
      right: false,
      dragSteer: 0,
      jumpQueued: false,
    };
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.isGrounded = false;
    this._wasGrounded = true;
    this._prevVy = 0;
    this.currentSpeed = 0;
    this.spawnPos = { x: 0, y: 1.5, z: -3 };
  }

  attachPhysics(physicsWorld, startPos) {
    this.spawnPos = { ...startPos };
    const { body, collider } = physicsWorld.createPlayerSphere(startPos, this.radius);
    this.body = body;
    this.collider = collider;
    this.resetTo(startPos);
  }

  resetTo(pos) {
    if (this.body) {
      this.body.setTranslation(pos, true);
      this.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      this.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    }
    this.mesh.position.set(pos.x, pos.y, pos.z);
    for (let i = 0; i < this.trailCount; i++) {
      this.trailPositions[i].set(pos.x, pos.y - 0.52, pos.z);
    }
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this._wasGrounded = true;
    this._prevVy = 0;
    this.currentSpeed = 0;
  }

  queueJump() {
    this.jumpBufferTimer = 0.15;
  }

  setMenuShowcasePose(time) {
    this.mesh.visible = true;
    this.trailLine.visible = false;
    this.mesh.position.set(0, this.radius + 0.08 + Math.sin(time * 2.0) * 0.04, 0);
    this.mesh.rotation.y = time * 0.45;
    this.mesh.rotation.x = Math.sin(time * 0.7) * 0.1;
  }

  update(dt, physicsWorld, sensitivity = 1.0, onJump = null, onLand = null) {
    if (!this.body) return;
    this.trailLine.visible = true;

    const pos = this.body.translation();
    const vel = this.body.linvel();

    const hit = physicsWorld.castGroundRay(pos, this.radius + 0.22);
    this.isGrounded = Boolean(hit);

    if (this.isGrounded && !this._wasGrounded && this._prevVy < -4.5) {
      onLand?.(Math.min(1, Math.abs(this._prevVy) / 16));
    }
    this._wasGrounded = this.isGrounded;
    this._prevVy = vel.y;

    if (this.isGrounded) {
      this.coyoteTimer = 0.12;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    const targetForwardSpeed = -18.5;
    const forwardDiff = targetForwardSpeed - vel.z;
    const forwardAccel = this.isGrounded ? 36 : 16;
    const impulseZ = Math.max(-forwardAccel * dt, Math.min(forwardAccel * dt, forwardDiff)) * 2.2;

    let steer = 0;
    if (this.input.left) steer -= 1;
    if (this.input.right) steer += 1;
    if (Math.abs(this.input.dragSteer) > 0.02) {
      steer += this.input.dragSteer;
    }
    steer = Math.max(-1.2, Math.min(1.2, steer));

    const maxLateralSpeed = 12.0 * sensitivity;
    const targetVx = steer * maxLateralSpeed;
    const lateralAccel = this.isGrounded ? 42 : 24;
    const impulseX = (targetVx - vel.x) * Math.min(1, lateralAccel * dt) * 1.9;

    this.body.applyImpulse({ x: impulseX, y: 0, z: impulseZ }, true);

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.body.setLinvel({ x: vel.x, y: 12.2, z: vel.z }, true);
      this.jumpBufferTimer = 0;
      this.coyoteTimer = 0;
      if (onJump) onJump();
    }

    const newPos = this.body.translation();
    const newRot = this.body.rotation();
    const newVel = this.body.linvel();
    this.currentSpeed = Math.hypot(newVel.x, newVel.z);

    this.mesh.position.set(newPos.x, newPos.y, newPos.z);
    this.mesh.quaternion.set(newRot.x, newRot.y, newRot.z, newRot.w);

    // Speed-reactive trail opacity & width
    const speedFactor = Math.min(1, this.currentSpeed / 18);
    this.trailLine.material.uniforms.uOpacity.value = 0.15 + speedFactor * 0.58;

    this.trailPositions.pop();
    this.trailPositions.unshift(new THREE.Vector3(newPos.x, newPos.y - 0.52, newPos.z + 0.35));

    const verts = this.trailLine.geometry.attributes.position.array;
    const alphas = this.trailLine.geometry.attributes.aAlpha.array;

    for (let i = 0; i < this.trailCount; i++) {
      const t = 1 - i / (this.trailCount - 1);
      const halfW = 0.48 * t * (0.4 + 0.6 * speedFactor);
      const p = this.trailPositions[i];
      const zOff = i * 0.12;

      const idx = i * 6;
      verts[idx] = p.x - halfW;
      verts[idx + 1] = p.y;
      verts[idx + 2] = p.z + zOff;

      verts[idx + 3] = p.x + halfW;
      verts[idx + 4] = p.y;
      verts[idx + 5] = p.z + zOff;

      alphas[i * 2] = t * t;
      alphas[i * 2 + 1] = t * t;
    }
    this.trailLine.geometry.attributes.position.needsUpdate = true;
    this.trailLine.geometry.attributes.aAlpha.needsUpdate = true;
  }

  getPosition() {
    return this.mesh.position;
  }
}
