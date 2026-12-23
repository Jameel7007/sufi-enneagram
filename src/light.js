// Two lights: a candle, and noon. The metal reflects two rooms, one for each,
// and the shader crossfades between them.
import * as THREE from 'three';

THREE.ShaderChunk.envmap_physical_pars_fragment =
  `#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_CUBE_UV )
  uniform sampler2D envNoon; uniform float noon;
  vec4 twoRooms( vec3 d, float r ) {
    if ( noon <= 0.001 ) return textureCubeUV( envMap, d, r );
    if ( noon >= 0.999 ) return textureCubeUV( envNoon, d, r );
    return mix( textureCubeUV( envMap, d, r ), textureCubeUV( envNoon, d, r ), noon );
  }
  #endif\n` + THREE.ShaderChunk.envmap_physical_pars_fragment.replaceAll('textureCubeUV( envMap, ', 'twoRooms( ');

export const shared = { envNoon: { value: null }, noon: { value: 0 } };

export function lit(mat, rooms, intensity = 1) {
  mat.envMap = rooms.night; mat.envMapIntensity = intensity;
  mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, shared); };
  mat.customProgramCacheKey = () => 'two-rooms';
  return mat;
}

function card(scene, w, h, at, rgb, look = [0, 0, 0]) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  m.material.color.setRGB(...rgb, THREE.LinearSRGBColorSpace); m.position.set(...at); m.lookAt(...look); scene.add(m);
}
function room(walls, ceiling, floor) {
  const s = new THREE.Scene();
  const mats = [walls, walls, ceiling, floor, walls, walls].map((c) => { const m = new THREE.MeshBasicMaterial({ side: THREE.BackSide }); m.color.setRGB(...c, THREE.LinearSRGBColorSpace); return m; });
  const b = new THREE.Mesh(new THREE.BoxGeometry(24, 16, 24), mats); b.position.y = 6; s.add(b);
  return s;
}
export function buildRooms(renderer) {
  const pm = new THREE.PMREMGenerator(renderer);
  const night = room([.060, .053, .050], [.085, .074, .064], [.010, .016, .016]);
  card(night, 9, 6, [-3, 11, -10], [.62, .43, .26]);      // candlelight on the far wall
  card(night, 3, 7, [10.5, 6, -5], [.30, .42, .62]);       // dusk in a side window
  card(night, 5, 5, [2, 13, 5], [.20, .15, .105]);
  card(night, .7, 1.5, [-7.2, 5.4, -4.4], [9, 5.6, 2.6]);  // the flame itself
  const noon = room([.27, .26, .24], [.36, .35, .33], [.05, .075, .072]);
  card(noon, 8, 9, [6, 11, -10.5], [1.9, 1.95, 2.05]);
  card(noon, 5, 7, [-9, 9, -7], [.75, .85, 1.05]);
  card(noon, 9, 3, [0, 13, 7], [.55, .53, .5]);
  card(noon, 4, 9, [11, 6, 5], [.1, .1, .1]);
  const out = { night: pm.fromScene(night, 0.02).texture, noon: pm.fromScene(noon, 0.02).texture };
  shared.envNoon.value = out.noon;
  pm.dispose();
  return out;
}

// The shape of the sun on the table: a tall arched window, softened by distance.
function windowMask() {
  const n = 256, d = new Uint8Array(n * n * 4);
  const sd = (x, y) => { const w = .60, top = .28; if (y > top) return Math.hypot(x, y - top) - w; return Math.max(Math.abs(x) - w, -.86 - y); };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = ((i + .5) / n * 2 - 1) * 1.14, y = ((j + .5) / n * 2 - 1) * 1.14; // keeps the corners inside the cone
    const t = Math.min(1, Math.max(0, .5 - sd(x, y) / .035)), v = t * t * (3 - 2 * t) * 255;
    d.set([v, v, v, 255], (j * n + i) * 4);
  }
  const t = new THREE.DataTexture(d, n, n); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

export function buildLights(scene, flameAt, small) {
  const candle = new THREE.PointLight(0xffc48c, 0, 0, 2);
  candle.position.copy(flameAt); candle.castShadow = true;
  candle.shadow.mapSize.setScalar(small ? 512 : 1024); candle.shadow.radius = 3.2; candle.shadow.bias = -.0012; candle.shadow.normalBias = .014;
  candle.shadow.camera.near = .12; candle.shadow.camera.far = 9;
  const sun = new THREE.SpotLight(0xfff1dc, 0, 0, .1705, 0, 0);
  sun.position.set(9, 21, -8.5); sun.target.position.set(-.45, 0, -.1); sun.castShadow = true; sun.map = windowMask();
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048); sun.shadow.radius = 1.6; sun.shadow.bias = -.00012; sun.shadow.normalBias = .004;
  sun.shadow.camera.near = 18; sun.shadow.camera.far = 30;
  const spark = new THREE.PointLight(0xffc27a, 0, 1.5, 2);
  scene.add(candle, sun, sun.target, spark);
  return { candle, sun, spark };
}
