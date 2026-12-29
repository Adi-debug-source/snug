/* Light, surfaces and the lens. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
import { CH, CW, CT, BACK, SPINE, scuffCanvas } from './print.js';
export { THREE, RoundedBoxGeometry };

export const S = {                                                  /* shared by every patched material */
  uPitch: { value: 2.62 }, uBoard: { value: .15 }, uNeonY: { value: 6 }, uNeonZ: { value: .55 }, uNeon: { value: new THREE.Color(1, .12, .34).multiplyScalar(1.5) },
  uScuff: { value: null }, uTv: { value: new THREE.Color(0, 0, 0) }, uTvAt: { value: new THREE.Vector3() },
};
const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+3.7)*.3+vn(p*4.3+9.1)*.15;}`;
const ROOM = `
uniform float uPitch,uBoard,uNeonY,uNeonZ;uniform vec3 uNeon,uTv,uTvAt;uniform sampler2D uScuff;varying vec3 vW;varying vec3 vWN;
/* how much of the strip light reaches a point inside the shelving */
float shelfLight(vec3 w){if(w.z>.12)return 1.;float gap=w.y<0.?-uBoard-w.y+.12:uPitch-uBoard-mod(w.y,uPitch);float d=-w.z;return smoothstep(-.16,.62,gap-d*.92)*(1.-.45*smoothstep(.2,1.9,d));}
vec3 tubeLight(vec3 w,vec3 n){vec2 d=vec2(uNeonY-w.y,uNeonZ-w.z);float L=length(d);vec2 u=d/max(L,.05);float k=max(0.,n.y*u.x+n.z*u.y)*.85+.12;return uNeon*k*(.42/(.25+L*.8+L*L*.32));}
vec3 tvLight(vec3 w,vec3 n){vec3 d=uTvAt-w;float L=length(d);return uTv*(max(0.,dot(n,d/L))*.9+.1)/(1.+L*L*.55);}`;
const VERT_HEAD = `varying vec3 vW;varying vec3 vWN;`;
const VERT_WORLD = `
#include <project_vertex>
{vec4 wp=vec4(transformed,1.);vec3 wn=objectNormal;
#ifdef USE_INSTANCING
wp=instanceMatrix*wp;wn=mat3(instanceMatrix)*wn;
#endif
vW=(modelMatrix*wp).xyz;vWN=normalize(mat3(modelMatrix)*wn);}`;
/* everything in the room takes the same shelf shadow, neon and television light */
export function room(mat, { ao = '1.', extra = '', surface = '', head = '', sheen = '1.' } = {}) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, S, mat.userData.uniforms || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_HEAD + (mat.userData.vhead || '')).replace('#include <project_vertex>', VERT_WORLD).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (mat.userData.vbody || ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n#define SHEEN ' + sheen + '\n' + NOISE + ROOM + head)
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + surface)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
{vec3 wn=normalize(vWN);float lit=shelfLight(vW),ao=${ao};reflectedLight.directDiffuse*=lit*ao*clamp(1.2-.085*(uNeonY-vW.y),.55,1.2);reflectedLight.directSpecular*=lit;reflectedLight.indirectDiffuse*=(.25+.75*lit)*ao;reflectedLight.indirectSpecular*=mix(.16,1.,lit)*ao*SHEEN;
reflectedLight.directDiffuse+=diffuseColor.rgb*(tubeLight(vW,wn)*mix(.3,1.,lit)+tvLight(vW,wn))*ao;}`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + extra);
  };
  mat.customProgramCacheKey = () => ao + extra + surface + head + (mat.userData.vhead || '');
  return mat;
}
/* ---- the case: black plastic body, printed sheet, clear pocket or worn card ---- */
export function caseGeometry(seg = 3) {
  const g = new RoundedBoxGeometry(CW, CH, CT, seg, .045), p = g.attributes.position, n = p.count, uv = g.attributes.uv, face = new Float32Array(n), W = 2 * CW + CT;
  for (let i = 0; i < n; i++) { const f = Math.floor(i / (n / 6)), x = p.getX(i), y = p.getY(i), z = p.getZ(i); face[i] = f === 0 || f === 2 || f === 3 ? 1 : 0;
    uv.setXY(i, f === 4 ? (CW + CT + x + CW / 2) / W : f === 1 ? (CW + z + CT / 2) / W : f === 5 ? (CW / 2 - x) / W : 0, y / CH + .5); }
  g.setAttribute('aFace', new THREE.BufferAttribute(face, 1)); return g;
}
export function caseMaterial({ array = null, map = null } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .3, metalness: 0, envMapIntensity: 1 }); if (array) m.defines = { ARR: '' };
  m.userData.uniforms = { uArr: { value: array }, uWrap: { value: map }, uSeed: { value: .5 }, uCard: { value: 0 } };
  m.userData.vhead = `attribute float aFace;varying vec3 vP;varying vec2 vU;varying float vF;varying vec4 vI;varying vec3 vLN;
#ifdef ARR
attribute vec4 aInfo;
#endif
uniform float uSeed,uCard;`;
  m.userData.vbody = `vP=position;vU=uv;vF=aFace;vLN=normal;
#ifdef ARR
vI=aInfo;
#else
vI=vec4(0.,uSeed,uCard,0.);
#endif`;
  return room(m, {
    head: `varying vec3 vP;varying vec2 vU;varying float vF;varying vec4 vI;varying vec3 vLN;
#ifdef ARR
uniform mediump sampler2DArray uArr;
#endif
uniform sampler2D uWrap;float gRough;float gWear;float gH;`,
    surface: `{float sd=vI.y*97.;vec3 q=vec3(${CW / 2},${CH / 2},${CT / 2})-abs(vP);float a=min(q.x,min(q.y,q.z)),b=max(q.x,max(q.y,q.z)),e=q.x+q.y+q.z-a-b;vec2 st=abs(vLN.x)>.7?vP.zy:abs(vLN.y)>.7?vP.xz:vP.xy;
bool card=vI.z>.5;vec3 body=vI.y>.86?vec3(.62,.6,.56):vI.y>.8?vec3(.09,.02,.02):vec3(.012,.012,.014);if(card)body=vec3(.42,.38,.32);vec3 c=body;
#ifdef ARR
if(vF<.5&&vLN.x<-.35){c=texture(uArr,vec3(clamp(vP.z/${CT}+.5,.0,1.),.5-vP.y/${CH},vI.x)).rgb;}else if(vF<.5&&card){c=textureLod(uArr,vec3(.5,.6,vI.x),5.).rgb*.7;}
#else
if(vF<.5)c=texture2D(uWrap,vU).rgb;
#endif
float nn=fb(st*9.+sd),n2=vn(st*46.+sd*1.7);vec2 su=st*.62+vec2(fract(sd*.37),fract(sd*.71));float sc=texture2D(uScuff,su).r;
if(card){gWear=smoothstep(.0,.045,nn*.07+n2*.03-.032-e);c=mix(c,vec3(.78,.73,.64),gWear*.86);float cr=smoothstep(.012,.0,abs(e-.09-nn*.02))*step(.55,vn(st*2.3+sd*3.));c=mix(c,c*1.25+.05,cr*.5);gRough=.62+sc*.3;gH=nn*.004-gWear*.006+cr*.004;}
else{gWear=smoothstep(.0,.03,n2*.034-e);c=mix(c,vec3(.34),gWear*.22);gRough=vF>.5?.42+sc*.25:.055+max(0.,sc-.24)*.95;float wob=vn(st*vec2(3.2,1.5)+sd)*.012+vn(st*vec2(9.,5.)+sd)*.0035;if(abs(vLN.z)>.7){wob*=.42;gRough+=.05;}gH=vF>.5?n2*.0012:wob;if(vF<.5)gH-=abs(vLN.x)>.7?.3*vP.z*vP.z:.022*vP.x*vP.x;c+=vF>.5?0.:.012*sc;}
diffuseColor.rgb=c;}`,
    extra: `roughnessFactor=gRough;`, sheen: '(abs(vLN.z)>.7?.62:1.)',
    ao: `(vF<.5&&vLN.x<-.35?1.-.62*pow(abs(vP.z)/${CT / 2},7.):1.)*(vW.z<.1&&vW.y>-.1?1.-.6*exp(-mod(vW.y,uPitch)*9.):1.)`,
  });
}
/* bumps from gH, computed on screen: gives plastic its ripples without a texture */
export function bumpy(m) { const f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f(s, r); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{vec3 vp=-vViewPosition,sx=dFdx(vp),sy=dFdy(vp);vec3 R1=cross(sy,normal),R2=cross(normal,sx);float fd=dot(sx,R1);float hx=dFdx(gH),hy=dFdy(gH);vec3 gr=sign(fd)*(hx*R1+hy*R2);if(abs(fd)>1e-9){vec3 bn=normalize(abs(fd)*normal-gr);normal=normalize(mix(normal,bn,.9));}}`); }; return m; }

export function repeatTex(canvas, sx = 1, sy = 1, srgb = true) { const t = new THREE.CanvasTexture(canvas); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(sx, sy); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }
export const sheet = (canvas, aniso = 8) => { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; };
S.uScuff.value = repeatTex(scuffCanvas(), 1, 1, false);

/* what shiny things reflect: the rest of the shop behind you */
export function surroundings(renderer) {
  const sc = new THREE.Scene(), box = (w, h, d, x, y, z, r, g, b) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace), side: THREE.DoubleSide })); m.position.set(x, y, z); sc.add(m); return m; };
  box(26, 9, 30, 0, 1.4, 6, .035, .022, .018); box(26, .1, 30, 0, 5.6, 6, .16, .13, .11); box(26, .1, 30, 0, -3, 6, .02, .02, .03);
  for (const x of [-7.4, -1.6, 4.4, 9.6]) for (const z of [1, 7, 13]) box(.42, .1, 4.6, x, 5.45, z, 17, 16, 13.6);
  const r = rng('behind'); for (let i = 0; i < 150; i++) { const k = .05 + r() * .16; box(.3 + r() * .5, 1.5, .1, -12 + r() * 24, -1.8 + Math.floor(r() * 3) * 2.1, 15, k * (1 + r()), k * (.5 + r() * .7), k * (.4 + r() * .8)); }
  for (const [x, k] of [[-10.5, 13], [-5.6, 17], [-.9, 14], [3.6, 18], [8.8, 14], [13, 12]]) { box(.34, 5.6, .1, x, 1.6, 14.4, k, k * .95, k * .84); box(1.5, 5.9, .1, x, 1.5, 14.7, k * .035, k * .033, k * .03); }
  box(5.2, 3.4, .1, 7.5, 1.2, 16, .12, .22, .5); box(1.2, .5, .1, 6.4, 1.8, 15.8, 2.6, .5, .2); box(.6, .6, .1, 8.8, .9, 15.8, 2.4, 1.7, .6); box(17, .09, .09, -2, 4.1, 14.5, 7, .6, 2.2);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(sc, .012, .1, 60).texture; p.dispose(); return t;
}
/* ---- lens: focus, bloom, haze, film ---- */
const quadV = `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export class Lens {
  constructor(renderer) { this.r = renderer; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.sc = new THREE.Scene(); this.sc.add(this.mesh); this.mesh.frustumCulled = false; this.focus = 0; this.level = 0;
    const T = null, mk = (u, f) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: quadV, fragmentShader: f, depthTest: false, depthWrite: false });
    this.down = mk({ t: { value: T }, px: { value: new THREE.Vector2() } }, `varying vec2 v;uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0);for(int i=0;i<4;i++){vec2 o=vec2(i%2,i/2)*2.-1.;c+=min(texture2D(t,v+o*px).rgb,vec3(14.));}gl_FragColor=vec4(c*.25,1.);}`);
    this.hot = mk({ t: { value: T } }, `varying vec2 v;uniform sampler2D t;void main(){vec3 c=texture2D(t,v).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.5,4.,l),1.);}`);
    this.blur = mk({ t: { value: T }, d: { value: new THREE.Vector2() } }, `varying vec2 v;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.1964;c+=(texture2D(t,v+d*1.411).rgb+texture2D(t,v-d*1.411).rgb)*.2969;c+=(texture2D(t,v+d*3.294).rgb+texture2D(t,v-d*3.294).rgb)*.0945;c+=(texture2D(t,v+d*5.2).rgb+texture2D(t,v-d*5.2).rgb)*.0104;gl_FragColor=vec4(c,1.);}`);
    this.out = mk({ t: { value: T }, soft: { value: T }, soft2: { value: T }, glow: { value: T }, wide: { value: T }, hero: { value: T }, f: { value: 0 }, hasHero: { value: 0 }, time: { value: 0 }, fade: { value: 0 }, asp: { value: 1.6 }, haze: { value: 1 } }, `varying vec2 v;uniform sampler2D t,soft,soft2,glow,wide,hero;uniform float f,hasHero,time,fade,asp,haze;
float hh(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
vec3 aces(vec3 x){x*=.78;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 c=v-.5;float r2=dot(c*vec2(min(asp,1.6)/1.6,1.),c*vec2(min(asp,1.6)/1.6,1.));vec2 ca=c*r2*.0045*(1.-hasHero);vec3 s=vec3(texture2D(t,v+ca).r,texture2D(t,v).g,texture2D(t,v-ca).b);
float k=max(smoothstep(.075,.0,v.y)*.7,f);
vec3 b=mix(texture2D(soft,v).rgb,texture2D(soft2,v).rgb,smoothstep(.35,1.,f));s=mix(s,b,clamp(k*1.25,0.,1.));s*=1.-f*.5;
s+=texture2D(glow,v).rgb*.15+texture2D(wide,v).rgb*.13;s+=vec3(.02,.013,.011)*haze*smoothstep(.1,1.,v.y)*(1.-f*.4);
if(hasHero>.5){vec4 h=texture2D(hero,v);s=s*(1.-h.a)+h.rgb;}
s=aces(s);s*=1.-smoothstep(.12,.62,r2)*.5;s=mix(s,s*s*(3.-2.*s),.22);s=pow(s,vec3(1./2.2));float g=hh(v*vec2(asp,1.)*917.+fract(time)*7.13)-.5;s+=g*.032*(1.-.6*dot(s,vec3(.33)));gl_FragColor=vec4(s*fade,1.);}`);
  }
  size(w, h, samples = 4) {
    for (const k of ['main', 'hero', 'q1', 'q2', 's1', 's2', 'e1', 'e2', 'w1', 'w2']) this[k]?.dispose(); const H = (a, b, o = {}) => new THREE.WebGLRenderTarget(Math.max(2, a | 0), Math.max(2, b | 0), { type: THREE.HalfFloatType, ...o });
    this.main = H(w, h, { samples }); this.hero = H(w, h, { samples }); const q = 4; this.q1 = H(w / q, h / q, { depthBuffer: false }); this.q2 = H(w / q, h / q, { depthBuffer: false }); this.s1 = H(w / 8, h / 8, { depthBuffer: false }); this.s2 = H(w / 8, h / 8, { depthBuffer: false }); this.e1 = H(w / 6, h / 6, { depthBuffer: false }); this.e2 = H(w / 6, h / 6, { depthBuffer: false }); this.w1 = H(w / 20, h / 20, { depthBuffer: false }); this.w2 = H(w / 20, h / 20, { depthBuffer: false });
  }
  pass(m, to) { this.mesh.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  soften(src, a, b, n, spread = 1) { let s = src; for (let i = 0; i < n; i++) { this.blur.uniforms.t.value = s.texture; this.blur.uniforms.d.value.set(spread * (i + 1) / b.width, 0); this.pass(this.blur, b); this.blur.uniforms.t.value = b.texture; this.blur.uniforms.d.value.set(0, spread * (i + 1) / b.height); this.pass(this.blur, a); s = a; } }
  background(scene, camera) { const r = this.r; r.setRenderTarget(this.main); r.clear(); r.render(scene, camera);
    this.down.uniforms.t.value = this.main.texture; this.down.uniforms.px.value.set(1 / this.main.width, 1 / this.main.height); this.pass(this.down, this.q1); this.hot.uniforms.t.value = this.q1.texture; this.pass(this.hot, this.e1); this.soften(this.e1, this.e1, this.e2, 1, 1.3); this.down.uniforms.t.value = this.e1.texture; this.down.uniforms.px.value.set(1 / this.e1.width, 1 / this.e1.height); this.pass(this.down, this.w1); this.soften(this.w1, this.w1, this.w2, 2, 1.2);
    if (this.focus > .3) { this.down.uniforms.t.value = this.q1.texture; this.down.uniforms.px.value.set(1 / this.q1.width, 1 / this.q1.height); this.pass(this.down, this.s1); this.soften(this.s1, this.s1, this.s2, 3, .95); } this.soften(this.q1, this.q1, this.q2, this.focus > .02 ? 2 : 1, .9); }
  heroLayer(scene, camera) { const r = this.r; r.setRenderTarget(this.hero); r.setClearColor(0, 0); r.clear(); r.render(scene, camera); }
  show(camera, D, time, hasHero, fade) { const u = this.out.uniforms; u.t.value = this.main.texture; u.soft.value = this.q1.texture; u.soft2.value = this.s1.texture; u.glow.value = this.e1.texture; u.wide.value = this.w1.texture; u.hero.value = this.hero.texture; u.f.value = this.focus; u.hasHero.value = hasHero ? 1 : 0; u.time.value = time; u.fade.value = fade; u.asp.value = this.main.width / this.main.height; this.pass(this.out, null); }
}
