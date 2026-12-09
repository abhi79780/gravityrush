import RAPIER from '@dimforge/rapier3d-compat';

let rapierReady = false;

export class PhysicsWorld {
  constructor() {
    this.world = null;
    this.eventQueue = null;
    this.colliderMap = new Map(); // colliderHandle -> metadata
    this._accumulator = 0;
    this.fixedStep = 1 / 60;
  }

  async init() {
    if (!rapierReady) {
      await RAPIER.init();
      rapierReady = true;
    }
    this.reset();
  }

  reset() {
    if (this.world) {
      this.world.free();
    }
    if (this.eventQueue) {
      this.eventQueue.free();
    }
    this.world = new RAPIER.World({ x: 0.0, y: -24.0, z: 0.0 });
    this.eventQueue = new RAPIER.EventQueue(true);
    this.colliderMap.clear();
    this._accumulator = 0;
  }

  step(dt, onCollision) {
    if (!this.world) return;
    const clampedDt = Math.min(dt, 0.05);
    this._accumulator += clampedDt;

    while (this._accumulator >= this.fixedStep) {
      this.world.step(this.eventQueue);
      if (onCollision) {
        this.eventQueue.drainCollisionEvents((handle1, handle2, started) => {
          onCollision(handle1, handle2, started);
        });
      }
      this._accumulator -= this.fixedStep;
    }
  }

  createStaticBox(pos, halfExtents, rotEuler = null, meta = null, options = {}) {
    const rbDesc = RAPIER.RigidBodyDesc.fixed().setTranslation(pos.x, pos.y, pos.z);
    if (rotEuler) {
      const q = eulerToQuat(rotEuler.x, rotEuler.y, rotEuler.z);
      rbDesc.setRotation(q);
    }
    const body = this.world.createRigidBody(rbDesc);
    const colDesc = RAPIER.ColliderDesc.cuboid(halfExtents.x, halfExtents.y, halfExtents.z)
      .setFriction(options.friction ?? 0.6)
      .setRestitution(options.restitution ?? 0.15);

    if (options.isSensor) {
      colDesc.setSensor(true);
    }
    if (options.activeEvents) {
      colDesc.setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
    }

    const collider = this.world.createCollider(colDesc, body);
    if (meta) {
      this.colliderMap.set(collider.handle, meta);
    }
    return { body, collider };
  }

  createKinematicBox(pos, halfExtents, meta = null, options = {}) {
    const rbDesc = RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(pos.x, pos.y, pos.z);
    const body = this.world.createRigidBody(rbDesc);
    const colDesc = RAPIER.ColliderDesc.cuboid(halfExtents.x, halfExtents.y, halfExtents.z)
      .setFriction(options.friction ?? 0.5)
      .setRestitution(options.restitution ?? 0.4)
      .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);

    if (options.isSensor) {
      colDesc.setSensor(true);
    }

    const collider = this.world.createCollider(colDesc, body);
    if (meta) {
      this.colliderMap.set(collider.handle, meta);
    }
    return { body, collider };
  }

  createKinematicHammer(origin, armLen, headRadius, headHalfDepth, initialAngle, meta = null) {
    const rbDesc = RAPIER.RigidBodyDesc.kinematicPositionBased()
      .setTranslation(origin.x, origin.y, origin.z)
      .setRotation(eulerToQuat(0, 0, initialAngle));
    const body = this.world.createRigidBody(rbDesc);

    // Arm collider attached relative to pivot
    const armColDesc = RAPIER.ColliderDesc.cuboid(0.22, armLen / 2, 0.22)
      .setTranslation(0, -armLen / 2, 0)
      .setFriction(0.3)
      .setRestitution(0.55)
      .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
    const armCollider = this.world.createCollider(armColDesc, body);

    // Red cylindrical/spherical head collider attached relative to pivot
    const headColDesc = RAPIER.ColliderDesc.cylinder(headHalfDepth, headRadius)
      .setTranslation(0, -armLen, 0)
      .setRotation(eulerToQuat(Math.PI / 2, 0, 0))
      .setFriction(0.3)
      .setRestitution(0.65)
      .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
    const headCollider = this.world.createCollider(headColDesc, body);

    if (meta) {
      this.colliderMap.set(armCollider.handle, meta);
      this.colliderMap.set(headCollider.handle, meta);
    }
    return { body, armCollider, headCollider };
  }

  createPlayerSphere(pos, radius) {
    const rbDesc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(pos.x, pos.y, pos.z)
      .setLinearDamping(0.25)
      .setAngularDamping(0.35)
      .setCcdEnabled(true);

    const body = this.world.createRigidBody(rbDesc);
    const colDesc = RAPIER.ColliderDesc.ball(radius)
      .setDensity(1.5)
      .setFriction(0.65)
      .setRestitution(0.18)
      .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);

    const collider = this.world.createCollider(colDesc, body);
    this.colliderMap.set(collider.handle, { type: 'player' });
    return { body, collider };
  }

  castGroundRay(pos, maxDist) {
    if (!this.world) return null;
    const ray = new RAPIER.Ray({ x: pos.x, y: pos.y, z: pos.z }, { x: 0, y: -1, z: 0 });
    return this.world.castRay(ray, maxDist, true, undefined, undefined, undefined, undefined, (col) => {
      const meta = this.colliderMap.get(col.handle);
      return !meta || (meta.type !== 'player' && meta.type !== 'gem' && meta.type !== 'finish');
    });
  }

  getMeta(handle) {
    return this.colliderMap.get(handle);
  }
}

export function eulerToQuat(rx, ry, rz) {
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

export { RAPIER };
