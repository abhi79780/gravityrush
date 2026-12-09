/**
 * 10 handcrafted playable levels with progressive difficulty,
 * varied track widths, gaps, ramps, moving barriers, rotating hammers,
 * falling platforms, and gem layouts.
 *
 * Coordinate convention:
 * - Track progresses along -Z (forward is -Z, left is -X, right is +X, up is +Y).
 */

function buildLevel({
  id,
  name,
  themeColor,
  segments,
  obstacles,
  gems,
  rings,
  starThresholds,
}) {
  const lastSeg = segments[segments.length - 1];
  const finishZ = lastSeg.zEnd + 3;
  const finishY = lastSeg.yEnd ?? lastSeg.y ?? 0;
  const finishX = lastSeg.x ?? 0;

  return {
    id,
    name,
    themeColor,
    startPos: { x: segments[0].x ?? 0, y: (segments[0].y ?? 0) + 1.2, z: segments[0].zStart - 3 },
    finishPos: { x: finishX, y: finishY, z: finishZ },
    totalLength: Math.abs(finishZ - (segments[0].zStart - 3)),
    segments,
    obstacles,
    gems,
    rings,
    totalGemsInLevel: gems.length,
    starThresholds,
  };
}

function lineGems(startX, y, startZ, endZ, count, offsetX = 0) {
  const list = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    list.push({
      x: startX + offsetX * Math.sin(t * Math.PI),
      y: y + 0.85,
      z: startZ + (endZ - startZ) * t,
    });
  }
  return list;
}

function arcGems(x, baseY, startZ, endZ, count, peakHeight = 2.4) {
  const list = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const arc = Math.sin(t * Math.PI) * peakHeight;
    list.push({
      x,
      y: baseY + 0.85 + arc,
      z: startZ + (endZ - startZ) * t,
    });
  }
  return list;
}

