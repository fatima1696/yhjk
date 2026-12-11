import * as THREE from 'three';

let sharedToonRamp = null;

/**
 * 3-band stepped DataTexture ramp for crisp cel-shaded MeshToonMaterial.
 */
export function getToonGradientMap() {
  if (sharedToonRamp) return sharedToonRamp;
  // 3 distinct cel bands: rich shadow, midtone, bright lit highlight
  const data = new Uint8Array([
    132, 132, 132, 255,
    198, 198, 198, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  sharedToonRamp = tex;
  return tex;
}

const matCache = new Map();

/**
 * Helper to create a cel-shaded MeshToonMaterial using the 3-band ramp.
 */
export function toonMat(color = 0xffffff, opts = {}) {
  const canCache =
    !opts.map &&
    !opts.alphaMap &&
    !opts.transparent &&
    opts.emissive === undefined &&
    opts.side === undefined;
  const key = canCache ? `${color}` : null;
  if (key && matCache.has(key)) return matCache.get(key);

  const mat = new THREE.MeshToonMaterial({
    color,
    gradientMap: getToonGradientMap(),
    ...opts,
  });
  if (key) matCache.set(key, mat);
  return mat;
}

const outlineMatCache = new Map();

function getOutlineMaterial(thickness = 0.016, colorHex = 0x141821, instanced = false) {
  const key = `${thickness.toFixed(4)}_${colorHex}_${instanced ? 1 : 0}`;
  if (outlineMatCache.has(key)) return outlineMatCache.get(key);

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uThickness: { value: thickness },
      uColor: { value: new THREE.Color(colorHex) },
    },
    vertexShader: /* glsl */ `
      uniform float uThickness;
      void main() {
        vec3 n = length(normal) > 0.0001 ? normalize(normal) : vec3(0.0, 1.0, 0.0);
        vec3 extruded = position + n * uThickness;
        #ifdef USE_INSTANCING
          vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(extruded, 1.0);
        #else
          vec4 mvPosition = modelViewMatrix * vec4(extruded, 1.0);
        #endif
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
      }
    `,
    side: THREE.BackSide,
  });
  outlineMatCache.set(key, mat);
  return mat;
}

/**
 * Adds an inverted-hull black ink outline to a mesh or recursively to all meshes in a group.
 * Never casts or receives shadows so outlines stay clean and fast on SwiftShader.
 */
export function addOutline(target, thickness = 0.016, colorHex = 0x141821) {
  if (!target) return target;

  const toOutline = [];
  target.traverse((child) => {
    if (
      child.isMesh &&
      !child.userData.isOutline &&
      !child.userData.noOutline &&
      !child.userData.hasOutline
    ) {
      toOutline.push(child);
    }
  });

  for (const mesh of toOutline) {
    mesh.userData.hasOutline = true;
    const isInst = Boolean(mesh.isInstancedMesh);
    const mat = getOutlineMaterial(thickness, colorHex, isInst);

    let outlineMesh;
    if (isInst) {
      outlineMesh = new THREE.InstancedMesh(mesh.geometry, mat, mesh.count);
      outlineMesh.instanceMatrix = mesh.instanceMatrix;
    } else {
      outlineMesh = new THREE.Mesh(mesh.geometry, mat);
    }
    outlineMesh.userData.isOutline = true;
    outlineMesh.castShadow = false;
    outlineMesh.receiveShadow = false;
    outlineMesh.frustumCulled = mesh.frustumCulled;
    mesh.add(outlineMesh);
  }

  return target;
}

const creaseLineMat = new THREE.LineBasicMaterial({
  color: 0x181d27,
  transparent: true,
  opacity: 0.75,
});

/**
 * Adds crisp comic interior edge lines to architectural/hard-surface props.
 */
export function addCreaseLines(mesh, thresholdAngle = 35) {
  if (!mesh || !mesh.geometry) return mesh;
  const edges = new THREE.EdgesGeometry(mesh.geometry, thresholdAngle);
  const lines = new THREE.LineSegments(edges, creaseLineMat);
  lines.userData.isOutline = true;
  mesh.add(lines);
  return mesh;
}

/**
 * Configures warm directional key light (2048x2048 hard shadow map),
 * cool sky / warm floor hemisphere fill, and crisp rim light.
 */
export function setupLighting(scene) {
  const hemi = new THREE.HemisphereLight(0xd9ecff, 0xb88b64, 1.08);
  hemi.position.set(0, 12, 0);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.35);
  keyLight.position.set(5.5, 9.5, 6.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 28;
  const d = 7.5;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d;
  keyLight.shadow.camera.bottom = -d;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.022;
  scene.add(keyLight);
  scene.add(keyLight.target);

  const rimLight = new THREE.DirectionalLight(0xbfe0ff, 0.95);
  rimLight.position.set(-5.5, 5.0, -6.0);
  scene.add(rimLight);
  scene.add(rimLight.target);

  const bounceLight = new THREE.DirectionalLight(0xffdfb8, 0.42);
  bounceLight.position.set(-3.0, 2.2, 5.0);
  scene.add(bounceLight);

  return {
    hemi,
    keyLight,
    rimLight,
    bounceLight,
    focusOn(x, y, z, offset = [5.5, 9.5, 6.2], frustum = 7.2) {
      keyLight.target.position.set(x, y, z);
      keyLight.position.set(x + offset[0], y + offset[1], z + offset[2]);
      keyLight.shadow.camera.left = -frustum;
      keyLight.shadow.camera.right = frustum;
      keyLight.shadow.camera.top = frustum;
      keyLight.shadow.camera.bottom = -frustum;
      keyLight.shadow.camera.updateProjectionMatrix();
      keyLight.target.updateMatrixWorld();

      rimLight.target.position.set(x, y + 1.0, z);
      rimLight.position.set(x - offset[0] * 0.9, y + 4.8, z - 5.5);
      rimLight.target.updateMatrixWorld();
    },
  };
}
