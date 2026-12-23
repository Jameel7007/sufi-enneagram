import * as THREE from 'three';
import { lit } from './light.js';

const V = (a) => a.map(([x, y]) => new THREE.Vector2(x, y));

export function buildCandle(rooms, y0) {
  const g = new THREE.Group(); g.position.set(-1.36, y0, -1.42);
  const add = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; g.add(m); return m; };
  const brass = lit(new THREE.MeshStandardMaterial({ color: 0xc99a52, metalness: 1, roughness: .32 }), rooms);
  // dish and socket, turned in one piece
  const prof = new THREE.SplineCurve(V([[.0, .035], [.12, .034], [.27, .032], [.36, .05], [.405, .088], [.418, .092], [.424, .084], [.40, .045], [.31, .004], [.0, .0]])).getPoints(90);
  add(new THREE.LatheGeometry(prof, 72), brass);
  add(new THREE.LatheGeometry(new THREE.SplineCurve(V([[.17, .03], [.145, .05], [.135, .1], [.145, .16], [.165, .18], [.168, .188], [.158, .19], [.13, .186], [.12, .15]])).getPoints(50), 56), brass);
  const loop = add(new THREE.TorusGeometry(.085, .013, 14, 40), brass); loop.position.set(-.475, .085, .12); loop.rotation.set(Math.PI / 2, 0, 0);

  const H = .82, R = .118;
  const wax = lit(new THREE.MeshPhysicalMaterial({ color: 0xe8d9b8, roughness: .46, clearcoat: .25, clearcoatRoughness: .4, emissive: 0xffffff, emissiveIntensity: 1 }), rooms);
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#ffb257'); gr.addColorStop(.10, '#d9762a'); gr.addColorStop(.3, '#7a3412'); gr.addColorStop(.62, '#2a1006'); gr.addColorStop(1, '#0a0402'); x.fillStyle = gr; x.fillRect(0, 0, 4, 256);
  wax.emissiveMap = new THREE.CanvasTexture(c); wax.emissiveMap.colorSpace = THREE.SRGBColorSpace;
  const body = new THREE.LatheGeometry(new THREE.SplineCurve(V([[.0, H - .035], [.05, H - .036], [.082, H - .024], [.1, H + .004], [.112, H + .004], [R, H - .02], [R, H * .6], [R + .002, .12]])).getPoints(80), 72);
  const p = body.attributes.position, uv = body.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)), yy = p.getY(i), r = Math.hypot(p.getX(i), p.getZ(i));
    // a slumped lip and two runs of wax
    let d = .004 * Math.sin(a * 3 + 1) * (yy / H);
    for (const [aa, len, w] of [[1.25, .34, .16], [2.3, .2, .12], [-.6, .13, .1]]) { const da = Math.atan2(Math.sin(a - aa), Math.cos(a - aa)), t = (H - yy) / len; if (r > .1 && t < 1.06) d += Math.exp(-((da / w) ** 2)) * (.011 + .010 * Math.exp(-(((t - .93) / .09) ** 2))) * Math.min(1, (1.06 - t) * 9); }
    const s = r > .02 ? (r + d) / r : 1; p.setXYZ(i, p.getX(i) * s, yy + (r > .08 ? .007 * Math.sin(a * 2 + .5) * Math.max(0, 1 - (H - yy) / .1) : 0), p.getZ(i) * s);
    uv.setXY(i, .5, Math.min(1, yy / H));
  }
  // The flame sits a finger's width above the pool. Real wax lets most of that light
  // sink in, so the pool and lip take less of it at the surface.
  const tone = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const near = Math.min(1, Math.max(0, (H - p.getY(i)) / .30)), inside = Math.hypot(p.getX(i), p.getZ(i)) < .108 ? 1 : 0, k = inside ? .075 + .5 * Math.hypot(p.getX(i), p.getZ(i)) : .16 + .84 * near; tone.set([k, k * .93, k * .82], i * 3); }
  body.setAttribute('color', new THREE.BufferAttribute(tone, 3)); wax.vertexColors = true;
  body.computeVertexNormals();
  // the seam of a lathe needs matching normals
  const n = body.attributes.normal, ring = n.count / 73;
  for (let j = 0; j < ring; j++) { const a = j, b = 72 * ring + j; const v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
  // Roll the brightest wax off to a warm glow instead of letting it clip to white.
  const rooms2 = wax.onBeforeCompile;
  wax.onBeforeCompile = (sh) => { rooms2(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `float hot = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b));
    outgoingLight *= mix(vec3(1.), vec3(1., .74, .40), smoothstep(.3, 3., hot)) / (1. + hot * .85);
    #include <opaque_fragment>`); };
  wax.customProgramCacheKey = () => 'wax';
  wax.side = THREE.DoubleSide;
  const bodyMesh = add(body, wax); bodyMesh.receiveShadow = false; // wax glows through; hard self-shadow only speckles it
  const wick = add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, H - .04, 0], [.002, H, 0], [.008, H + .045, .003], [.02, H + .068, .006]].map((q) => new THREE.Vector3(...q))), 16, .0065, 8), lit(new THREE.MeshStandardMaterial({ color: 0x120c08, roughness: .95 }), rooms), false);
  wick.receiveShadow = false;

  const fm = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { t: { value: 0 }, on: { value: 0 }, day: { value: 0 } },
    vertexShader: 'varying vec2 u; void main(){ u=vec2(uv.x*2.-1.,uv.y); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float t,on,day; varying vec2 u;
      void main(){
        float y=u.y, sway=(sin(t*2.1)*.5+sin(t*3.7+1.)*.3)*.10*y*y;
        float x=(u.x-sway)*1.5;
        float top=.9+.05*sin(t*5.3)*sin(t*2.9);
        float k=clamp(y/top,0.,1.);
        float w=.40*pow(k+.015,.42)*pow(max(1.-k,0.),.72)*1.75;
        float d=abs(x)/max(w,.001);
        float body=(1.-smoothstep(.35,1.05,d))*step(y,top);
        float core=(1.-smoothstep(.0,.85,d))*smoothstep(.10,.42,k)*(1.-smoothstep(.72,1.,k));
        float dark=smoothstep(.0,.26,k+d*.10);
        vec3 c=vec3(1.,.42,.09)*body*1.5*dark+vec3(1.,.80,.42)*core*3.2;
        c+=vec3(.05,.12,.55)*(1.-smoothstep(.0,.24,k))*body*.8;
        gl_FragColor=vec4(c*on*mix(1.,.5,day),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const flame = new THREE.Mesh(new THREE.PlaneGeometry(.2, .34).translate(0, .17, 0), fm); flame.position.set(.012, H + .03, .004); g.add(flame);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { on: fm.uniforms.on, day: fm.uniforms.day },
    vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float on,day; varying vec2 u; void main(){ float r=length(u); float a=pow(max(1.-r,0.),3.2)*.11+pow(max(1.-r*3.4,0.),2.)*.12; gl_FragColor=vec4(vec3(1.,.56,.22)*a*on*(1.-day),1.);}' }));
  halo.position.copy(flame.position).y += .14; g.add(halo);

  const lightAt = new THREE.Vector3().copy(g.position).add(new THREE.Vector3(.012, H + .19, .004));
  const up = new THREE.Vector3(), z = new THREE.Vector3(), xx = new THREE.Vector3(), m4 = new THREE.Matrix4();
  return {
    group: g, body: bodyMesh, lightAt, uniforms: fm.uniforms, wax,
    face(cam) {
      up.set(0, 1, 0).applyQuaternion(cam.quaternion).multiplyScalar(.3); up.y += 1; up.normalize();
      z.copy(cam.position).sub(g.position).normalize(); xx.crossVectors(up, z).normalize(); z.crossVectors(xx, up);
      flame.quaternion.setFromRotationMatrix(m4.makeBasis(xx, up, z)); halo.quaternion.copy(cam.quaternion);
    },
  };
}
