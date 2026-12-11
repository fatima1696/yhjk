import * as THREE from 'three';
import { setupLighting } from './toon.js';
import {
  createCharacter,
  resetCharacterPose,
  applySquashStretch,
  applyBreathing,
  setExpression,
  poseWalk,
  poseJog,
  clamp01,
  remap,
  lerp,
  easeInOutCubic,
  easeOutCubic,
  easeOutBack,
} from './character.js';
import {
  createBreathPuff,
  createImpactStars,
  createSweatDrops,
  createMergeGlow,
  createPopupLabel3D,
  renderCaptionsHUD,
} from './fx.js';
import {
  buildBedroomSet,
  buildOfficeSet,
  buildLivingRoomSet,
  buildWorkshopSet,
  buildGardenSet,
} from './environments.js';

// ---------------------------------------------------------------------------
// Renderer, Scene, Camera & 1080x1920 HUD Initialization
// ---------------------------------------------------------------------------
const WIDTH = 1080;
const HEIGHT = 1920;

const webglCanvas = document.getElementById('webgl');
const hudCanvas = document.getElementById('hud');
const hudCtx = hudCanvas.getContext('2d');

const renderer = new THREE.WebGLRenderer({
  canvas: webglCanvas,
  antialias: true,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
});
renderer.setSize(WIDTH, HEIGHT, false);
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bd7ff);

const camera = new THREE.PerspectiveCamera(42, WIDTH / HEIGHT, 0.1, 80);
const lights = setupLighting(scene);

// ---------------------------------------------------------------------------
// Build All 5 Densely Dressed Diorama Sets
// ---------------------------------------------------------------------------
const sets = {
  bedroom: buildBedroomSet(),
  office: buildOfficeSet(),
  living: buildLivingRoomSet(),
  workshop: buildWorkshopSet(),
  garden: buildGardenSet(),
};

Object.values(sets).forEach((s) => {
  scene.add(s.group);
  s.group.visible = false;
});

// ---------------------------------------------------------------------------
// Build Multi-Part 3D Character Rigs & FX Instances
// ---------------------------------------------------------------------------
const hero = createCharacter('main');
const heroMirror = createCharacter('main'); // True 3D reflection duplicate behind mirror glass
const blueClone = createCharacter('clone');
const rogers = createCharacter('rogers');

scene.add(hero.root, heroMirror.root, blueClone.root, rogers.root);

const fx = {
  headStars: createImpactStars(5),
  spillStars: createImpactStars(5),
  sweatDrops: createSweatDrops(6),
  breathPuff: createBreathPuff(),
  mergeGlow: createMergeGlow(),
  labels: {
    backwards: createPopupLabel3D('BACKWARDS?', {
      bg: '#ffd43b',
      accent: '#fff5bf',
      fg: '#141821',
      width: 0.94,
      height: 0.28,
    }),
    stuck: createPopupLabel3D('STUCK', {
      bg: '#ff5c5c',
      accent: '#ff9e9e',
      fg: '#ffffff',
      width: 0.82,
      height: 0.28,
    }),
    paradox: createPopupLabel3D('THE PARADOX', {
      bg: '#ffd43b',
      accent: '#fff3b8',
      fg: '#141821',
      width: 0.98,
      height: 0.28,
    }),
    kindness: createPopupLabel3D('SELF-KINDNESS', {
      bg: '#5ce0b8',
      accent: '#b6f7e2',
      fg: '#121923',
      width: 1.02,
      height: 0.28,
    }),
  },
};

scene.add(
  fx.headStars.group,
  fx.spillStars.group,
  fx.sweatDrops.group,
  fx.breathPuff.group,
  fx.mergeGlow.group,
  fx.labels.backwards.group,
  fx.labels.stuck.group,
  fx.labels.paradox.group,
  fx.labels.kindness.group
);

function hideAllDynamicActors() {
  for (const s of Object.values(sets)) s.group.visible = false;
  hero.root.visible = false;
  heroMirror.root.visible = false;
  blueClone.root.visible = false;
  rogers.root.visible = false;

  fx.headStars.group.visible = false;
  fx.spillStars.group.visible = false;
  fx.sweatDrops.group.visible = false;
  fx.breathPuff.group.visible = false;
  fx.mergeGlow.group.visible = false;
  for (const lbl of Object.values(fx.labels)) lbl.group.visible = false;
}

const camLook = new THREE.Vector3();

