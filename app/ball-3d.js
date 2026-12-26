'use strict';
// Draws a ball in 3D with its painting: turning, cracking along real lines and breaking into the pieces between them. Pictures needed by a painting come from look/fx/ball-sheet.webp and the team logos.
const Ball3 = (() => {
  const TAU = Math.PI * 2, clampN = (x, a, b) => Math.min(b, Math.max(a, x));
  // ---- the small pictures ----
  const grab = async src => { let im; if (typeof createImageBitmap === 'function' && typeof document === 'undefined') im = await createImageBitmap(await (await fetch(src)).blob()); else { im = new Image(); im.src = src; await im.decode(); } const w = im.width, h = im.height, c = typeof document === 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); return x; };
  const cut = (x, a, b, w, h) => ({ w, h, data: x.getImageData(a, b, w, h).data });
  let sheet; const logos = {};
  async function art(d) {
    sheet ||= grab('look/fx/ball-sheet.webp').then(x => { const A = {}, S = BALLSHEET.small, rows = Math.ceil(S.length / 8); S.forEach((k, i) => { A[k] = cut(x, i % 8 * 128, (i >> 3) * 128, 128, 128); }); BALLSHEET.big.forEach((k, i) => { A[k] = cut(x, i % 4 * 256, rows * 128 + (i >> 2) * 256, 256, 256); }); A.land = cut(x, 0, rows * 128 + Math.ceil(BALLSHEET.big.length / 4) * 256, 512, 256); return A; });
    const A = await sheet, t = ['team', 'orn'].includes(d.p[0]) ? d.p[1] : -1; if (t < 0) return A; logos[t] ||= grab(`art/logo${t}.png`).then(x => cut(x, 0, 0, x.canvas.width, x.canvas.height)); return { ...A, ['t' + t]: await logos[t] };
  }
  const painted = {}; const paint = (id, n) => painted[id + n] ||= art(BALLDEF.of(id)).then(A => BallPaint.paint(BALLDEF.of(id), n, A)).catch(e => { delete painted[id + n]; throw e; });
  // ---- the pieces: cells around scattered points, their edges are the cracks ----
  const unit = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  let body; function pieces() {
    if (body) return body; const N = 46, C = BallPaint.dots(N, .62, 13), hit = unit([.25, .3, .92]), V = [], K = 5; let sd = 11; const rand = () => (sd = sd * 16807 % 2147483647) / 2147483647, wob = p => { const n = (a, b) => BallPaint.fbm(p[0] * 3.1 + a, p[1] * 3.1 + b, p[2] * 3.1 + a - b, 3) - .5; return unit([p[0] + n(3, 9) * .26, p[1] + n(17, 2) * .26, p[2] + n(5, 31) * .26]); };
    const when = p => clampN(Math.acos(clampN(dot(p, hit), -1, 1)) / Math.PI * .92 + (BallPaint.noise(p[0] * 5 + 4, p[1] * 5, p[2] * 5) - .5) * .34, .02, .99), seen = {}, ord = (a, b) => { const m = unit([a[0] + b[0], a[1] + b[1], a[2] + b[2]]), k = m.map(v => v.toFixed(3)).join(); return seen[k] ??= when(m); };
    C.forEach((c, i) => {
      const u = unit(cross(Math.abs(c[1]) > .9 ? [1, 0, 0] : [0, 1, 0], c)), v = cross(c, u); let P = [[-3, -3], [3, -3], [3, 3], [-3, 3]];
      C.forEach((o, j) => { if (j === i) return; const n = [c[0] - o[0], c[1] - o[1], c[2] - o[2]], a = dot(u, n), b = dot(v, n), k = dot(c, n), f = p => p[0] * a + p[1] * b + k, Q = []; P.forEach((p, q) => { const r = P[(q + 1) % P.length], fp = f(p), fr = f(r); if (fp >= 0) Q.push(p); if (fp >= 0 !== fr >= 0) { const t = fp / (fp - fr); Q.push([p[0] + (r[0] - p[0]) * t, p[1] + (r[1] - p[1]) * t]); } }); P = Q; });
      const at = p => unit([c[0] + u[0] * p[0] + v[0] * p[1], c[1] + u[1] * p[0] + v[1] * p[1], c[2] + u[2] * p[0] + v[2] * p[1]]), rn = rand(), ce = wob(c), put = (p, d, o, k, far) => { const w = wob(p); V.push(w[0], w[1], w[2], ce[0], ce[1], ce[2], d, o, rn, k, far); };
      P.forEach((a, q) => {
        const b = P[(q + 1) % P.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 1e-3) return; const h = Math.abs(a[0] * b[1] - a[1] * b[0]) / len, A3 = at(a), B3 = at(b), o = ord(A3, B3), g = (r, s) => { const e = unit(A3.map((v, i) => v + (B3[i] - v) * s)); return unit(c.map((v, i) => v + (e[i] - v) * r)); }, T = [];
        for (let r = 0; r < K; r++) for (let s = 0; s <= r; s++) { const R = r + 1, A = [r / K, r ? s / r : 0], B = [R / K, s / R], D = [R / K, (s + 1) / R]; T.push([A, B, D]); if (s < r) T.push([A, D, [r / K, (s + 1) / r]]); }
        [0, 1].forEach(k => T.forEach(t => t.forEach(([r, s]) => put(g(r, s), h * (1 - r), o, k, 0))));
        for (let s = 0; s < K; s++) { const p = g(1, s / K), r = g(1, (s + 1) / K); [[p, 0], [r, 0], [r, 1], [p, 0], [r, 1], [p, 1]].forEach(([x, w]) => put(x, 0, o, 2, w)); }
      });
    });
    return body = { v: new Float32Array(V), n: V.length / 11 };
  }
  // ---- shaders ----
  const COM = `precision highp float;
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
vec3 hue(float h){return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);}`;
  const VS = `attribute vec3 p,c;attribute vec4 q;attribute float w;uniform mat4 V;uniform mat3 M;uniform float x,gap,t;varying vec3 o,n,s;varying vec4 a;varying float f;
vec3 turn(vec3 v,vec3 k,float r){float C=cos(r),S=sin(r);return v*C+cross(k,v)*S+k*dot(k,v)*(1.-C);}
void main(){float k=q.w,r=k==1.?.9:k==2.?mix(1.,.9,w):1.;vec3 P=p*r,N=k==1.?-p:k==2.?normalize(cross(cross(p,c),p)):p;float e=x*(.75+q.z*.8);
vec3 ax=normalize(vec3(q.z-.5,fract(q.z*7.3)-.5,fract(q.z*3.1)-.5)+.001);float an=e*(2.+fract(q.z*13.7)*7.);
P=c+turn(P-c,ax,an);N=turn(N,ax,an);vec3 W=M*(P-c+c*(1.+gap*(.5+q.z)));vec3 D=M*c;W+=D*e*(1.1+fract(q.z*5.7)*1.5);W.y+=e*(.5)-e*e*1.35;W*=1.;
o=p;s=W;n=M*N;a=vec4(k==2.?w:q.x,q.y,q.z,k);f=e;gl_Position=V*vec4(W,1.);}`;
  const FS = `#extension GL_OES_standard_derivatives:enable
${COM}
uniform samplerCube C,H;uniform mat3 M;uniform vec3 E,gl,g2;uniform float only,m,cr,hot,x,al,t,rain,gap;varying vec3 o,n,s;varying vec4 a;varying float f;
vec3 lin(vec3 v){return pow(v,vec3(2.2));}
float box(vec3 d,vec3 c,vec3 u,vec3 r,vec2 z,float b){float k=dot(d,c);if(k<=0.)return 0.;vec2 q=vec2(dot(d,r),dot(d,u))/k;q=abs(q)/z;float e=max(q.x,q.y);return 1.-smoothstep(1.-b,1.+b,e);}
vec3 env(vec3 d,float b){float y=d.y*.5+.5;vec3 v=mix(vec3(.018,.02,.034),vec3(.16,.18,.26),y*y);v+=vec3(1.15,1.12,1.05)*2.6*box(d,normalize(vec3(-.55,.72,.62)),normalize(vec3(.45,.68,-.38)),normalize(vec3(.78,-.05,.6)),vec2(.42,.3),.08+b);
v+=vec3(.55,.7,1.)*1.5*box(d,normalize(vec3(.95,.12,-.05)),vec3(0.,1.,0.),vec3(0.,0.,1.),vec2(.16,1.1),.2+b);v+=vec3(1.,.62,.86)*.8*box(d,normalize(vec3(-.96,-.1,-.2)),vec3(0.,1.,0.),vec3(0.,0.,1.),vec2(.12,.9),.25+b);v+=vec3(.1,.12,.2)*smoothstep(-.2,-1.,d.y);return v;}
void main(){if(a.w>.5&&x<=0.&&gap<=0.)discard;vec3 p=normalize(o),N=normalize(n),Vw=normalize(E-s);float k=a.w;vec3 col;float al2=al;
if(k<.5){vec4 T=textureCube(C,p);vec3 alb=lin(T.rgb);vec3 u=normalize(cross(p,vec3(.31,.9,.27))),w=cross(p,u);float d=.013;vec4 h0=textureCube(H,p);float gr=h0.a,gx=textureCube(H,p+u*d).a-gr,gy=textureCube(H,p+w*d).a-gr;
float gem=step(m,.5),met=step(.5,m)*step(m,1.5),glo=step(1.5,m)*step(m,2.5),holo=step(3.5,m)*step(m,4.5),mat=step(4.5,m);vec3 nl=p;if(gem>.5){nl=normalize(h0.rgb*2.-1.);nl=normalize(mix(p,nl,.82*smoothstep(.55,.95,gr)));}
nl=normalize(nl-(u*gx+w*gy)*1.5);if(m>2.5&&m<3.5||mat>.5){vec3 q=p*(mat>.5?70.:46.);vec3 c=fract(q)-.5;nl=normalize(nl+(vec3(h1(floor(q)),h1(floor(q)+3.),h1(floor(q)+7.))-.5)*.05);}
vec3 NN=normalize(N+M*(nl-p));float nv=max(dot(NN,Vw),0.),fr=pow(1.-nv,5.);vec3 R=reflect(-Vw,NN);vec3 L=normalize(vec3(-.5,.72,.65));float df=max(dot(NN,L),0.),wr=max(dot(NN,L)*.5+.5,0.);float ri=pow(1.-max(dot(N,Vw),0.),3.);
float ro=gem>.5?.01:met>.5?.1:glo>.5?.02:holo>.5?.04:mat>.5?.9:.5;vec3 sp=env(R,ro);
if(gem>.5){vec3 I=refract(-Vw,NN,.66);float in1=box(normalize(I+vec3(h0.r,h0.g,0.)*.5),normalize(vec3(.4,-.6,-.6)),vec3(0.,1.,0.),vec3(1.,0.,0.),vec2(.8,.8),.6);col=alb*(.1+.72*wr*wr+.62*in1)+sp*(.13+.7*fr)*mix(vec3(1.),alb,.15)+alb*ri*.45;}
else if(met>.5)col=alb*(.1+.3*df)+sp*mix(alb*1.25,vec3(1.),fr)*1.05;
else if(holo>.5){float hh=dot(NN,vec3(.8,.9,.3))*1.3+dot(p,vec3(.7,.4,.6))*.6+t*.05;vec3 ir=hue(fract(hh));col=mix(alb,lin(ir*.65+.35),.42)*(.3+.95*wr*wr)+sp*(.22+.6*fr)*mix(vec3(1.),ir,.35);}
else col=alb*(.09+1.25*df*.82+.22*wr)+sp*((glo>.5?.05:mat>.5?.006:.022)+(mat>.5?.04:.42)*fr);
col+=vec3(.35,.45,.75)*ri*.1;col*=mix(.35,1.,smoothstep(.0,.9,gr));col+=alb*T.a*(1.7+.25*sin(t*2.1+p.x*6.+p.y*4.));
float on=smoothstep(a.y,a.y+.07,cr),wd=(.007+.021*smoothstep(a.y,a.y+.7,cr))*(.85+.35*sin(p.x*31.+p.y*23.)*sin(p.z*37.-p.y*19.))*on;vec3 G=rain>.5?lin(hue(fract(p.x*.6+p.y*.5+t*.12))*.75+.25):mix(gl,g2,.5+.5*sin(p.x*7.+t*2.3));
if(on>.001){float e=a.x,l=1.-smoothstep(wd*.45,wd,e),g=exp(-e*e/(wd*wd*5.));col=mix(col,vec3(.01),(1.-smoothstep(wd,wd*2.1,e))*.55*on);col=mix(col,G*2.6+hot*2.,l);col+=G*g*(.4+hot*.75)*on;}
col+=mix(alb,G,.35)*hot*(.12+.5*ri);}
else{vec3 G=rain>.5?lin(hue(fract(p.x*.6+p.y*.5+t*.12))*.75+.25):mix(gl,g2,.5);vec3 alb=lin(textureCube(C,p).rgb);float df=max(dot(N,normalize(vec3(-.5,.72,.65)))*.5+.5,0.),nv=pow(1.-abs(dot(N,Vw)),3.),lit=exp(-x*1.1);
if(k>1.5)col=alb*(.35+.75*df)*(1.-.55*a.x)+G*(.12+1.5*a.x*a.x)*lit;else{float e=a.x;col=alb*(.10+.34*df*df)+vec3(.25,.3,.45)*nv*.25+G*(exp(-e*e*160.)*1.1+.1)*lit;}}
if(only>.5){float on=smoothstep(a.y,a.y+.07,cr),wd=(.011+.017*smoothstep(a.y,a.y+.7,cr))*on+1e-4,e=a.x;float q=(1.-smoothstep(wd*.55,wd,e))*on*step(k,.5),b=(1.-smoothstep(wd,wd*2.3,e))*.62*on*step(k,.5);float A=max(q,b);gl_FragColor=vec4(vec3(1.)*q,A);return;}col*=1.08;col=col*(1.+col*.12)/(1.+col*.62);col=pow(max(col,0.),vec3(1./2.2));al2*=1.-smoothstep(1.15,1.75,f);gl_FragColor=vec4(col*al2,al2);}`;
  // The painting lies on the game's own shape. It is turned into a picture box around the ball once, so that every piece can look up its colour.
  const BV = `attribute vec3 p;attribute vec2 u;attribute float r;uniform mat3 F;varying vec2 v;varying vec4 o;void main(){v=u;o=vec4(p,r);vec3 q=F*p;gl_Position=vec4(q.x,q.y,q.z*.1-.05,q.z);}`, BF = `${COM}varying vec2 v;varying vec4 o;uniform sampler2D T;void main(){gl_FragColor=texture2D(T,v);}`;
  const HF = `${COM}varying vec2 v;varying vec4 o;uniform float g;uniform vec3 D[140];void main(){float r=o.w;vec3 p=normalize(o.xyz);float gr=smoothstep(.9895,.9965,r);vec3 n=p;if(g>.5){float b=-2.,c=-2.;vec3 k=p,k2=p;for(int i=0;i<140;i++){float d=dot(D[i],p);if(d>b){c=b;b=d;k2=k;k=D[i];}else if(d>c){c=d;k2=D[i];}}n=normalize(k+(k2-k)*.62+(vec3(h1(k+k2),h1(k+k2+3.),h1(k-k2+7.))-.5)*.2);}gl_FragColor=vec4(n*.5+.5,gr);}`;
  const FACES = [[0, 0, -1, 0, -1, 0, 1, 0, 0], [0, 0, 1, 0, -1, 0, -1, 0, 0], [1, 0, 0, 0, 0, 1, 0, 1, 0], [1, 0, 0, 0, 0, -1, 0, -1, 0], [1, 0, 0, 0, -1, 0, 0, 0, 1], [-1, 0, 0, 0, -1, 0, 0, 0, -1]];
  const MAT = { gem: 0, metal: 1, gloss: 2, glow: 2, leather: 3, holo: 4, matte: 5 };
  function make(cv, o = {}) {
    const g = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: !!o.keep }); if (!g) return null; g.getExtension('OES_standard_derivatives');
    const sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); return x; }, prog = (v, f, at) => { const p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, v)); g.attachShader(p, sh(g.FRAGMENT_SHADER, f)); at.forEach((n, i) => g.bindAttribLocation(p, i, n)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p)); const U = {}; return { p, u: n => U[n] ??= g.getUniformLocation(p, n) }; };
    const main = prog(VS, FS, ['p', 'c', 'q', 'w']), bakeC = prog(BV, BF, ['p', 'u', 'r']), bakeH = prog(BV, HF, ['p', 'u', 'r']), P = pieces(), S = BallPaint.shape(), buf = (d, t = g.ARRAY_BUFFER) => { const b = g.createBuffer(); g.bindBuffer(t, b); g.bufferData(t, d, g.STATIC_DRAW); return b; }, vb = buf(P.v), pb = buf(S.P), ub = buf(S.U), rb = buf(S.rad), ib = buf(S.ix, g.ELEMENT_ARRAY_BUFFER), fb = g.createFramebuffer(), N = o.box || 1024;
    const cube = () => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_CUBE_MAP, t); for (let i = 0; i < 6; i++) g.texImage2D(g.TEXTURE_CUBE_MAP_POSITIVE_X + i, 0, g.RGBA, N, N, 0, g.RGBA, g.UNSIGNED_BYTE, null); [[g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(([k, v]) => g.texParameteri(g.TEXTURE_CUBE_MAP, k, v)); return t; }, col = cube(), hgt = cube(), tex = g.createTexture(); let mat = 3, on = true;
    const bake = (pr, to, set) => { g.useProgram(pr.p); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.viewport(0, 0, N, N); g.disable(g.BLEND); g.disable(g.DEPTH_TEST); g.disable(g.CULL_FACE); for (let i = 0; i < 4; i++) g.disableVertexAttribArray(i); g.bindBuffer(g.ARRAY_BUFFER, pb); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 3, g.FLOAT, false, 0, 0); g.bindBuffer(g.ARRAY_BUFFER, ub); g.enableVertexAttribArray(1); g.vertexAttribPointer(1, 2, g.FLOAT, false, 0, 0); g.bindBuffer(g.ARRAY_BUFFER, rb); g.enableVertexAttribArray(2); g.vertexAttribPointer(2, 1, g.FLOAT, false, 0, 0); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, ib); set(); FACES.forEach((f, i) => { g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_CUBE_MAP_POSITIVE_X + i, to, 0); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); const m = new Float32Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) m[c * 3 + r] = f[r * 3 + c]; g.uniformMatrix3fv(pr.u('F'), false, m); g.drawElements(g.TRIANGLES, S.ix.length, g.UNSIGNED_SHORT, 0); }); g.bindFramebuffer(g.FRAMEBUFFER, null); g.bindTexture(g.TEXTURE_CUBE_MAP, to); g.generateMipmap(g.TEXTURE_CUBE_MAP); };
    async function skin(id, n = 1024) {
      const d = BALLDEF.of(id), px = await paint(id, n); if (!on) return; mat = MAT[d.m]; g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, tex); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, n, n, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(px.buffer)); [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(([k, v]) => g.texParameteri(g.TEXTURE_2D, k, v));
      bake(bakeC, col, () => g.uniform1i(bakeC.u('T'), 0)); bake(bakeH, hgt, () => { g.uniform1f(bakeH.u('g'), d.m === 'gem' ? 1 : 0); g.uniform3fv(bakeH.u('D'), new Float32Array(BallPaint.dots(140, .3, 9).flat())); });
    }
    // s: yaw, pitch, roll of the ball, cracks 0-1, hot (light from inside), gap (pieces pushed apart), burst 0-1.9, zoom, x and y of the ball, colours of the light.
    function draw(s = {}) {
      if (!on) return; const w = cv.width, h = cv.height, a = s.yaw || 0, b = s.pitch || 0, c = s.roll || 0, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c), Y = [ca, 0, sa, 0, 1, 0, -sa, 0, ca], X = [1, 0, 0, 0, cb, -sb, 0, sb, cb], Z = [cc, -sc, 0, sc, cc, 0, 0, 0, 1], mm = (p, q) => Array.from({ length: 9 }, (_, i) => p[(i / 3 | 0) * 3] * q[i % 3] + p[(i / 3 | 0) * 3 + 1] * q[3 + i % 3] + p[(i / 3 | 0) * 3 + 2] * q[6 + i % 3]), R = mm(Z, mm(X, Y));
      const far = 5.2, f = 1 / Math.tan(.2) * (s.zoom || 1), as = w / h, k = as > 1 ? 1 : as, zn = .4, zf = 24, V = new Float32Array([f / as * k, 0, 0, 0, 0, f * k, 0, 0, (s.x || 0) * -1, (s.y || 0) * -1, (zf + zn) / (zn - zf), -1, (s.x || 0) * far * 0, 0, 0, 0]); V[8] = -(s.x || 0); V[9] = -(s.y || 0); V[12] = -V[8] * 0; V[14] = 2 * zf * zn / (zn - zf) + -far * V[10]; V[15] = far; V[12] = -far * V[8]; V[13] = -far * V[9]; V[12] = V[8] * -far; V[13] = V[9] * -far;
      const u = main.u; g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.useProgram(main.p); g.enable(g.DEPTH_TEST); g.disable(g.CULL_FACE); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.bindBuffer(g.ARRAY_BUFFER, vb); [[0, 3, 0], [1, 3, 12], [2, 4, 24], [3, 1, 40]].forEach(([i, n, at]) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, g.FLOAT, false, 44, at); });
      g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_CUBE_MAP, col); g.uniform1i(u('C'), 0); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_CUBE_MAP, hgt); g.uniform1i(u('H'), 1); g.activeTexture(g.TEXTURE0);
      g.uniformMatrix4fv(u('V'), false, V); g.uniformMatrix3fv(u('M'), false, new Float32Array([R[0], R[3], R[6], R[1], R[4], R[7], R[2], R[5], R[8]])); g.uniform3f(u('E'), 0, 0, far); const L = (s.light || ['#bfe4ff', '#ffffff']).map(q => [1, 3, 5].map(i => (parseInt(q.slice(i, i + 2), 16) / 255) ** 2.2)); g.uniform3fv(u('gl'), L[0]); g.uniform3fv(u('g2'), L[1] || L[0]);
      [['m', mat], ['cr', s.cracks || 0], ['hot', s.hot || 0], ['x', s.burst || 0], ['gap', s.gap || 0], ['t', s.t || 0], ['al', s.alpha ?? 1], ['rain', s.rain ? 1 : 0], ['only', s.only ? 1 : 0]].forEach(([n, v]) => g.uniform1f(u(n), v)); g.drawArrays(g.TRIANGLES, 0, P.n);
    }
    return { skin, draw, cv, free() { on = false; g.getExtension('WEBGL_lose_context')?.loseContext(); } };
  }
  return { make, paint, art, pieces };
})();
