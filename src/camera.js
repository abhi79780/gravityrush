import * as THREE from 'three';

export class GameCamera {
  constructor(aspect) {
    this.baseFov = 60;
    this.camera = new THREE.PerspectiveCamera(this.baseFov, aspect, 0.1, 800);
    this.currentPos = new THREE.Vector3(0, 4.5, 8);
    this.currentLookAt = new THREE.Vector3(0, 1, -5);
    this.shakeTimer = 0;
    this.shakeDuration = 0.22;
    this.shakeIntensity = 0;
  }

  triggerShake(intensity = 0.28, duration = 0.22) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeDuration = duration;
    this.shakeTimer = duration;
  }

  setAspect(aspect) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  updateMenu(time) {
    const targetPos = new THREE.Vector3(Math.sin(time * 0.15) * 1.4, 3.1, 7.2);
    const targetLook = new THREE.Vector3(0, 1.2, -12);
    this.currentPos.lerp(targetPos, 0.08);
    this.currentLookAt.lerp(targetLook, 0.08);
    this.camera.position.copy(this.currentPos);
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const decay = this.shakeTimer / Math.max(0.01, this.shakeDuration);
      const mag = this.shakeIntensity * decay;
      this.camera.position.x += (Math.random() - 0.5) * mag;
      this.camera.position.y += (Math.random() - 0.5) * mag;
      if (this.shakeTimer === 0) this.shakeIntensity = 0;
    }
    this.camera.lookAt(this.currentLookAt);
  }

  updateScenic(time) {
    const targetPos = new THREE.Vector3(Math.sin(time * 0.12) * 12, 14, 18);
    const targetLook = new THREE.Vector3(0, 4, -80);
    this.currentPos.lerp(targetPos, 0.04);
    this.currentLookAt.lerp(targetLook, 0.04);
    this.camera.position.copy(this.currentPos);
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const decay = this.shakeTimer / Math.max(0.01, this.shakeDuration);
      const mag = this.shakeIntensity * decay;
      this.camera.position.x += (Math.random() - 0.5) * mag;
      this.camera.position.y += (Math.random() - 0.5) * mag;
      if (this.shakeTimer === 0) this.shakeIntensity = 0;
    }
    this.camera.lookAt(this.currentLookAt);
  }

  snapToGameplay(playerPos) {
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
    this.currentPos.set(playerPos.x, playerPos.y + 4.4, playerPos.z + 8.5);
    this.currentLookAt.set(playerPos.x, playerPos.y + 0.8, playerPos.z - 8);
    this.camera.position.copy(this.currentPos);
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const decay = this.shakeTimer / Math.max(0.01, this.shakeDuration);
      const mag = this.shakeIntensity * decay;
      this.camera.position.x += (Math.random() - 0.5) * mag;
      this.camera.position.y += (Math.random() - 0.5) * mag;
      if (this.shakeTimer === 0) this.shakeIntensity = 0;
    }
    this.camera.lookAt(this.currentLookAt);
  }

  updateGameplay(dt, playerPos, speed = 0) {
    const followLerp = 1 - Math.exp(-9.0 * dt);
    const lookLerp = 1 - Math.exp(-13.0 * dt);

    const desiredPos = new THREE.Vector3(
      playerPos.x * 0.85,
      playerPos.y + 4.35,
      playerPos.z + 8.5
    );
    const desiredLook = new THREE.Vector3(
      playerPos.x * 0.9,
      playerPos.y + 0.85,
      playerPos.z - 8.8
    );

    this.currentPos.lerp(desiredPos, followLerp);
    this.currentLookAt.lerp(desiredLook, lookLerp);

    // Subtle speed-based FOV punch
    const targetFov = this.baseFov + Math.min(6, (speed / 20) * 5.5);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov += (targetFov - this.camera.fov) * (1 - Math.exp(-6 * dt));
      this.camera.updateProjectionMatrix();
    }

    this.camera.position.copy(this.currentPos);
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const decay = this.shakeTimer / Math.max(0.01, this.shakeDuration);
      const mag = this.shakeIntensity * decay;
      this.camera.position.x += (Math.random() - 0.5) * mag;
      this.camera.position.y += (Math.random() - 0.5) * mag;
      if (this.shakeTimer === 0) this.shakeIntensity = 0;
    }
    this.camera.lookAt(this.currentLookAt);
  }
}