// ---------------------------------------------------------------------------
// Deterministic Timeline Engine: window.setTime(t) (t in seconds, 0.0 -> 42.0)
// ---------------------------------------------------------------------------
export function setTime(rawT) {
  const t = Math.max(0, Math.min(42.0, Number(rawT) || 0));
  hideAllDynamicActors();

  resetCharacterPose(hero);
  resetCharacterPose(heroMirror);
  resetCharacterPose(blueClone);
  resetCharacterPose(rogers);

  // =========================================================================
  // SCENE 1 (0.0s – 3.0s): Cozy Bedroom — Mirror Frown & Rubber Mallet Bounce
  // VO: "You can't hate yourself into changing."
  // =========================================================================
  if (t < 3.0) {
    sets.bedroom.group.visible = true;
    hero.root.visible = true;
    heroMirror.root.visible = true;
    lights.focusOn(0, 1.1, -1.2, [4.5, 8.5, 5.5], 5.8);

    hero.root.position.set(-0.08, 0, -0.78);
    hero.root.rotation.y = Math.PI; // Facing -Z into the mirror at z = -1.83

    // Wind-up (0.35 -> 1.05), swing into mirror (1.05 -> 1.38), bounce onto head (1.38 -> 1.68)
    const windP = easeInOutCubic(remap(t, 0.35, 1.05));
    const swingP = easeInOutCubic(remap(t, 1.05, 1.38));
    const bounceP = easeOutCubic(remap(t, 1.38, 1.68));
    const hitHead = t >= 1.68;

    let armPitch = -0.65;
    if (t < 1.05) {
      armPitch = lerp(-0.65, -2.55, windP);
    } else if (t < 1.38) {
      armPitch = lerp(-2.55, -1.15, swingP);
    } else if (t < 1.68) {
      armPitch = lerp(-1.15, -2.15, bounceP);
    } else {
      const settle = easeOutCubic(remap(t, 1.68, 2.3));
      armPitch = lerp(-2.15, -0.45, settle);
    }

    hero.armR.shoulder.rotation.set(armPitch, 0.0, -0.18);
    hero.armR.elbow.rotation.set(-0.55, 0, 0);
    hero.armL.shoulder.rotation.set(-0.35, 0, 0.24);
    hero.armL.elbow.rotation.set(-0.45, 0, 0);

    if (!hitHead) {
      setExpression(hero, 'frown');
      applyBreathing(hero, t, 0.8);
    } else {
      setExpression(hero, 'dizzy');
      const dT = t - 1.68;
      const damp = Math.exp(-dT * 2.2);
      const squash = 1.0 - Math.exp(-dT * 8.0) * Math.cos(dT * 18.0) * 0.14;
      applySquashStretch(hero, squash);
      hero.spine.rotation.z = Math.sin(dT * 11.5) * 0.14 * damp;
      hero.head.rotation.z = Math.sin(dT * 11.5 - 0.6) * 0.22 * damp;
      hero.head.rotation.x = 0.12 * damp;
    }

    // Position cartoon rubber mallet (in hand until mirror bounce, then arcs onto head & tumbles)
    const mallet = sets.bedroom.mallet;
    const mirrorMallet = sets.bedroom.mirrorMallet;
    if (t < 1.38) {
      const hx = hero.root.position.x - 0.23;
      const hy = 1.24 + Math.sin(-armPitch - 0.8) * 0.36;
      const hz = hero.root.position.z - Math.cos(-armPitch - 0.8) * 0.38;
      mallet.position.set(hx, hy, hz);
      mallet.rotation.set(armPitch + 1.15, 0, 0.1);
    } else if (t < 1.68) {
      // Ricochet arc from mirror glass (z = -1.72) back onto top of hero's head (z = -0.78, y = 1.72)
      const u = remap(t, 1.38, 1.68);
      mallet.position.set(
        lerp(-0.26, -0.08, u),
        lerp(1.42, 1.74, u) + Math.sin(u * Math.PI) * 0.24,
        lerp(-1.66, -0.78, u)
      );
      mallet.rotation.set(-0.4 + u * 3.4, 0, u * 0.5);
    } else {
      // Bounces off head to the side
      const u = remap(t, 1.68, 2.45);
      mallet.position.set(
        lerp(-0.08, -0.58, easeOutCubic(u)),
        Math.max(0.14, 1.74 + 0.35 * u - 2.3 * u * u),
        lerp(-0.78, -0.55, u)
      );
      mallet.rotation.set(3.0 + u * 5.2, u * 1.4, u * 2.2);
    }

    // Mirror reflection duplicate behind mirror plane z = -1.83
    const mirrorZ = -1.83;
    heroMirror.root.position.set(
      hero.root.position.x,
      0,
      mirrorZ - (hero.root.position.z - mirrorZ)
    );
    heroMirror.root.rotation.y = 0; // Facing +Z out of mirror!
    heroMirror.root.scale.set(-1, 1, 1); // True mirror handedness
    heroMirror.bodyScale.scale.copy(hero.bodyScale.scale);
    heroMirror.spine.rotation.copy(hero.spine.rotation);
    heroMirror.head.rotation.copy(hero.head.rotation);
    heroMirror.armR.shoulder.rotation.copy(hero.armR.shoulder.rotation);
    heroMirror.armR.elbow.rotation.copy(hero.armR.elbow.rotation);
    heroMirror.armL.shoulder.rotation.copy(hero.armL.shoulder.rotation);
    heroMirror.armL.elbow.rotation.copy(hero.armL.elbow.rotation);
    setExpression(heroMirror, hitHead ? 'dizzy' : 'frown');

    mirrorMallet.position.set(
      mallet.position.x,
      mallet.position.y,
      mirrorZ - (mallet.position.z - mirrorZ)
    );
    mirrorMallet.rotation.set(-mallet.rotation.x, -mallet.rotation.y, mallet.rotation.z);

    // Comic 5-point impact stars orbiting head after bounce
    fx.headStars.group.position.set(hero.root.position.x, 1.74, hero.root.position.z);
    fx.headStars.updateOrbit(remap(t, 1.66, 2.98), t, 0.28);

    // Over-the-shoulder medium push-in + impact camera shake
    const camP = easeInOutCubic(remap(t, 0, 3.0));
    let shakeX = 0;
    let shakeY = 0;
    if (t >= 1.36 && t < 1.62) {
      const s = Math.exp(-(t - 1.36) * 14) * 0.035;
      shakeX += Math.sin(t * 95) * s;
      shakeY += Math.cos(t * 82) * s;
    }
    if (t >= 1.66) {
      const s = Math.exp(-(t - 1.66) * 9) * 0.058;
      shakeX += Math.sin(t * 110) * s;
      shakeY += Math.cos(t * 96) * s;
    }

    camera.fov = lerp(52, 43, camP);
    camera.updateProjectionMatrix();
    camera.position.set(
      lerp(0.64, 0.44, camP) + shakeX,
      lerp(1.62, 1.50, camP) + shakeY,
      lerp(1.12, 0.36, camP)
    );
    camLook.set(
      lerp(-0.02, -0.05, camP) + shakeX * 0.5,
      lerp(1.28, 1.36, camP) + shakeY * 0.5,
      -1.83
    );
    camera.lookAt(camLook);
  }

  // =========================================================================
  // SCENE 2 (3.0s – 7.2s): Carl Rogers' Vintage Office — Lightbulb & BACKWARDS?
  // VO: "A famous therapist found what works instead, and it sounds backwards."
  // =========================================================================
  else if (t < 7.2) {
    sets.office.group.visible = true;
    sets.office.easel.visible = false;
    sets.office.penProp.visible = false;
    sets.office.lightbulb.visible = true;
    rogers.root.visible = true;
    lights.focusOn(-0.15, 1.2, -0.6, [4.8, 8.8, 5.8], 6.0);

    rogers.root.position.set(-0.12, 0, -0.02);
    rogers.root.rotation.y = 0.08;
    setExpression(rogers, 'warmSmile', t - 3.2);
    applyBreathing(rogers, t, 1.0);

    // Rogers raises glowing yellow lightbulb smoothly with easeOutBack
    const lift = easeOutBack(remap(t, 3.45, 4.25), 1.5);
    rogers.armR.shoulder.rotation.set(lerp(-0.3, -1.35, lift), -0.18, -0.25);
    rogers.armR.elbow.rotation.set(lerp(-0.4, -0.95, lift), 0, 0.22);
    rogers.armL.shoulder.rotation.set(-0.28, 0.12, 0.18);
    rogers.armL.elbow.rotation.set(-0.52, 0, 0);
    rogers.head.rotation.z = Math.sin((t - 3.0) * 1.6) * 0.05;
    rogers.head.rotation.y = 0.06;

    // Anchor glowing lightbulb right above Rogers' raised right hand
    const bulbX = -0.12 + 0.35;
    const bulbY = lerp(1.02, 1.44, lift) + Math.sin(t * 4.2) * 0.015;
    const bulbZ = -0.02 + lerp(0.18, 0.34, lift);
    sets.office.lightbulb.position.set(bulbX, bulbY, bulbZ);
    sets.office.lightbulb.scale.setScalar(0.85 + 0.2 * lift);
    sets.office.raysGroup.rotation.z = Math.sin(t * 3.5) * 0.14;
    sets.office.raysGroup.scale.setScalar(0.92 + Math.sin(t * 7.5) * 0.1);

    // Fast whip-pan into office (3.0 -> 3.42s), then smooth zoom-in onto face & lightbulb
    const whipP = easeOutCubic(remap(t, 3.0, 3.42));
    const zoomP = easeInOutCubic(remap(t, 3.42, 7.2));

    camera.fov = lerp(52, 43, zoomP);
    camera.updateProjectionMatrix();
    camera.position.set(
      lerp(1.75, 0.06, whipP) + lerp(0, 0.04, zoomP),
      lerp(1.56, 1.48, zoomP),
      lerp(2.65, 1.98, zoomP)
    );
    camLook.set(
      lerp(1.45, -0.01, whipP) + lerp(0, 0.03, zoomP),
      lerp(1.34, 1.40, zoomP),
      lerp(-0.85, -0.02, whipP)
    );
    camera.lookAt(camLook);

    // 3D Pop-up label: BACKWARDS?
    fx.labels.backwards.setAnchor(0.0, 1.88, -0.02);
    fx.labels.backwards.update(t, 4.95, 7.15, camera.position);
  }

  // =========================================================================
  // SCENE 3 (7.2s – 11.5s): Carl Rogers Taking Notes at Vintage Desk
  // VO: "Carl Rogers spent years listening to people, and he noticed a strange thing:"
  // =========================================================================
  else if (t < 11.5) {
    sets.office.group.visible = true;
    sets.office.easel.visible = false;
    sets.office.lightbulb.visible = false;
    sets.office.penProp.visible = true;
    rogers.root.visible = true;
    lights.focusOn(-0.35, 1.15, -0.75, [4.5, 8.8, 5.5], 5.8);

    // Seated behind desk leaning attentively forward
    rogers.root.position.set(-0.35, -0.22, -1.04);
    rogers.legL.hip.rotation.x = -1.35;
    rogers.legL.knee.rotation.x = 1.35;
    rogers.legR.hip.rotation.x = -1.35;
    rogers.legR.knee.rotation.x = 1.35;
    rogers.spine.rotation.x = 0.24;

    // Thoughtful listening nods (7.2 -> 9.7s), then intrigued realization head lift (9.7 -> 11.5s)
    const noticeP = easeInOutCubic(remap(t, 9.75, 10.55));
    rogers.head.rotation.x = lerp(0.16 + Math.sin(t * 4.2) * 0.055, -0.06, noticeP);
    rogers.head.rotation.y = lerp(-0.08, 0.14, noticeP);
    setExpression(rogers, 'warmSmile', t);
    if (noticeP > 0.3) {
      rogers.browL.position.y = 0.106;
      rogers.browR.position.y = 0.094;
    }

    // Writing motion with right arm & pen across notepad
    const scribble = t < 9.85 ? Math.sin(t * 14.0) * 0.05 : 0;
    rogers.armR.shoulder.rotation.set(-0.98, -0.22 + scribble, -0.14);
    rogers.armR.elbow.rotation.set(-0.72, 0, 0.25);
    rogers.armL.shoulder.rotation.set(-0.86, 0.24, 0.15);
    rogers.armL.elbow.rotation.set(-0.82, 0, -0.22);

    sets.office.penProp.position.set(
      -0.27 + scribble * 0.55,
      0.91 + Math.abs(scribble) * 0.12,
      -0.50 + Math.cos(t * 11.0) * 0.015
    );
    sets.office.penProp.rotation.set(0.45, 0.1, -0.35);

    // Slow orbital dolly-in + quick push transition at 11.15 -> 11.5s
    const u = easeInOutCubic(remap(t, 7.2, 11.15));
    const transP = easeInOutCubic(remap(t, 11.15, 11.5));
    const angle = lerp(-0.38, 0.34, u);
    const radius = lerp(2.15, 1.48, u) - transP * 0.42;

    camera.fov = lerp(43, 37, u) - transP * 4;
    camera.updateProjectionMatrix();
    camera.position.set(
      -0.35 + Math.sin(angle) * radius,
      lerp(1.56, 1.38, u),
      -0.68 + Math.cos(angle) * radius
    );
    camLook.set(-0.35, lerp(1.12, 1.18, u), -0.82);
    camera.lookAt(camLook);
  }

  // =========================================================================
  // SCENE 4 (11.5s – 16.2s): Living Room — Tug-of-War, Sweat, Mud & 0% Battery
  // VO: "the ones who fought who they were stayed stuck. All their energy went into the fight."
  // =========================================================================
  else if (t < 16.2) {
    sets.living.group.visible = true;
    sets.living.mudGroup.visible = true;
    sets.living.mudGroup.scale.setScalar(1);
    sets.living.ropeGroup.visible = true;
    sets.living.battery.visible = true;
    sets.living.doorPivot.rotation.y = 0;
    sets.living.doorSunBeam.material.opacity = 0;

    hero.root.visible = true;
    blueClone.root.visible = true;
    lights.focusOn(-0.1, 1.1, -0.4, [4.8, 9.0, 5.8], 6.4);

    const tugOsc = Math.sin(t * 6.5) * 0.032 + Math.sin(t * 24.0) * 0.011;

    // Hero on left (-0.50), sunk slightly into mud, leaning back pulling rope
    sets.living.mudGroup.position.set(-0.50, 0.024, 0.15);
    hero.root.position.set(-0.50 + tugOsc, -0.055, 0.15);
    hero.root.rotation.y = Math.PI / 2; // Facing +X toward clone
    hero.spine.rotation.x = -0.34 - Math.sin(t * 14.0) * 0.03;
    hero.legL.hip.rotation.x = -0.42;
    hero.legL.knee.rotation.x = 0.55;
    hero.legR.hip.rotation.x = 0.25;
    hero.legR.knee.rotation.x = 0.35;
    hero.armL.shoulder.rotation.set(-1.22, 0.18, 0.1);
    hero.armL.elbow.rotation.set(-0.45, 0, 0);
    hero.armR.shoulder.rotation.set(-1.18, -0.18, -0.1);
    hero.armR.elbow.rotation.set(-0.45, 0, 0);
    setExpression(hero, 'strain');

    // Cool-Blue Clone on right (+0.50), mirroring the straining tug-of-war
    blueClone.root.position.set(0.50 + tugOsc, 0, 0.15);
    blueClone.root.rotation.y = -Math.PI / 2; // Facing -X toward hero
    blueClone.spine.rotation.x = -0.34 + Math.sin(t * 14.0) * 0.03;
    blueClone.legL.hip.rotation.x = 0.25;
    blueClone.legL.knee.rotation.x = 0.35;
    blueClone.legR.hip.rotation.x = -0.42;
    blueClone.legR.knee.rotation.x = 0.55;
    blueClone.armL.shoulder.rotation.set(-1.18, 0.18, 0.1);
    blueClone.armL.elbow.rotation.set(-0.45, 0, 0);
    blueClone.armR.shoulder.rotation.set(-1.22, -0.18, -0.1);
    blueClone.armR.elbow.rotation.set(-0.45, 0, 0);
    setExpression(blueClone, 'strain');

    // Taut rope between their hands
    sets.living.ropeGroup.position.set(0.0 + tugOsc, 0.96, 0.15);
    sets.living.ropeGroup.rotation.set(0, 0, Math.sin(t * 26) * 0.015);

    // Flying comic sweat droplets around straining hero's head
    fx.sweatDrops.group.position.set(hero.root.position.x - 0.06, 1.46, 0.15);
    fx.sweatDrops.update(t, true);

    // 3D Battery Bar above hero's head draining to flashing red 0%
    const drain = remap(t, 11.7, 15.05);
    const remaining = 1.0 - drain;
    sets.living.battery.position.set(hero.root.position.x + 0.06, 1.78, 0.15);
    sets.living.batteryBars.forEach((b, idx) => {
      const thresh = idx / 4;
      const barFill = clamp01((remaining - thresh) * 4);
      b.mesh.visible = barFill > 0.04 && drain < 0.99;
      b.mesh.scale.y = Math.max(0.1, barFill);
      const col = remaining < 0.32 ? 0xff2d2d : remaining < 0.6 ? 0xff9500 : b.baseColor;
      b.mat.color.setHex(col);
      b.mat.emissive.setHex(col);
    });
    if (drain >= 0.96) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 18.0);
      sets.living.zeroPlate.visible = true;
      sets.living.zeroPlate.material.color.setRGB(1.0, 0.65 + 0.35 * pulse, 0.65 + 0.35 * pulse);
      sets.living.battery.scale.setScalar(0.78 + pulse * 0.10);
    } else {
      sets.living.zeroPlate.visible = false;
      sets.living.zeroPlate.material.color.setRGB(1, 1, 1);
      sets.living.battery.scale.setScalar(0.80);
    }

    // Side-angle medium shot with steady dramatic zoom-in framing both tug-of-war fighters & draining battery
    const zoomP = easeInOutCubic(remap(t, 11.5, 16.2));
    camera.fov = lerp(52, 44, zoomP);
    camera.updateProjectionMatrix();
    camera.position.set(
      lerp(0.04, -0.14, zoomP),
      lerp(1.48, 1.44, zoomP),
      lerp(3.95, 2.95, zoomP)
    );
    camLook.set(lerp(0.0, -0.16, zoomP), lerp(1.06, 1.24, zoomP), 0.15);
    camera.lookAt(camLook);

    // 3D Pop-up label: STUCK
    fx.labels.stuck.setAnchor(lerp(0.02, -0.12, zoomP), 2.18, 0.12);
    fx.labels.stuck.update(t, 12.75, 16.12, camera.position);
  }

  // =========================================================================
  // SCENE 5 (16.2s – 23.3s): Letting Go, Exhale, Golden Merge & Sunlit Door Walk
  // VO: "But when someone could finally say, 'This is me, right now,' something let go, and they started to move."
  // =========================================================================
  else if (t < 23.3) {
    sets.living.group.visible = true;
    sets.living.battery.visible = false;
    hero.root.visible = true;
    lights.focusOn(0.15, 1.1, -0.9, [4.8, 9.0, 5.8], 6.8);

    // Sub-beats:
    // 16.2 – 17.3s: Tight close-up on hands releasing & dropping rope
    // 17.3 – 18.5s: Hero straightens up, exhales breath puff & nods calmly to clone
    // 18.5 – 20.1s: Cool-blue clone glides in and merges with warm golden glow; mud vanishes
    // 19.8 – 23.3s: Wooden door swings open to sunlit path; hero walks briskly forward!
    const releaseP = easeOutCubic(remap(t, 16.45, 17.15));
    const mergeP = easeInOutCubic(remap(t, 18.45, 19.95));
    const doorP = easeOutBack(remap(t, 19.75, 20.75), 1.15);
    const walkP = remap(t, 20.25, 23.3);

    // Mud vanishes smoothly during golden merge
    sets.living.mudGroup.position.set(-0.50, 0.024, 0.15);
    const mudScale = 1.0 - easeInOutCubic(remap(t, 19.2, 20.1));
    sets.living.mudGroup.visible = mudScale > 0.01;
    sets.living.mudGroup.scale.setScalar(Math.max(0.01, mudScale));

    // Rope drops to floor at 16.5s and fades/slides out during merge
    if (t < 19.2) {
      sets.living.ropeGroup.visible = true;
      const dropY = lerp(0.96, 0.04, easeOutCubic(remap(t, 16.5, 17.05)));
      sets.living.ropeGroup.position.set(0.0, dropY, 0.15);
      sets.living.ropeGroup.rotation.set(0, 0, releaseP * 0.04);
    } else {
      sets.living.ropeGroup.visible = false;
    }

    // Wooden door swings open revealing sunlit path + warm floor sunbeam
    sets.living.doorPivot.rotation.y = -doorP * 1.92;
    sets.living.doorSunBeam.material.opacity = clamp01(doorP) * 0.34;

    // Clone stands calmly until merge, then glides into hero and disappears in golden glow
    if (t < 19.92) {
      blueClone.root.visible = true;
      const cx = lerp(0.50, -0.46, mergeP);
      blueClone.root.position.set(cx, 0, 0.15);
      blueClone.root.rotation.y = -Math.PI / 2;
      blueClone.spine.rotation.x = lerp(-0.28, 0.0, releaseP);
      blueClone.armL.shoulder.rotation.set(lerp(-1.15, -0.15, releaseP), 0, 0.14);
      blueClone.armR.shoulder.rotation.set(lerp(-1.15, -0.15, releaseP), 0, -0.14);
      const cloneScale = 1.0 - easeInOutCubic(remap(t, 19.25, 19.92)) * 0.85;
      blueClone.root.scale.setScalar(cloneScale);
      setExpression(blueClone, 'calmSmile');
    }

    // Hero choreography
    if (walkP <= 0) {
      const standY = lerp(-0.055, 0.0, releaseP);
      hero.root.position.set(-0.50, standY, 0.15);
      hero.root.rotation.y = Math.PI / 2;
      hero.spine.rotation.x = lerp(-0.30, 0.0, releaseP);

      // Hands open & drop from rope height down to relaxed sides
      const armX = lerp(-1.18, -0.18, releaseP);
      hero.armL.shoulder.rotation.set(armX, 0.08, 0.16);
      hero.armR.shoulder.rotation.set(armX, -0.08, -0.16);
      hero.armL.elbow.rotation.set(lerp(-0.45, -0.22, releaseP), 0, 0);
      hero.armR.elbow.rotation.set(lerp(-0.45, -0.22, releaseP), 0, 0);

      // Calm exhale & nod (17.2 – 18.6s)
      if (t >= 17.15 && t < 18.35) {
        setExpression(hero, 'sigh');
      } else {
        setExpression(hero, 'calmSmile');
      }
      const nod = Math.sin(remap(t, 17.85, 18.65) * Math.PI) * 0.22;
      hero.head.rotation.x = nod;

      // Joyful squash-and-stretch pulse as golden merge completes
      if (t >= 19.35 && t <= 20.25) {
        const mp = remap(t, 19.35, 20.25);
        applySquashStretch(hero, 1.0 + Math.sin(mp * Math.PI * 2) * 0.08);
      }
    } else {
      // Hero turns toward open sunlit doorway (1.0, 0, -2.65) and walks briskly forward!
      const eWalk = easeInOutCubic(walkP);
      const wx = lerp(-0.50, 0.98, eWalk);
      const wz = lerp(0.15, -3.25, eWalk);
      hero.root.position.set(wx, 0, wz);

      const targetYaw = Math.atan2(0.98 - -0.50, -3.25 - 0.15);
      const turnU = easeOutCubic(remap(t, 20.25, 20.85));
      hero.root.rotation.y = lerp(Math.PI / 2, targetYaw, turnU);

      poseWalk(hero, (t - 20.25) * 9.2, 0.62);
      setExpression(hero, 'happy');
    }

    // Cartoon breath puff on exhale (17.15 -> 18.35s)
    fx.breathPuff.group.position.set(-0.28, 1.44, 0.15);
    fx.breathPuff.group.rotation.y = Math.PI / 2;
    fx.breathPuff.update(remap(t, 17.15, 18.35));

    // Warm golden merge glow (18.6 -> 20.25s)
    fx.mergeGlow.group.position.set(-0.48, 0, 0.15);
    fx.mergeGlow.update(remap(t, 18.6, 20.25), t);

    // Camera: Tight close-up on hands dropping rope -> pull back for merge -> track forward walk!
    if (t < 17.55) {
      const cu = easeInOutCubic(remap(t, 16.2, 17.55));
      camera.fov = lerp(45, 43, cu);
      camera.updateProjectionMatrix();
      camera.position.set(
        lerp(-0.25, -0.18, cu),
        lerp(1.16, 1.32, cu),
        lerp(1.78, 2.05, cu)
      );
      camLook.set(-0.28, lerp(0.84, 1.18, cu), 0.15);
      camera.lookAt(camLook);
    } else if (t < 20.25) {
      const pb = easeInOutCubic(remap(t, 17.55, 20.25));
      camera.fov = lerp(43, 49, pb);
      camera.updateProjectionMatrix();
      camera.position.set(
        lerp(-0.18, -0.05, pb),
        lerp(1.32, 1.48, pb),
        lerp(2.05, 3.15, pb)
      );
      camLook.set(lerp(-0.28, -0.05, pb), lerp(1.18, 1.14, pb), lerp(0.15, -0.55, pb));
      camera.lookAt(camLook);
    } else {
      const tr = easeInOutCubic(remap(t, 20.25, 23.3));
      camera.fov = lerp(49, 46, tr);
      camera.updateProjectionMatrix();
      camera.position.set(
        lerp(-0.05, 0.68, tr),
        lerp(1.48, 1.42, tr),
        lerp(3.15, 0.05, tr)
      );
      camLook.set(
        lerp(-0.05, 0.98, tr),
        lerp(1.14, 1.22, tr),
        lerp(-0.55, -3.4, tr)
      );
      camera.lookAt(camLook);
    }
  }

  // =========================================================================
  // SCENE 6 (23.3s – 30.2s): Mechanical Easel — FIGHT -> ACCEPT, Gears & CHANGE
  // VO: "He called it a curious paradox: when I accept myself just as I am, then I can change."
  // =========================================================================
  else if (t < 30.2) {
    sets.office.group.visible = true;
    sets.office.easel.visible = true;
    sets.office.lightbulb.visible = false;
    sets.office.penProp.visible = false;
    rogers.root.visible = true;
    lights.focusOn(0.55, 1.35, -0.75, [4.5, 8.8, 5.5], 5.8);

    // Carl Rogers stands beside the mechanical wooden easel
    rogers.root.position.set(0.04, 0, -0.66);
    rogers.root.rotation.y = 0.34;
    setExpression(rogers, 'warmSmile', t);
    applyBreathing(rogers, t, 0.9);

    // Reach up & flip the hinged placard at 25.6 -> 26.6s
    const reachP = Math.sin(clamp01(remap(t, 25.1, 27.1)) * Math.PI);
    rogers.armR.shoulder.rotation.set(lerp(-0.25, -1.32, reachP), -0.35 * reachP, -0.22);
    rogers.armR.elbow.rotation.set(lerp(-0.35, -0.68, reachP), 0, 0);
    rogers.head.rotation.y = lerp(0.08, -0.25, reachP);

    // Hinged sign flips 180 deg from FIGHT to ACCEPT
    const flipP = easeOutBack(remap(t, 25.75, 26.55), 1.25);
    sets.office.flipPivot.rotation.x = flipP * Math.PI;

    // Interlocking brass gears spin once flip engages, driving 3D CHANGE arrow upward!
    const spinT = Math.max(0, t - 26.15);
    const gearAngle = easeInOutCubic(clamp01(spinT / 3.6)) * Math.PI * 2.6;
    const [g1, g2, g3] = sets.office.gears;
    g1.rotation.z = -gearAngle;
    g2.rotation.z = gearAngle * (12 / 9) + 0.22;
    g3.rotation.z = -gearAngle * (12 / 14) + 0.1;

    const arrowRise = easeOutBack(remap(t, 27.35, 29.15), 1.35);
    sets.office.changeArrow.position.y = lerp(1.48, 1.98, arrowRise);
    sets.office.changeArrow.scale.setScalar(lerp(0.72, 1.0, clamp01(arrowRise)));

    // 3/4 close-up zoom-in onto flipping sign, spinning brass gears & rising CHANGE arrow
    const zP = easeInOutCubic(remap(t, 23.3, 30.2));
    camera.fov = lerp(52, 44, zP);
    camera.updateProjectionMatrix();
    camera.position.set(
      lerp(0.24, 0.56, zP),
      lerp(1.56, 1.62, zP),
      lerp(2.75, 2.05, zP)
    );
    camLook.set(lerp(0.46, 0.74, zP), lerp(1.36, 1.54, zP), -0.78);
    camera.lookAt(camLook);

    // 3D Pop-up label: THE PARADOX (positioned cleanly above lower-third captions throughout zoom)
    fx.labels.paradox.setAnchor(lerp(0.46, 0.64, zP), lerp(0.98, 1.12, zP), -0.32);
    fx.labels.paradox.update(t, 24.05, 30.05, camera.position);
  }

  // =========================================================================
  // SCENE 7 (30.2s – 35.2s): Bright Workshop Table — Spill, Self-Kindness & Fix
  // VO: "Studies since agree: people who are kind to themselves after a mistake try harder to fix it."
  // =========================================================================
  else if (t < 35.2) {
    sets.workshop.group.visible = true;
    hero.root.visible = true;
    lights.focusOn(0, 1.15, -0.35, [4.5, 8.8, 5.5], 5.6);

    hero.root.position.set(-0.04, 0, -0.76);
    hero.root.rotation.y = 0; // Facing +Z over the workshop table

    // Beat timings:
    // 30.40 – 30.95s: Bump mug -> coffee spill puddle + comic splash stars
    // 31.15 – 32.55s: Warm smile + gently pats own left shoulder
    // 32.55 – 33.75s: Wipes coffee spill clean with yellow 3D sponge
    // 33.75 – 35.20s: Grabs fresh blue pen & happily sketches improved version!
    const tipP = easeOutBack(remap(t, 30.45, 30.88), 1.3);
    const uprightP = easeInOutCubic(remap(t, 32.35, 32.72));
    sets.workshop.mugPivot.rotation.z = lerp(tipP * 1.46, 0, uprightP);
    sets.workshop.mugPivot.position.x = lerp(0.38, 0.48, uprightP);

    const spillGrow = easeOutBack(remap(t, 30.65, 31.08), 1.25);
    const wipeAway = easeInOutCubic(remap(t, 32.70, 33.70));
    const spillScale = Math.max(0.001, spillGrow * (1.0 - wipeAway));
    sets.workshop.coffeeSpill.scale.setScalar(spillScale);
    sets.workshop.coffeeSpill.visible = spillScale > 0.01;

    // Comic splash stars on spill
    fx.spillStars.group.position.set(0.16, 0.90, -0.02);
    fx.spillStars.updateBurst(remap(t, 30.62, 31.55), 0.36);

    sets.workshop.sponge.visible = false;
    sets.workshop.sketchPen.visible = false;

    if (t < 31.15) {
      // Accidental bump reaction
      const bump = Math.sin(remap(t, 30.35, 30.9) * Math.PI);
      hero.armL.shoulder.rotation.set(-0.88, -0.35 * bump, 0.15);
      hero.armL.elbow.rotation.set(-0.55, 0, 0);
      hero.armR.shoulder.rotation.set(-0.65, 0.1, -0.15);
      setExpression(hero, t < 30.65 ? 'calmSmile' : 'sigh');
    } else if (t < 32.58) {
      // Kind self-pat on left shoulder!
      setExpression(hero, 'warmSmile');
      const pat = Math.sin((t - 31.2) * 9.5) * 0.10;
      hero.head.rotation.z = 0.08;
      hero.armR.shoulder.rotation.set(-1.05 + pat, 0.58, -0.38);
      hero.armR.elbow.rotation.set(-1.32, 0, 0.45);
      hero.armL.shoulder.rotation.set(-0.35, 0, 0.18);
      hero.armL.elbow.rotation.set(-0.35, 0, 0);
    } else if (t < 33.75) {
      // Wiping spill with yellow sponge
      setExpression(hero, 'calmSmile');
      const wipeOsc = Math.sin((t - 32.6) * 14.0) * 0.14;
      hero.spine.rotation.x = 0.18;
      hero.armR.shoulder.rotation.set(-1.05, -0.12 + wipeOsc * 0.7, -0.1);
      hero.armR.elbow.rotation.set(-0.55, 0, 0);
      sets.workshop.sponge.visible = true;
      sets.workshop.sponge.position.set(0.08 + wipeOsc, 0.875, -0.01 + Math.cos(t * 14) * 0.04);
      sets.workshop.sponge.rotation.y = wipeOsc * 0.5;
    } else {
      // Happily sketching improved design with fresh blue pen!
      setExpression(hero, 'happy');
      const drawOsc = Math.sin((t - 33.75) * 18.0) * 0.07;
      hero.spine.rotation.x = 0.16;
      hero.armR.shoulder.rotation.set(-1.02, -0.14 + drawOsc, -0.12);
      hero.armR.elbow.rotation.set(-0.62, 0, 0.15);
      hero.armL.shoulder.rotation.set(-0.88, 0.18, 0.14);
      hero.armL.elbow.rotation.set(-0.68, 0, 0);

      sets.workshop.sketchPen.visible = true;
      sets.workshop.sketchPen.position.set(
        0.04 + drawOsc,
        0.95 + Math.abs(drawOsc) * 0.15,
        -0.02 + Math.cos(t * 16) * 0.04
      );
      sets.workshop.sketchPen.rotation.set(0.38, 0, -0.28);
    }

    // Smoothly reveal vibrant improved sketch as hero draws
    const improveAlpha = easeInOutCubic(remap(t, 33.8, 34.65));
    sets.workshop.pageImproved.material.opacity = improveAlpha;
    sets.workshop.pageImproved.visible = improveAlpha > 0.01;

    // Over-the-table shot zooming in on the spill, then smoothly framing hero's kind reaction
    const spillZoom = easeInOutCubic(remap(t, 30.2, 31.35));
    const reframe = easeInOutCubic(remap(t, 31.45, 33.1));

    camera.fov = lerp(lerp(50, 44, spillZoom), 48, reframe);
    camera.updateProjectionMatrix();
    camera.position.set(
      lerp(lerp(0.22, 0.12, spillZoom), 0.0, reframe),
      lerp(lerp(1.72, 1.54, spillZoom), 1.60, reframe),
      lerp(lerp(2.05, 1.58, spillZoom), 2.02, reframe)
    );
    camLook.set(
      lerp(lerp(0.06, 0.10, spillZoom), 0.0, reframe),
      lerp(lerp(1.06, 0.96, spillZoom), 1.22, reframe),
      -0.32
    );
    camera.lookAt(camLook);

    // 3D Pop-up label: SELF-KINDNESS
    fx.labels.kindness.setAnchor(0.0, 1.88, -0.58);
    fx.labels.kindness.update(t, 31.78, 35.12, camera.position);
  }

  // =========================================================================
  // SCENE 8 (35.2s – 42.0s): Sunny Garden Path — Thumbs-Up & Jog Past CHANGE
  // VO: "So accepting yourself is not giving up. It is where change begins." + Piano Outro
  // =========================================================================
  else {
    sets.garden.group.visible = true;
    hero.root.visible = true;

    // 35.2 – 36.85s: Confident thumbs-up at painted START line (z = 0.55)
    // 36.85 – 42.0s: Turns & jogs smoothly down sunlit garden path past wooden CHANGE signpost!
    const jogT = Math.max(0, t - 36.85);
    const jogProgress = easeInOutCubic(remap(t, 36.85, 42.0));
    const heroZ = lerp(0.55, -8.85, jogProgress);

    hero.root.position.set(0, 0, heroZ);
    lights.focusOn(0, 1.0, heroZ - 1.2, [5.5, 9.5, 6.2], 7.5);

    if (t < 36.85) {
      // Confident 3/4 turn toward camera + crisp 3D Thumbs-Up!
      const thumbPop = easeOutBack(remap(t, 35.42, 35.95), 1.8);
      hero.root.rotation.y = 0.42; // Facing camera at z > 0.55 with slight 3/4 angle
      setExpression(hero, 'happy');
      applyBreathing(hero, t, 1.0);

      hero.armR.shoulder.rotation.set(lerp(-0.2, -1.18, thumbPop), -0.22, -0.24);
      hero.armR.elbow.rotation.set(lerp(-0.3, -0.82, thumbPop), 0, 0.18);
      hero.armR.wrist.rotation.set(0, 0, 0.25);
      // Extend thumb straight upward for clear comic thumbs-up silhouette
      hero.armR.wrist.userData.thumbPivot.rotation.set(-2.35 * clamp01(thumbPop), 0, 0.15);

      hero.armL.shoulder.rotation.set(-0.22, 0.1, 0.20);
      hero.armL.elbow.rotation.set(-0.42, 0, 0);
    } else {
      // Smoothly turn down the sunlit path (rotation.y -> Math.PI) and jog past CHANGE signpost
      const turnP = easeInOutCubic(remap(t, 36.85, 37.45));
      hero.root.rotation.y = lerp(0.42, Math.PI, turnP);
      poseJog(hero, jogT * 10.5);
      setExpression(hero, 'happy');
    }

    // Low-angle wide shot sweeping & zooming forward behind character down sunlit garden path
    const sweepP = easeInOutCubic(remap(t, 35.2, 42.0));
    const followZ =
      t < 36.85
        ? lerp(3.65, 3.25, remap(t, 35.2, 36.85))
        : heroZ + lerp(3.25, 3.75, remap(t, 36.85, 42.0));

    camera.fov = lerp(52, 47, sweepP);
    camera.updateProjectionMatrix();
    camera.position.set(
      lerp(0.38, 0.18, sweepP),
      lerp(1.04, 1.24, sweepP),
      followZ
    );
    camLook.set(
      lerp(0.14, 0.20, sweepP),
      lerp(1.06, 1.22, sweepP),
      heroZ - lerp(0.5, 2.4, sweepP)
    );
    camera.lookAt(camLook);
  }

  // Render 3D scene & lower-third word-synced captions HUD
  renderer.render(scene, camera);
  renderCaptionsHUD(hudCtx, t);
}

// Expose deterministic stepper for Playwright render.js
window.setTime = setTime;
setTime(0);
window.__READY__ = true;

// Optional interactive preview mode when opened manually in a browser with ?preview=1
if (new URLSearchParams(window.location.search).get('preview') === '1') {
  const t0 = performance.now();
  function previewLoop(now) {
    const elapsed = ((now - t0) / 1000) % 42.0;
    setTime(elapsed);
    requestAnimationFrame(previewLoop);
  }
  requestAnimationFrame(previewLoop);
}