export const LEVELS = [
  // LEVEL 1: Skyway Intro — Wide track, gentle jumps, first gems & static hazard
  buildLevel({
    id: 1,
    name: 'Skyway Intro',
    themeColor: '#38bdf8',
    segments: [
      { x: 0, y: 0, zStart: 0, zEnd: -45, width: 8, rails: true },
      // Small jump gap
      { x: 0, y: 0, zStart: -50, zEnd: -95, width: 8, rails: true },
      { x: 0, y: 0, zStart: -100, zEnd: -140, width: 8, rails: true },
    ],
    obstacles: [
      { type: 'hazardBlock', x: 0, y: 0.65, z: -32, width: 2.2, height: 1.3, depth: 1.5 },
      { type: 'hazardBlock', x: -2.2, y: 0.65, z: -72, width: 2.2, height: 1.3, depth: 1.5 },
      { type: 'hazardBlock', x: 2.2, y: 0.65, z: -82, width: 2.2, height: 1.3, depth: 1.5 },
    ],
    gems: [
      ...lineGems(0, 0, -10, -24, 5),
      ...arcGems(0, 0, -45, -50, 3, 2.0),
      ...lineGems(2.0, 0, -60, -76, 4),
      ...lineGems(-1.8, 0, -108, -130, 5),
    ],
    rings: [{ x: 0, y: 0, z: -20 }, { x: 0, y: 0, z: -115 }],
    starThresholds: { twoStarTime: 35, threeStarTime: 24, threeStarGems: 12 },
  }),

  // LEVEL 2: Cloud Bridges — Narrower bridge + moving barriers
  buildLevel({
    id: 2,
    name: 'Cloud Bridges',
    themeColor: '#60a5fa',
    segments: [
      { x: 0, y: 0, zStart: 0, zEnd: -40, width: 7.5, rails: true },
      { x: 0, y: 0, zStart: -45, zEnd: -85, width: 4.5, rails: false }, // narrow bridge
      { x: 0, y: 0, zStart: -90, zEnd: -155, width: 7.5, rails: true },
    ],
    obstacles: [
      { type: 'movingBarrier', x: 0, y: 0.75, z: -28, width: 2.6, height: 1.5, depth: 1.2, range: 2.4, speed: 1.8 },
      { type: 'movingBarrier', x: 0, y: 0.75, z: -110, width: 2.8, height: 1.5, depth: 1.2, range: 2.4, speed: 2.2 },
      { type: 'hazardBlock', x: 0, y: 0.65, z: -135, width: 2.4, height: 1.3, depth: 1.5 },
    ],
    gems: [
      ...lineGems(0, 0, -10, -22, 4),
      ...lineGems(0, 0, -50, -80, 6),
      ...arcGems(0, 0, -85, -90, 3, 2.1),
      ...lineGems(-2, 0, -102, -124, 5, 3.5),
    ],
    rings: [{ x: 0, y: 0, z: -45 }, { x: 0, y: 0, z: -120 }],
    starThresholds: { twoStarTime: 38, threeStarTime: 26, threeStarGems: 13 },
  }),

  // LEVEL 3: Rotating Gates — Matches Gameplay HUD reference!
  buildLevel({
    id: 3,
    name: 'Rotating Gates',
    themeColor: '#3b82f6',
    segments: [
      { x: 0, y: 0, zStart: 0, zEnd: -55, width: 8, rails: true },
      { x: 0, y: 0, zStart: -60, zEnd: -115, width: 7.5, rails: true },
      { x: 0, y: 0.8, zStart: -120, zEnd: -175, width: 7.5, rails: true },
    ],
    obstacles: [
      { type: 'rotatingHammer', x: 0, y: 2.4, z: -26, armLength: 3.6, speed: 1.9 },
      { type: 'hazardBlock', x: -2.5, y: 0.65, z: -42, width: 2.0, height: 1.3, depth: 1.4 },
      { type: 'rotatingHammer', x: 0, y: 2.4, z: -78, armLength: 3.6, speed: -2.2 },
      { type: 'movingBarrier', x: 0, y: 0.75, z: -98, width: 2.8, height: 1.5, depth: 1.2, range: 2.5, speed: 2.4 },
      { type: 'rotatingHammer', x: 0, y: 3.2, z: -145, armLength: 3.6, speed: 2.5 },
    ],
    gems: [
      ...lineGems(0, 0, -8, -20, 4),
      ...lineGems(2.2, 0, -34, -48, 4),
      ...arcGems(0, 0, -55, -60, 3, 2.2),
      ...lineGems(0, 0, -68, -90, 5, 2.0),
      ...arcGems(0, 0.4, -115, -120, 3, 2.4),
      ...lineGems(0, 0.8, -128, -162, 6),
    ],
    rings: [{ x: 0, y: 0, z: -36 }, { x: 0, y: 0, z: -88 }, { x: 0, y: 0.8, z: -155 }],
    starThresholds: { twoStarTime: 42, threeStarTime: 29, threeStarGems: 18 },
  }),

  // LEVEL 4: Cascade Drops — Falling platforms + elevated hops
  buildLevel({
    id: 4,
    name: 'Cascade Drops',
    themeColor: '#2563eb',
    segments: [
      { x: 0, y: 0, zStart: 0, zEnd: -38, width: 7.5, rails: true },
      { x: 0, y: 0, zStart: -82, zEnd: -130, width: 7.5, rails: true },
      { x: 0, y: 0, zStart: -136, zEnd: -185, width: 7.5, rails: true },
    ],
    obstacles: [
      // Bridge of falling platforms between -40 and -80
      { type: 'fallingPlatform', x: 0, y: 0, z: -44, width: 5.2, depth: 8 },
      { type: 'fallingPlatform', x: 0, y: 0, z: -56, width: 5.2, depth: 8 },
      { type: 'fallingPlatform', x: 0, y: 0, z: -68, width: 5.2, depth: 8 },
      { type: 'movingBarrier', x: 0, y: 0.75, z: -98, width: 2.8, height: 1.5, depth: 1.2, range: 2.5, speed: 2.4 },
      { type: 'rotatingHammer', x: 0, y: 2.4, z: -155, armLength: 3.6, speed: 2.4 },
    ],
    gems: [
      ...lineGems(0, 0, -10, -30, 5),
      ...lineGems(0, 0, -44, -70, 5),
      ...lineGems(-2, 0, -90, -120, 5, 3.0),
      ...arcGems(0, 0, -130, -136, 3, 2.3),
      ...lineGems(0, 0, -145, -172, 5),
    ],
    rings: [{ x: 0, y: 0, z: -22 }, { x: 0, y: 0, z: -110 }],
    starThresholds: { twoStarTime: 44, threeStarTime: 30, threeStarGems: 16 },
  }),

  // LEVEL 5: Twin Lanes — Offset platforms requiring lateral jumps
  buildLevel({
    id: 5,
    name: 'Twin Lanes',
    themeColor: '#0284c7',
    segments: [
      { x: 0, y: 0, zStart: 0, zEnd: -36, width: 7.5, rails: true },
      { x: -3.2, y: 0, zStart: -41, zEnd: -76, width: 4.5, rails: true },
      { x: 3.2, y: 0, zStart: -81, zEnd: -116, width: 4.5, rails: true },
      { x: 0, y: 0, zStart: -122, zEnd: -180, width: 8, rails: true },
    ],
    obstacles: [
      { type: 'hazardBlock', x: 0, y: 0.65, z: -24, width: 2.4, height: 1.3, depth: 1.5 },
      { type: 'movingBarrier', x: -3.2, y: 0.75, z: -58, width: 2.0, height: 1.5, depth: 1.2, range: 1.2, speed: 2.2 },
      { type: 'movingBarrier', x: 3.2, y: 0.75, z: -98, width: 2.0, height: 1.5, depth: 1.2, range: 1.2, speed: -2.2 },
      { type: 'rotatingHammer', x: 0, y: 2.4, z: -146, armLength: 3.8, speed: 2.6 },
    ],
    gems: [
      ...lineGems(-1.5, 0, -10, -28, 4),
      ...lineGems(-3.2, 0, -46, -70, 5),
      ...lineGems(3.2, 0, -86, -110, 5),
      ...lineGems(0, 0, -132, -168, 6, 2.5),
    ],
    rings: [{ x: -3.2, y: 0, z: -50 }, { x: 3.2, y: 0, z: -90 }, { x: 0, y: 0, z: -160 }],
    starThresholds: { twoStarTime: 46, threeStarTime: 32, threeStarGems: 15 },
  }),

  // LEVEL 6: Ramp Rush — Elevated ramps & mid-air gem arcs
  buildLevel({
    id: 6,
    name: 'Ramp Rush',
    themeColor: '#6366f1',
    segments: [
      { x: 0, y: 0, zStart: 0, zEnd: -38, width: 7.5, rails: true },
      { x: 0, y: 0, yEnd: 3.5, zStart: -38, zEnd: -60, width: 7.5, rails: true }, // ramp up
      { x: 0, y: 3.5, zStart: -68, zEnd: -115, width: 6.5, rails: true },
      { x: 0, y: 3.5, yEnd: 0, zStart: -115, zEnd: -140, width: 7.5, rails: true }, // ramp down
      { x: 0, y: 0, zStart: -146, zEnd: -195, width: 7.5, rails: true },
    ],
    obstacles: [
      { type: 'movingBarrier', x: 0, y: 0.75, z: -24, width: 2.8, height: 1.5, depth: 1.2, range: 2.4, speed: 2.5 },
      { type: 'rotatingHammer', x: 0, y: 5.9, z: -90, armLength: 3.2, speed: 2.7 },
      { type: 'fallingPlatform', x: 0, y: 0, z: -158, width: 5.5, depth: 8 },
      { type: 'hazardBlock', x: 0, y: 0.65, z: -178, width: 2.6, height: 1.3, depth: 1.5 },
    ],
    gems: [
      ...lineGems(0, 0, -10, -32, 4),
      ...arcGems(0, 3.5, -60, -68, 4, 2.8),
      ...lineGems(0, 3.5, -76, -108, 5, 2.0),
      ...lineGems(0, 0, -152, -186, 6),
    ],
    rings: [{ x: 0, y: 3.5, z: -76 }, { x: 0, y: 0, z: -170 }],
    starThresholds: { twoStarTime: 48, threeStarTime: 34, threeStarGems: 15 },
  }),

  // LEVEL 7: Gauntlet Spire — Tighter timing with alternating hammers & barriers
  buildLevel({
    id: 7,
    name: 'Gauntlet Spire',
    themeColor: '#4f46e5',
    segments: [
      { x: 0, y: 0, zStart: 0, zEnd: -55, width: 7, rails: true },
      { x: 0, y: 0, zStart: -61, zEnd: -105, width: 4.2, rails: false },
      { x: 0, y: 0, zStart: -111, zEnd: -190, width: 7, rails: true },
    ],
    obstacles: [
      { type: 'rotatingHammer', x: 0, y: 2.3, z: -22, armLength: 3.3, speed: 2.8 },
      { type: 'rotatingHammer', x: 0, y: 2.3, z: -40, armLength: 3.3, speed: -2.8 },
      { type: 'hazardBlock', x: 0, y: 0.65, z: -82, width: 1.8, height: 1.3, depth: 1.4 },
      { type: 'movingBarrier', x: 0, y: 0.75, z: -126, width: 2.8, height: 1.5, depth: 1.2, range: 2.2, speed: 2.9 },
      { type: 'movingBarrier', x: 0, y: 0.75, z: -148, width: 2.8, height: 1.5, depth: 1.2, range: 2.2, speed: -2.9 },
      { type: 'rotatingHammer', x: 0, y: 2.3, z: -170, armLength: 3.3, speed: 3.0 },
    ],
    gems: [
      ...lineGems(0, 0, -8, -48, 6, 2.2),
      ...arcGems(0, 0, -55, -61, 3, 2.3),
      ...lineGems(0, 0, -68, -98, 5),
      ...lineGems(0, 0, -118, -178, 7, 2.0),
    ],
    rings: [{ x: 0, y: 0, z: -31 }, { x: 0, y: 0, z: -138 }],
    starThresholds: { twoStarTime: 50, threeStarTime: 35, threeStarGems: 16 },
  }),

  // LEVEL 8: Sky Islands Hop — Series of falling platforms & narrow ledges
  buildLevel({
    id: 8,
    name: 'Sky Islands Hop',
    themeColor: '#7c3aed',
    segments: [
      { x: 0, y: 0, zStart: 0, zEnd: -34, width: 7, rails: true },
      { x: 0, y: 0, zStart: -90, zEnd: -130, width: 6, rails: true },
      { x: 0, y: 0, zStart: -180, zEnd: -215, width: 7, rails: true },
    ],
    obstacles: [
      { type: 'fallingPlatform', x: -1.8, y: 0, z: -41, width: 4.5, depth: 8 },
      { type: 'fallingPlatform', x: 1.8, y: 0, z: -55, width: 4.5, depth: 8 },
      { type: 'fallingPlatform', x: -1.5, y: 0, z: -69, width: 4.5, depth: 8 },
      { type: 'fallingPlatform', x: 0, y: 0, z: -81, width: 4.5, depth: 7 },
      { type: 'rotatingHammer', x: 0, y: 2.3, z: -110, armLength: 3.0, speed: 2.9 },
      { type: 'fallingPlatform', x: 0, y: 0, z: -140, width: 4.5, depth: 8 },
      { type: 'fallingPlatform', x: 2.0, y: 0, z: -155, width: 4.5, depth: 8 },
      { type: 'fallingPlatform', x: 0, y: 0, z: -169, width: 4.5, depth: 8 },
      { type: 'movingBarrier', x: 0, y: 0.75, z: -196, width: 2.6, height: 1.5, depth: 1.2, range: 2.2, speed: 3.1 },
    ],
    gems: [
      ...lineGems(0, 0, -10, -28, 4),
      { x: -1.8, y: 0.85, z: -41 },
      { x: 1.8, y: 0.85, z: -55 },
      { x: -1.5, y: 0.85, z: -69 },
      ...lineGems(0, 0, -96, -124, 5),
      { x: 0, y: 0.85, z: -140 },
      { x: 2.0, y: 0.85, z: -155 },
      { x: 0, y: 0.85, z: -169 },
      ...lineGems(0, 0, -186, -206, 4),
    ],
    rings: [{ x: 0, y: 0, z: -98 }, { x: 0, y: 0, z: -188 }],
    starThresholds: { twoStarTime: 55, threeStarTime: 39, threeStarGems: 15 },
  }),

  // LEVEL 9: Hyper Velocity — Fast ramps, dual barriers, narrow sections
  buildLevel({
    id: 9,
    name: 'Hyper Velocity',
    themeColor: '#9333ea',
    segments: [
      { x: 0, y: 0, zStart: 0, zEnd: -40, width: 7, rails: true },
      { x: 0, y: 0, yEnd: 4, zStart: -40, zEnd: -65, width: 6.5, rails: true },
      { x: 0, y: 4, zStart: -72, zEnd: -125, width: 5, rails: false },
      { x: 0, y: 0, zStart: -134, zEnd: -210, width: 7.5, rails: true },
    ],
    obstacles: [
      { type: 'movingBarrier', x: 0, y: 0.75, z: -24, width: 2.6, height: 1.5, depth: 1.2, range: 2.4, speed: 3.2 },
      { type: 'rotatingHammer', x: 0, y: 6.3, z: -90, armLength: 2.8, speed: 3.2 },
      { type: 'movingBarrier', x: 0, y: 4.75, z: -110, width: 2.0, height: 1.5, depth: 1.2, range: 1.5, speed: -3.0 },
      { type: 'rotatingHammer', x: 0, y: 2.3, z: -152, armLength: 3.5, speed: 3.2 },
      { type: 'movingBarrier', x: 0, y: 0.75, z: -172, width: 2.8, height: 1.5, depth: 1.2, range: 2.4, speed: 3.3 },
      { type: 'rotatingHammer', x: 0, y: 2.3, z: -192, armLength: 3.5, speed: -3.2 },
    ],
    gems: [
      ...lineGems(0, 0, -10, -34, 5),
      ...arcGems(0, 4, -65, -72, 4, 2.8),
      ...lineGems(0, 4, -80, -118, 6),
      ...lineGems(0, 0, -142, -200, 7, 2.4),
    ],
    rings: [{ x: 0, y: 4, z: -80 }, { x: 0, y: 0, z: -162 }],
    starThresholds: { twoStarTime: 56, threeStarTime: 40, threeStarGems: 17 },
  }),

  // LEVEL 10: Gravity Summit — The grand finale combining all mechanics!
  buildLevel({
    id: 10,
    name: 'Gravity Summit',
    themeColor: '#f59e0b',
    segments: [
      { x: 0, y: 0, zStart: 0, zEnd: -45, width: 7.5, rails: true },
      { x: 0, y: 0, zStart: -82, zEnd: -125, width: 4.5, rails: false },
      { x: 0, y: 0, yEnd: 4, zStart: -125, zEnd: -150, width: 6.5, rails: true },
      { x: 0, y: 4, zStart: -158, zEnd: -230, width: 7.5, rails: true },
    ],
    obstacles: [
      { type: 'rotatingHammer', x: 0, y: 2.3, z: -20, armLength: 3.4, speed: 3.1 },
      { type: 'movingBarrier', x: 0, y: 0.75, z: -36, width: 2.8, height: 1.5, depth: 1.2, range: 2.4, speed: 3.2 },
      { type: 'fallingPlatform', x: -1.5, y: 0, z: -52, width: 4.5, depth: 8 },
      { type: 'fallingPlatform', x: 1.5, y: 0, z: -65, width: 4.5, depth: 8 },
      { type: 'fallingPlatform', x: 0, y: 0, z: -76, width: 4.5, depth: 7 },
      { type: 'rotatingHammer', x: 0, y: 2.3, z: -102, armLength: 2.6, speed: -3.4 },
      { type: 'movingBarrier', x: 0, y: 4.75, z: -174, width: 2.8, height: 1.5, depth: 1.2, range: 2.4, speed: 3.4 },
      { type: 'rotatingHammer', x: 0, y: 6.3, z: -194, armLength: 3.5, speed: 3.4 },
      { type: 'movingBarrier', x: 0, y: 4.75, z: -214, width: 2.8, height: 1.5, depth: 1.2, range: 2.4, speed: -3.5 },
    ],
    gems: [
      ...lineGems(0, 0, -10, -40, 5, 2.0),
      { x: -1.5, y: 0.85, z: -52 },
      { x: 1.5, y: 0.85, z: -65 },
      { x: 0, y: 0.85, z: -76 },
      ...lineGems(0, 0, -88, -120, 5),
      ...arcGems(0, 4, -150, -158, 4, 2.8),
      ...lineGems(0, 4, -166, -220, 7, 2.4),
    ],
    rings: [
      { x: 0, y: 0, z: -28 },
      { x: 0, y: 0, z: -112 },
      { x: 0, y: 4, z: -184 },
    ],
    starThresholds: { twoStarTime: 62, threeStarTime: 44, threeStarGems: 19 },
  }),
];

export function getLevelById(id) {
  return LEVELS.find((lvl) => lvl.id === id) || LEVELS[0];
}
