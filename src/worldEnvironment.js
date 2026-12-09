import * as THREE from 'three';

/**
 * Builds the polished low-poly Gravity Rush 3D environment:
 * - Sky dome with sun-halo atmospheric perspective
 * - Lightweight PMREM environment map for metallic reflections
 * - Layered clouds with sunlit tops and cool undersides
 * - Detailed floating islands with rock tiers, trees, crystal ruins, and animated waterfalls
 * - Distant mountain silhouettes
 * - Main Menu curved showcase track + glowing golden circular pad
 */
export class WorldEnvironment {
  constructor(scene, renderer = null) {
    this.scene = scene;
    this.renderer = renderer;
    this.root = new THREE.Group();
    this.menuShowcaseGroup = new THREE.Group();
    this.clouds = [];
    this.waterfalls = [];
    this.waterfallSplashes = [];
    this.floatingIslands = [];
    this.padRing = null;

    this._buildSky();
    this._buildLights();
    if (this.renderer) {
      this._buildEnvironmentMap();
    }
    this._buildDistantMountains();
    this._buildClouds();
    this._buildFloatingIslands();
    this._buildMenuShowcase();

    this.root.add(this.menuShowcaseGroup);
    this.scene.add(this.root);
  }

  _buildSky() {
    const skyGeo = new THREE.SphereGeometry(560, 32, 24);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x134eb8) },
        midColor: { value: new THREE.Color(0x4ba3f7) },
        horizonColor: { value: new THREE.Color(0xe0f2fe) },
        warmGlow: { value: new THREE.Color(0xfef08a) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 horizonColor;
        uniform vec3 warmGlow;
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = clamp(dir.y, -0.25, 1.0);
          vec3 col = mix(horizonColor, midColor, smoothstep(-0.06, 0.36, h));
          col = mix(col, topColor, smoothstep(0.32, 0.92, h));
          vec3 sunDir = normalize(vec3(0.42, 0.28, -0.86));
          float sunFactor = pow(max(dot(dir, sunDir), 0.0), 7.0);
          float sunCore = pow(max(dot(dir, sunDir), 0.0), 64.0);
          col = mix(col, warmGlow, sunFactor * 0.48 + sunCore * 0.45);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const sky = new THREE.Mesh(skyGeo, skyMat);
    this.root.add(sky);

    this.scene.fog = new THREE.FogExp2(0x9bd0ff, 0.0021);
  }

  _buildLights() {
    // Sky-to-ground hemisphere ambient bounce
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x2563eb, 1.15);
    this.root.add(hemi);

    this.sunLight = new THREE.DirectionalLight(0xfffbeb, 1.95);
    this.sunLight.position.set(45, 75, 35);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 220;
    const d = 45;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.root.add(this.sunLight);
    this.root.add(this.sunLight.target);

    // Cool sky rim light for crisp 3D edge separation
    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.85);
    rimLight.position.set(-45, 22, -65);
    this.root.add(rimLight);
  }

  _buildEnvironmentMap() {
    // Bake a tiny procedural sky scene into an envMap once at startup (zero runtime cost)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envScene = new THREE.Scene();
    const envGeo = new THREE.SphereGeometry(20, 16, 12);
    const envMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: `
        varying vec3 vPos;
        void main() { vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: `
        varying vec3 vPos;
        void main() {
          float y = normalize(vPos).y;
          vec3 sky = mix(vec3(0.75, 0.88, 1.0), vec3(0.08, 0.35, 0.85), smoothstep(-0.1, 0.8, y));
          vec3 ground = vec3(0.18, 0.32, 0.58);
          vec3 col = y >= 0.0 ? sky : mix(vec3(0.75, 0.88, 1.0), ground, clamp(-y * 2.0, 0.0, 1.0));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    envScene.add(new THREE.Mesh(envGeo, envMat));
    const rt = pmrem.fromScene(envScene, 0.04);
    this.scene.environment = rt.texture;
    envGeo.dispose();
    envMat.dispose();
    pmrem.dispose();
  }

  _buildDistantMountains() {
    const mountainMat = new THREE.MeshStandardMaterial({
      color: 0x6096d8,
      roughness: 0.95,
      metalness: 0.05,
      flatShading: true,
      transparent: true,
      opacity: 0.65,
    });

    const ringCount = 14;
    for (let i = 0; i < ringCount; i++) {
      const angle = (i / ringCount) * Math.PI * 2;
      const dist = 260 + (i % 3) * 35;
      const h = 45 + (i % 4) * 22;
      const r = 34 + (i % 3) * 14;
      const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), mountainMat);
      peak.position.set(Math.cos(angle) * dist, -38 + h * 0.35, Math.sin(angle) * dist - 110);
      peak.rotation.y = i * 0.9;
      this.root.add(peak);
    }
  }

  _buildClouds() {
    const cloudTopMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x93c5fd,
      emissiveIntensity: 0.12,
      roughness: 0.92,
      metalness: 0.0,
      transparent: true,
      opacity: 0.9,
    });
    const sphereGeo = new THREE.SphereGeometry(1, 10, 8);

    for (let i = 0; i < 38; i++) {
      const group = new THREE.Group();
      const puffs = 3 + Math.floor(Math.random() * 4);
      for (let p = 0; p < puffs; p++) {
        const mesh = new THREE.Mesh(sphereGeo, cloudTopMat);
        const s = 5.5 + Math.random() * 7.5;
        mesh.scale.set(s * 1.45, s * 0.62, s * 1.1);
        mesh.position.set((p - puffs / 2) * 5.6, (Math.random() - 0.5) * 2.0, (Math.random() - 0.5) * 4.2);
        group.add(mesh);
      }

      const angle = (i / 38) * Math.PI * 2;
      const radius = 85 + Math.random() * 145;
      const y = -28 + Math.random() * 52;
      group.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius - 85);
      group.userData = {
        baseX: group.position.x,
        speed: 0.5 + Math.random() * 0.8,
        phase: Math.random() * Math.PI * 2,
      };
      this.clouds.push(group);
      this.root.add(group);
    }
  }

  _buildFloatingIslands() {
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88, flatShading: true });
    const darkRockMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.92, flatShading: true });
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.78, flatShading: true });
    const grassRimMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.82, flatShading: true });
    const treeMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.82, flatShading: true });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.8,
      roughness: 0.25,
      flatShading: true,
    });
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.88,
      roughness: 0.15,
    });
    const foamMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.7,
    });

    const islandSpecs = [
      { x: -34, y: 12, z: -26, scale: 1.5, hasWaterfall: true },
      { x: 38, y: 8, z: -38, scale: 1.35, hasWaterfall: false },
      { x: -46, y: -4, z: -95, scale: 1.8, hasWaterfall: true },
      { x: 48, y: 14, z: -115, scale: 1.6, hasWaterfall: true },
      { x: -38, y: 10, z: -165, scale: 1.5, hasWaterfall: false },
      { x: 42, y: -6, z: -190, scale: 1.9, hasWaterfall: true },
      { x: 0, y: -22, z: -130, scale: 2.2, hasWaterfall: false },
      { x: -55, y: 18, z: -230, scale: 1.7, hasWaterfall: true },
      { x: 52, y: 16, z: -250, scale: 1.8, hasWaterfall: false },
    ];

    for (const spec of islandSpecs) {
      const island = new THREE.Group();

      // Main rocky inverted cone + secondary side rock spire
      const rock = new THREE.Mesh(new THREE.ConeGeometry(8, 14, 7), rockMat);
      rock.rotation.x = Math.PI;
      rock.position.y = -7;
      island.add(rock);

      const subRock = new THREE.Mesh(new THREE.ConeGeometry(4.2, 9, 6), darkRockMat);
      subRock.rotation.x = Math.PI;
      subRock.position.set(-3.6, -5.2, 2.2);
      island.add(subRock);

      // Layered grass cap
      const top = new THREE.Mesh(new THREE.CylinderGeometry(8.3, 7.6, 1.8, 9), grassMat);
      top.position.y = 0.4;
      island.add(top);

      const grassMound = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 6.4, 0.8, 7), grassRimMat);
      grassMound.position.set(-1.2, 1.3, -1.0);
      island.add(grassMound);

      // Multi-tier stylized pine trees
      for (let t = 0; t < 3; t++) {
        const tx = (Math.random() - 0.5) * 8.5;
        const tz = (Math.random() - 0.5) * 8.5;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 1.9, 6), trunkMat);
        trunk.position.set(tx, 2.1, tz);
        island.add(trunk);

        const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.55, 2.3, 6), treeMat);
        c1.position.set(tx, 3.3, tz);
        island.add(c1);

        const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.0, 6), treeMat);
        c2.position.set(tx, 4.5, tz);
        island.add(c2);
      }

      // Small glowing sky crystal accent
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), crystalMat);
      shard.scale.set(0.7, 1.6, 0.7);
      shard.position.set(-2.5, 2.5, 2.8);
      island.add(shard);

      if (spec.hasWaterfall) {
        const wf = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 22), waterMat);
        wf.position.set(4.5, -9.5, 4.5);
        wf.rotation.y = Math.PI / 4;
        island.add(wf);
        this.waterfalls.push(wf);

        const splash = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.35, 6, 12), foamMat);
        splash.rotation.x = Math.PI / 2;
        splash.position.set(4.5, -20, 4.5);
        island.add(splash);
        this.waterfallSplashes.push(splash);
      }

      island.position.set(spec.x, spec.y, spec.z);
      island.scale.setScalar(spec.scale);
      island.userData = { baseY: spec.y, phase: Math.random() * Math.PI * 2 };
      this.floatingIslands.push(island);
      this.root.add(island);
    }
  }

  _buildMenuShowcase() {
    const padGeo = new THREE.CylinderGeometry(4.2, 4.9, 0.75, 36);
    const padMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.78,
      roughness: 0.24,
    });
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.set(0, -0.37, 0);
    pad.receiveShadow = true;
    this.menuShowcaseGroup.add(pad);

    const ringGeo = new THREE.TorusGeometry(3.85, 0.2, 14, 48);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.9,
      roughness: 0.18,
    });
    this.padRing = new THREE.Mesh(ringGeo, ringMat);
    this.padRing.rotation.x = Math.PI / 2;
    this.padRing.position.y = 0.06;
    this.menuShowcaseGroup.add(this.padRing);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.2, -3),
      new THREE.Vector3(-4, 0.2, -18),
      new THREE.Vector3(-12, 1.5, -36),
      new THREE.Vector3(-6, 3.0, -58),
      new THREE.Vector3(8, 4.2, -82),
    ]);
    const trackGeo = new THREE.TubeGeometry(curve, 48, 2.6, 8, false);
    const trackMat = new THREE.MeshStandardMaterial({
      color: 0x3b4861,
      metalness: 0.55,
      roughness: 0.42,
    });
    const track = new THREE.Mesh(trackGeo, trackMat);
    track.scale.set(1.4, 0.22, 1);
    this.menuShowcaseGroup.add(track);
  }

  setMenuMode(isMenu) {
    this.menuShowcaseGroup.visible = isMenu;
  }

  setShadowQuality(quality) {
    if (quality === 'low') {
      this.sunLight.castShadow = false;
    } else if (quality === 'medium') {
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(1024, 1024);
    } else {
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(2048, 2048);
    }
  }

  update(time, playerPos = null) {
    if (playerPos) {
      this.sunLight.position.set(playerPos.x + 35, playerPos.y + 65, playerPos.z + 30);
      this.sunLight.target.position.copy(playerPos);
      this.sunLight.target.updateMatrixWorld();
    }

    for (const c of this.clouds) {
      c.position.x = c.userData.baseX + Math.sin(time * 0.08 * c.userData.speed + c.userData.phase) * 8;
    }

    for (const isl of this.floatingIslands) {
      isl.position.y = isl.userData.baseY + Math.sin(time * 0.45 + isl.userData.phase) * 1.1;
    }

    for (let i = 0; i < this.waterfallSplashes.length; i++) {
      const s = 0.85 + Math.sin(time * 4.5 + i) * 0.2;
      this.waterfallSplashes[i].scale.setScalar(s);
    }

    if (this.padRing && this.menuShowcaseGroup.visible) {
      this.padRing.material.emissiveIntensity = 1.45 + Math.sin(time * 2.5) * 0.45;
    }
  }
}
