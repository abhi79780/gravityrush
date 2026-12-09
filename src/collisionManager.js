export class CollisionManager {
  constructor(physicsWorld) {
    this.physics = physicsWorld;
  }

  handleCollision(handle1, handle2, started, callbacks) {
    if (!started) return;
    const meta1 = this.physics.getMeta(handle1);
    const meta2 = this.physics.getMeta(handle2);
    if (!meta1 || !meta2) return;

    let other = null;
    if (meta1.type === 'player') other = meta2;
    else if (meta2.type === 'player') other = meta1;
    if (!other) return;

    if (other.type === 'gem') {
      callbacks.onGem?.(other);
    } else if (other.type === 'finish') {
      callbacks.onFinish?.();
    } else if (other.type === 'fallingPlatform') {
      if (!other.triggered && !other.fallen) {
        other.triggered = true;
        callbacks.onPlatformTouch?.(other);
      }
    } else if (other.type === 'obstacle') {
      callbacks.onObstacleHit?.(other);
    }
  }
}
