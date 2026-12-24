/* The paint itself: how a surface takes the light, close up and far away. */
import * as T from '../three.module.js';
import { LITE, LOOK } from './settings.js';
import { A_, J } from './village.js';
import { S0, U } from './light.js';

const VERT = `precision highp float; precision highp int; precision highp sampler3D; precision highp sampler2DShadow;
#define NM ${J.mats.length}
uniform mat4 projectionMatrix, viewMatrix; uniform vec4 uM0[NM], uM1[NM]; uniform sampler2D uNodes; uniform float uHover, uAlso, uRoot; uniform vec4 uPop;
in vec3 position; in vec4 aN; in vec4 a1; in vec4 aEx; in vec2 aId;
#ifdef INST
in vec4 i0, i1, i2, i3; in float iRnd;
#endif
out vec3 vW, vNo, vO; out float vAO; out vec2 vPath; flat out vec4 fA, fB, fEx, fK; flat out float vGone;
void main() {
  vGone = 0.;
  mat4 M = mat4(1.); float root = 0., rnd = a1.z / 255.;
#ifdef INST
  M = mat4(i0, i1, i2, i3); rnd = iRnd;
#endif
#ifdef ANIM
  int n = int(aId.x + .5); M = mat4(texelFetch(uNodes, ivec2(0, n), 0), texelFetch(uNodes, ivec2(1, n), 0), texelFetch(uNodes, ivec2(2, n), 0), texelFetch(uNodes, ivec2(3, n), 0)); root = M[0][3]; M[0][3] = 0.; vGone = M[1][3]; M[1][3] = 0.;
#endif
  int m = int(a1.y + .5); fA = uM0[m]; fB = uM1[m]; fEx = aEx / 255.; vPath = fEx.xy; fK = vec4(a1.w, rnd, aId.y, root); vAO = a1.x / 255.; vO = position; vec4 w = M * vec4(position, 1.); if (uPop.w > 1.0001 && (abs(aId.y - uHover) < .5 || abs(aId.y - uAlso) < .5) && (uRoot < 0. || abs(root - uRoot) < .5)) w.xyz = uPop.xyz + (w.xyz - uPop.xyz) * uPop.w; vW = w.xyz;
  mat3 L = mat3(M); vNo = mat3(cross(L[1], L[2]), cross(L[2], L[0]), cross(L[0], L[1])) * aN.xyz; gl_Position = projectionMatrix * viewMatrix * w;
}`;
export const COMMON = `precision highp float; precision highp int; precision highp sampler3D; precision highp sampler2DShadow;
uniform sampler3D uNoise, uLight, uDir; uniform sampler2DShadow uSh0, uSh1; uniform sampler2D uRefl; uniform mat4 uSunM; uniform vec3 uLo, uSpan, uSun, uMoon, uEye; uniform vec4 uGain, uTune; uniform vec2 uRes; uniform float uT, uSec, uHover, uAlso, uRoot, uClip, uDawn, uGlass, uPeer; uniform vec4 uSplat[8]; uniform vec3 uTree, uMoonL;
#define SUNC mix(vec3(.381, .604, 1.), vec3(2.1, 1.12, .52), uDawn)
#define AMB mix(vec3(.0497, .1878, .6308), vec3(.62, .52, .95), uDawn)
#define FILL mix(vec3(.2747, .4342, .8714), vec3(1.6, .95, .8), uDawn)
const float PI = 3.14159265;
vec3 bulbs(vec3 was, float k, float p) { return k < .5 ? was : k < 1.5 ? vec3(1., .62, .2) : k < 2.5 ? (p < .5 ? vec3(1., .06, .05) : vec3(1., .86, .74)) : k < 3.5 ? (p < .55 ? vec3(.12, .5, 1.) : vec3(.72, .92, 1.)) : p < .34 ? vec3(1., .16, .55) : p < .67 ? vec3(.1, .95, .62) : vec3(.55, .3, 1.); }      // the big tree's other sets of lights
float sat(float x) { return clamp(x, 0., 1.); }
vec3 lin(int h) { vec3 c = vec3(float(h >> 16), float((h >> 8) & 255), float(h & 255)) / 255.; return pow((c + .055) / 1.055, vec3(2.4)); }
float shade(vec3 p, vec3 n) { vec4 s = uSunM * vec4(p + n * .07 + uSun * .05, 1.); vec3 q = s.xyz * .5 + .5; if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return 1.; q.z -= .0006; float r = 0., a = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) * 6.283; mat2 M = mat2(cos(a), sin(a), -sin(a), cos(a));
  for (int i = 0; i < ${LITE ? 5 : 8}; i++) { float g = float(i) * 2.39996; vec2 o = M * vec2(cos(g), sin(g)) * sqrt((float(i) + .5) / ${LITE ? 5 : 8}.) * (${LITE ? 2.2 : 3.4} / ${S0}.); r += min(texture(uSh0, vec3(q.xy + o, q.z)), texture(uSh1, vec3(q.xy + o, q.z))); } vec2 e2 = abs(q.xy - .5); return mix(r * ${LITE ? .2 : .125}, 1., smoothstep(.36, .49, max(e2.x, e2.y))); }
vec3 moonsky(vec3 d) { vec3 c = mix(mix(lin(0x3A5296) * .85, lin(0x0E1A48), smoothstep(-.02, .5, d.z)), mix(lin(0xFFC98A), lin(0x7C93D8), smoothstep(-.02, .55, d.z)), uDawn); vec3 g = floor(d * 190.), f = fract(d * 190.) - .5; float h = fract(sin(dot(g, vec3(12.99, 78.23, 37.7))) * 43758.5); c += step(.9965, h) * smoothstep(.32, .0, length(f)) * smoothstep(.02, .2, d.z) * (1.2 + .8 * sin(uSec * 2. + h * 9000.)) * (1. - uDawn); return c; }`;
const GONE = `flat in float vGone;\nvoid dissolve() {\n#ifdef ANIM\n if (vGone > 0. && fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))) < vGone) discard;\n#endif\n}\n`;      // comings and goings melt instead of popping. Only things that move have it: a shader that may throw pixels away stops phones from skipping what is hidden
export const FRAG = COMMON + GONE + `
in vec3 vW, vNo, vO; in float vAO; in vec2 vPath; flat in vec4 fA, fB, fEx, fK; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
vec3 lit(vec3 col, vec3 N, float ao, float rough, float metal, float wrap, vec3 V) {
  vec3 q = (vW + N * .32 - uLo) / uSpan, b = min(q, 1. - q); float inb = sat(min(b.x, min(b.y, b.z)) * 30.); q = clamp(q, .003, .997); vec4 E = texture(uLight, q); vec3 D = texture(uDir, q).xyz * 2. - 1.; float dl = length(D); D /= max(dl, .001); dl = min(dl, 1.);
  vec3 lamp = E.rgb * inb * uGain.y; float sky = mix(1., E.a, inb), sh = shade(vW, N), nl = sat((dot(N, uSun) + wrap) / (1. + wrap)), up = N.z * .5 + .5;
  vec3 I = SUNC * 2.7 * nl * sh * uGain.x + FILL * .10 * sat(dot(N, normalize(vec3(.25, -1., .28)))) + AMB * .30 * PI * mix(.25, 1., up) * mix(.35, 1., sky) * ao * uGain.z;
  I += lamp * mix(.25, sat((dot(N, D) + wrap * .6) / (1. + wrap * .6)), dl) * mix(ao, 1., .5); I += (lamp * .30 + SUNC * .12) * ao * uGain.w + vec3(.62, .60, .78) * uTune.y * (1. - abs(N.z)) * mix(ao, 1., .5);      // light thrown back off the snow onto walls and faces
  vec3 c = col * I / PI * (1. - metal * .75); vec3 Rf = reflect(-V, N); float gl = mix(4., 70., pow(1. - rough, 1.5)), rim = pow(1. - sat(dot(N, V)), 4.);
  vec3 S = SUNC * 2.7 * sh * pow(sat(dot(Rf, uSun)), gl) * .5 + lamp * pow(sat(dot(Rf, D)), gl * .5) * .55 + AMB * .35 * (Rf.z * .5 + .5) + lamp * .10; return c + S * (mix(vec3(.035 * (1. - rough)), col * 1.3, metal) + rim * .05);
}
#ifdef FINE
float knit(vec2 q) { float f = abs(fract(q.x) - .5) * 2., r = fract(q.y + f * .75); return (1. - pow(abs(r * 2. - 1.), 2.4)) * smoothstep(0., .22, f) * smoothstep(1., .72, f); }      // one stitch: a little V
/* close up, things are made of something: x = height, y = light and dark, z = shine */
vec3 made(float what, float px) {
  if (what < 2.5) { vec2 q; float s = .062; if (what < 1.5) { float r = length(vO.xy), big = step(1., r), n = big > .5 ? 72. : 30.; s = mix(.062, .125, big); q = vec2(atan(vO.y, vO.x) / 6.2832 * n, vO.z / s / .8); px *= max(1., n * s / 6.2832 / max(r, .02)); } else { s = abs(vO.x) > .32 || fB.x > .5 ? .1 : .062; q = vec2((abs(normalize(vNo).x) > 2. ? vO.y : vO.x) / s, vO.z / s / .8); } float k = smoothstep(.42, .16, px / s), h = knit(q); return vec3(h * s * .34 * k, (h - .55) * .5 * k, 0.); }
  if (what < 3.5) { vec3 a = normalize(fEx.xyz * 2. - 1.), p = vO - a * dot(vO, a) * .955; float k = smoothstep(.075, .02, px), n = texture(uNoise, p * 11. / 8. + fK.y).x, m = texture(uNoise, p * 34. / 8.).y, w = abs(fract(n * 5. + dot(p, vec3(1.7, 2.3, 1.1))) - .5) * 2.; return vec3((w * .6 + m) * .010 * k, ((w - .5) * .30 + (m - .5) * .55) * k, 0.); }
  if (what < 4.5 || what > 8.5) { vec3 p = what < 4.5 ? vO * vec3(1.1, 1.1, 34.) : vO * vec3(34., 1.1, 1.1); float k = smoothstep(.06, .015, px), n = texture(uNoise, p / 8.).x, m = texture(uNoise, vO * 1.6 / 8. + .4).y; return vec3(n * .004 * k, (n - .5) * .34 * k + (m - .5) * .4, (n - .5) * .5 * k); }
  if (what < 6.5) { float k = smoothstep(.05, .015, px), n = texture(uNoise, vO * 15. / 8.).y, m = texture(uNoise, vO * vec3(31., 31., 22.) / 8.).x; return vec3((n * .7 + m * .5) * .014 * k, ((n - .5) * .4 + (m - .5) * .35) * k, 0.); }
  float k = smoothstep(.09, .02, px), n = texture(uNoise, vO * vec3(13., 13., 3.4) / 8. + fK.y).y, m = texture(uNoise, vO * vec3(27., 27., 8.) / 8.).x; return vec3((n + m * .6) * .03 * k, ((n - .5) * .95 + (m - .5) * .6) * k, 0.);
}
#endif
void main() {
  dissolve();
  vec3 N = normalize(vNo), V = normalize(uEye - vW); if (dot(N, V) < -.25) N = -N; float kind = fK.x, dist = distance(uEye, vW); vec3 c; o1 = vec4(N * .5 + .5, dist); if ((abs(fK.z - uHover) < .5 || abs(fK.z - uAlso) < .5) && (uRoot < 0. || abs(fK.w - uRoot) < .5)) o1.w = -dist;
  if (uDawn > .01 && abs(fK.z - uGlass) < .5) { o0 = vec4(mix(fA.rgb, vec3(1.25, .62, .2), uDawn), 1.); return; }
  if (kind > 4.5) {      // windows, lamps, embers, star
    if (uPeer > .5 && fA.w > 1.015 && fA.w < 1.025) { float n = texture(uNoise, vO * .5 / 8.).x;
#ifdef SOFTMOON
      float s = clamp(.9 + dot(N, uMoonL) * 4.6 + (n - .5) * 1.6, 0., 5.); o0 = vec4((vec3(.4, .25, .11) + s * vec3(.13, .125, .082)) * (.9 + .2 * texture(uNoise, vO * 1.7 / 8.).y), 1.); return; }      // the moon, softly brushed
#else
      o0 = vec4(fA.rgb * (.86 + .3 * n), 1.); return; }
#endif
    float n = texture(uNoise, vO * 1.3 / 8. + fK.y).x; c = fA.rgb * mix(vec3(.92, .62, .42), vec3(1.), sat(n * 2.4 - .7)) * fA.w * (1. + fB.x * sin(6.2832 * (uT * fB.y + fK.y))); o0 = vec4(c, 1.); return; }
  if (kind > 3.5) { float p = fEx.w, r = 3. + floor(p * 4.); c = fEx.rgb * fEx.rgb; if (abs(fK.z - ${A_('tree')}.) < .5) { float d = uTree.x + p * .8 - vW.z; c = bulbs(c, d > 0. ? uTree.z : uTree.y, fract(p * 7.3)) * (1. + 2.2 * smoothstep(1.4, 0., abs(d - .5))); } c *= (3.8 + 1.9 * sin(6.2832 * (r * uT + p * 13.7))); o0 = vec4(c, 1.); return; }
  float cr = pow(clamp(vAO, .004, 1.), uTune.x); vec3 P = vO * fB.y + fK.y * 37.; float big = texture(uNoise, P * .55 / 8.).x, mid = texture(uNoise, P * 1.7 / 8.).y, st = texture(uNoise, P * vec3(1.5, 1.5, 2.6) * 1.1 / 8.).z;
  if (kind > 2.5) {      // the pond
    vec3 q = vO; float a = texture(uNoise, q * .16 / 8. + .3).x; c = mix(lin(0x6FA9BC), lin(0xB4D8DF), sat(a * 3. - 1.)); c = mix(c, lin(0xE6EFF4), sat(texture(uNoise, q * .5 / 8.).y * 4. - 2.15));
    for (int i = 0; i < 3; i++) { vec2 o = i == 0 ? vec2(1., 9.) : i == 1 ? vec2(-6., 7.) : vec2(7., 11.); float s = i == 0 ? .26 : i == 1 ? .2 : .31, w = .5 + .5 * sin(length(q.xy + o) * s * 20. + (texture(uNoise, q * s * .25 / 2.).x - .5) * 14.); c = mix(c, lin(0xF2F7FA), sat(w * 40. - 39.2) * sat(texture(uNoise, q * (.33 + s * .4) / 8. + .6).x * 7. - 3.6) * .55); }
    c = lit(c * .9, vec3(0., 0., 1.), 1., .9, 0., 0., V); vec2 uv = gl_FragCoord.xy / uRes; float fr = .19 + .85 * pow(1. - sat(V.z), 5.), fz = sat(texture(uNoise, q * .45 / 8.).x * 3. - 1.35) * .012; vec3 r = vec3(0.);
    for (int i = 0; i < 5; i++) r += min(texture(uRefl, uv + vec2(float(i) - 2., (float(i * 2 % 5) - 2.) * 1.6) * (.0007 + fz * .35)).rgb, 6.); vec3 rd = reflect(-V, vec3(0., 0., 1.)); float md = acos(min(dot(rd, uMoon), 1.)); r = r / 5. + vec3(.86, .92, 1.) * (smoothstep(.0185, .009, md) * 1.7 + exp(-md * 60.) * .45); o0 = vec4(c + r * fr, 1.); return; }
  c = fA.rgb;
  if (kind > 1.5) {      // trodden snow and cobbles
    float n = texture(uNoise, vO * .8 / 8.).y; vec3 snow = mix(lin(0xDDE6F2), lin(0xF3F3F3), n); c = mix(snow, lin(0xC3C6D3), sat((vPath.x + (n - .5) * .9 - .35) / .27) * .8); float k = sat((vPath.y + (n - .5) * 1.3 - .45) / .35) * .72;
    if (k > .01) { vec2 g = vO.xy * 1.5, i = floor(g), f = fract(g); float d1 = 9., d2 = 9., id = 0.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 o = vec2(float(x), float(y)), h = fract(sin(vec2(dot(i + o, vec2(127.1, 311.7)), dot(i + o, vec2(269.5, 183.3)))) * 43758.5); float d = length(o + h - f); if (d < d1) { d2 = d1; d1 = d; id = h.x; } else if (d < d2) d2 = d; } c = mix(c, mix(lin(0xE9EFF5), mix(lin(0x8F8D98), lin(0xB5A9A2), id), sat((d2 - d1) * .5 / .09)), k); } }
  float val = ((big - .5) * .85 + (mid - .5) * .55 + (st - .5) * .35) * fA.w + fK.y * .12 + .94; float mx = max(c.r, max(c.g, c.b)); c = max(mx - (mx - c) * (1.84 - val), 0.) * max(val, 0.);
  c = mix(c, c * vec3(.38, .38, .62), sat((1. - cr) * .95)); float fm = smoothstep(-.45, .55, dot(N, uSun) + (mid - .5) * .5); c *= mix(vec3(.74, .80, .94), vec3(1.12, 1.04, .95), fm);
  c = mix(c, mix(lin(0xB4C2E4), lin(0xE9EFF5), fm), smoothstep(.45, .8, N.z + (mid - .5) * .9) * fB.x);
  for (int i = 0; i < 8; i++) if (uSplat[i].w > 0.) { float d = length(vW - uSplat[i].xyz) + (mid - .5) * .5 + (st - .5) * .3; c = mix(c, lin(0xF3F6FC), smoothstep(.42, .3, d) * uSplat[i].w); }      // snowballs leave a mark
  float gloss = 0., ht = (mid + st * .6) * .06 * smoothstep(60., 20., dist);
#ifdef FINE
  float px = max(length(dFdx(vO)), length(dFdy(vO))), what = floor(fEx.w * 255. + .5); if (kind < .5 && what > .5) { vec3 d = made(what, px); ht += d.x; c *= max(.25, 1. + d.y); gloss = d.z; }
#endif
  vec3 h = dFdx(vW), g = dFdy(vW), r1 = cross(g, N), r2 = cross(N, h); float  dt = dot(h, r1); vec3 gr = sign(dt) * (dFdx(ht) * r1 + dFdy(ht) * r2); vec3 Nb = normalize(abs(dt) * N - gr * .8 + N * 1e-9);
  vec3 L = lit(c, Nb, mix(cr, 1., .3), clamp(abs(fB.z) + gloss * .3, .05, 1.), fB.w, kind > .5 ? .22 : .06, V); if (fB.z < 0.) L += c * .32;
#ifdef FINE
  if (kind > .5) { float s = .035, k = smoothstep(.8, .25, px / s); if (k > 0.) { vec3 i = floor(vO / s), f = fract(vO / s) - .5; float r = fract(sin(dot(i, vec3(12.99, 78.23, 37.72))) * 43758.55), w = fract(r * 71.3 + dot(V, vec3(9.1, 7.3, 5.7))); L += (L * 5. + .12) * step(.965, r) * smoothstep(.12, 0., abs(w - .5)) * smoothstep(.5, .1, length(f)) * k; } }      // frost catching the light
#endif
 if (abs(fK.z - ${A_('robin')}.) < .5) L = L * 1.35 + c * .3; o0 = vec4(L, 1.);      // a little light of his own: he is the one to follow
}`;
export const SMOKE = COMMON + `in vec3 vW, vNo, vO; in float vAO; flat in vec4 fA, fB, fEx, fK; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; void main() { if (vW.z < uClip) discard; float a = pow(sat(abs(dot(normalize(vNo), normalize(uEye - vW)))), 1.15) * .10; o0 = vec4(lin(0xA9BCEA) * .5 * a, a); o1 = vec4(0.); }`;
export const PICK = COMMON + `in vec3 vW, vNo, vO; in float vAO; flat in vec4 fA, fB, fEx, fK; out vec4 o; void main() { o = vec4(vW, (fK.x > 2.5 && fK.x < 3.5 ? 250. : fK.z) + 1. + fK.w * 256.); }`, DEPTH = `precision highp float; ` + GONE + `out vec4 o; void main() { dissolve(); o = vec4(1.); }`;
export const FINE = { ...(LOOK > 2 && !LITE ? { FINE: 1 } : {}), ...(LOOK > 0 ? { SOFTMOON: 1 } : {}) }, mat = (f, d, x = {}) => new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VERT, fragmentShader: f, uniforms: U, defines: { ...FINE, ...d }, side: T.DoubleSide, ...x });
