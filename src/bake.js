// Turns the engraver's drawings into physical maps on the GPU: wear, tarnish in
// the recesses, bevelled edges, faint hammering and fine scratches.
import * as THREE from 'three';

const NOISE = /* glsl */`
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s; }
float scratch(vec2 p){ float s=0.; for(int i=0;i<6;i++){ float a=float(i)*1.37+.4; mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a)); vec2 q=r*p;
    vec2 c=vec2(q.x*2.2+float(i)*9.1,q.y*210.); float k=h21(floor(vec2(c.x,c.y))+float(i)*31.);
    float line=1.-smoothstep(.0,.5,abs(fract(c.y)-.5)); s+=step(.972,k)*line*smoothstep(0.,.25,fract(c.x))*smoothstep(1.,.75,fract(c.x)); } return s; }
`;

const FRAG = /* glsl */`
precision highp float;
uniform sampler2D cT, mT, hT; uniform vec2 px; uniform vec2 span; uniform int mode; uniform float relief;
varying vec2 vUv;
${NOISE}
float H(vec2 o){ return texture2D(hT, vUv+o*px).r; }
float soft(vec2 o){ return (H(o)*4.+(H(o+vec2(1,0))+H(o-vec2(1,0))+H(o+vec2(0,1))+H(o-vec2(0,1)))*2.+H(o+1.)+H(o-1.)+H(o+vec2(1,-1))+H(o+vec2(-1,1)))/16.; }
float wide(float r){ float s=0.; for(int i=0;i<12;i++){ float a=float(i)*.5236; s+=H(vec2(cos(a),sin(a))*r*(mod(float(i),2.)*.5+.5)); } return s/12.; }
void main(){
  vec2 p=(vUv-.5)*span; vec3 m=texture2D(mT,vUv).rgb; float metal=m.b;
  float h=soft(vec2(0.)); float cav=clamp((wide(7.)-h)*3.2,0.,1.);
  float cloud=fbm(p*3.1+2.), fine=fbm(p*34.), sc=scratch(p);
  float tarn=clamp(m.r*.55*smoothstep(.25,.75,cloud+.12*fine)+cav*.75,0.,1.);
  if(mode==0){
    vec3 c=texture2D(cT,vUv).rgb;
    vec3 aged=c*mix(vec3(1.),vec3(.52,.40,.29),metal);
    c=mix(c,aged,tarn);
    c*=1.-.10*(fine-.5)*metal;
    gl_FragColor=vec4(c,1.);
  } else if(mode==1){
    float r=m.g+.16*(cloud-.5)+.13*(fine-.5)+tarn*.2+sc*.06*metal;
    float ao=1.-cav*.75;
    gl_FragColor=vec4(ao,clamp(r,.13,1.),metal,1.);
  } else {
    float s=1.25; vec2 d=vec2(soft(vec2(s,0))-soft(vec2(-s,0)), soft(vec2(0,s))-soft(vec2(0,-s)))/(2.*s);
    vec2 g=d*relief;
    float e=.004; vec2 q=p*7.;
    vec2 ham=vec2(vn(q+vec2(e,0))-vn(q-vec2(e,0)),vn(q+vec2(0,e))-vn(q-vec2(0,e)))/(2.*e);
    g+=ham*.0095;
    vec2 q2=p*46.; vec2 gr=vec2(vn(q2+vec2(.05,0))-vn(q2-vec2(.05,0)),vn(q2+vec2(0,.05))-vn(q2-vec2(0,.05)))*10.;
    g+=gr*mix(.012,.004,metal);
    g+=vec2(sc*.014)*metal;
    gl_FragColor=vec4(normalize(vec3(-g,1.))*.5+.5,1.);
  }
}`;

const STONE = /* glsl */`
precision highp float; uniform int mode; varying vec2 vUv;
float P;
float h21(vec2 p){ p=mod(p,P); vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 u,float per){ float a=.5,s=0.; for(int i=0;i<6;i++){ P=per; s+=a*vn(u*per+float(i)*13.); per*=2.; a*=.5; } return s; }
float ht(vec2 u){ float a=fb(u,5.), t=fb(u+vec2(a*.09,fb(u+.31,7.)*.09),9.); return t*.75+fb(u,60.)*.12; }
void main(){
  vec2 u=vUv; float warp=fb(u+.17,4.); float t=ht(u);
  float vein=1.-smoothstep(.0,.035,abs(fb(u+vec2(warp*.22),3.)-.5));
  if(mode==0){ vec3 c=mix(vec3(.020,.052,.056),vec3(.052,.105,.102),smoothstep(.28,.66,t)); c=mix(c,vec3(.085,.135,.125),vein*.22*smoothstep(.4,.6,warp)); gl_FragColor=vec4(c,1.); }
  else if(mode==1){ gl_FragColor=vec4(1.,clamp(.44+.42*(t-.45)+.12*(fb(u,40.)-.5),.2,.9),0.,1.); }
  else { float e=1./2048.; vec2 g=vec2(ht(u+vec2(e,0))-ht(u-vec2(e,0)),ht(u+vec2(0,e))-ht(u-vec2(0,e)))/(2.*e)*.0019; gl_FragColor=vec4(normalize(vec3(-g,1.))*.5+.5,1.); }
}`;

export class Baker {
  constructor(renderer) {
    this.r = renderer;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
  }
  target(w, h, srgb, repeat) {
    const t = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, colorSpace: srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace });
    t.texture.anisotropy = Math.min(16, this.r.capabilities.getMaxAnisotropy());
    if (repeat) t.texture.wrapS = t.texture.wrapT = THREE.RepeatWrapping;
    return t;
  }
  run(fragmentShader, uniforms, w, h, repeat = false) {
    const mat = new THREE.ShaderMaterial({ uniforms: { ...uniforms, mode: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
    this.quad.material = mat;
    const out = [0, 1, 2].map((m) => {
      const t = this.target(w, h, m === 0, repeat);
      mat.uniforms.mode.value = m;
      this.r.setRenderTarget(t); this.r.render(this.quad, this.cam);
      return t.texture;
    });
    this.r.setRenderTarget(null); mat.dispose();
    return { map: out[0], orm: out[1], normal: out[2] };
  }
  metal(layers, span, relief) {
    const { width: w, height: h } = layers[0];
    const tex = layers.map((s, i) => { const t = new THREE.CanvasTexture(s); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; if (!i) t.colorSpace = THREE.SRGBColorSpace; return t; });
    const maps = this.run(FRAG, { cT: { value: tex[0] }, mT: { value: tex[1] }, hT: { value: tex[2] }, px: { value: new THREE.Vector2(1 / w, 1 / h) }, span: { value: new THREE.Vector2(...span) }, relief: { value: relief } }, w, h);
    tex.forEach((t) => t.dispose()); layers.forEach((s) => { s.width = s.height = 0; });
    return maps;
  }
  stone(size) { return this.run(STONE, {}, size, size, true); }
}
