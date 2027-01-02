// The Earth from space: real day and night, the live cloud picture, and the links you have followed. Colours are display-ready.
(root => {
  const D = Math.PI / 180, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const dir = (lon, lat, o = new THREE.Vector3()) => o.set(Math.cos(lat * D) * Math.sin(lon * D), Math.sin(lat * D), Math.cos(lat * D) * Math.cos(lon * D));
  // Where the sun is straight overhead. Good to about a third of a degree.
  function sun(ms) {
    const d = ms / 864e5 - 10957.5, g = (357.529 + .98560028 * d) * D, q = 280.459 + .98564736 * d, L = (q + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * D, e = 23.439 * D;
    const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / D, eot = ((q - ra + 540) % 360 + 360) % 360 - 180, h = (ms / 36e5) % 24;
    return { lat: Math.asin(Math.sin(e) * Math.sin(L)) / D, lon: ((180 - h * 15 - eot + 540) % 360 + 360) % 360 - 180 };
  }

  // The satellites see heat: cold cloud tops are white, warm sea is black. Cold land and the poles look pale too, so each
  // patch of the map is compared with its own warmest quarter, and only what stands out from that counts as cloud.
  async function clouds(img) {
    const W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, W, H);
    const v = new Uint8Array(W * H), rest = () => new Promise(r => setTimeout(r)); for (let y = 0; y < H; y += 128) { const p = g.getImageData(0, y, W, 128).data; for (let i = 0, o = y * W; i < W * 128; i++) v[o + i] = p[i * 4]; await rest(); }
    const gw = 64, gh = 32, s = 32; let bg = new Float32Array(gw * gh); const n = new Uint32Array(256);
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { n.fill(0); for (let j = 0; j < s; j += 2) for (let i = 0; i < s; i += 2) n[v[(y * s + j) * W + x * s + i]]++; let k = 0, q = 0; while (q < 64) q += n[k++]; bg[y * gw + x] = Math.min(k, 158); }
    for (let r = 0; r < 3; r++) { const o = bg.slice(); for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { let a = 0, w = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const yy = y + j; if (yy < 0 || yy >= gh) continue; a += bg[yy * gw + (x + i + gw) % gw]; w++; } o[y * gw + x] = a / w; } bg = o; }
    await rest(); const out = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) { const fy = cl(y / s - .5, 0, gh - 1.001), y0 = fy | 0, ty = fy - y0, polar = 1 - .55 * cl((Math.abs(y / H - .5) - .36) / .1); for (let x = 0; x < W; x++) { const fx = x / s - .5 + gw, x0 = fx | 0, tx = fx - x0, a = x0 % gw, b = (x0 + 1) % gw, k = (bg[y0 * gw + a] * (1 - tx) + bg[y0 * gw + b] * tx) * (1 - ty) + (bg[(y0 + 1) * gw + a] * (1 - tx) + bg[(y0 + 1) * gw + b] * tx) * ty; let q = cl((v[y * W + x] - k - 14) / 105); q = q * q * (3 - 2 * q); out[(H - 1 - y) * W + x] = 255 * Math.pow(q, .8) * polar; } if (y % 128 === 127) await rest(); }
    return { data: out, W, H, at(lon, lat) { const x = Math.round((lon + 180) / 360 * W), y = Math.round((lat + 90) / 180 * H); let a = 0, n = 0; for (let j = -12; j <= 12; j += 3) for (let i = -12; i <= 12; i += 3) { a += out[cl(y + j, 0, H - 1) * W + (x + i + W) % W]; n++; } return a / n / 255; } };
  }

  root.Globe = function (T, big) {
    const S = new T.Scene(), cam = new T.PerspectiveCamera(40, 1, .01, 60), tl = new T.TextureLoader();
    const tex = async (u, o) => { const t = await tl.loadAsync(u); t.colorSpace = T.NoColorSpace; return Object.assign(t, o); };
    const one = new T.DataTexture(new Uint8Array(4), 1, 1); one.needsUpdate = true;
    const skyT = d => { const t = new T.DataTexture(d.data, d.W, d.H, T.RedFormat); t.wrapS = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return t; };
    const U = { day: { value: one }, aux: { value: one }, c0: { value: one }, c1: { value: one }, k: { value: 0 }, noi: { value: one }, near: { value: one }, box: { value: new T.Vector4(0, 0, 1, 1) }, nearK: { value: 0 }, sun: { value: new T.Vector3(0, 0, 1) }, close: { value: 0 }, thin: { value: 0 }, th: { value: 1 } };
    const ball = new T.Mesh(new T.SphereGeometry(1, 128, 80), new T.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `
varying vec3 p;uniform sampler2D day,aux,c0,c1,noi,near;uniform vec4 box;uniform vec3 sun;uniform float k,nearK,close,thin;
vec2 dx,dy;float sky(vec2 u){return mix(textureGrad(c0,u,dx,dy).r,textureGrad(c1,u,dx,dy).r,k)*(1.-.72*thin);}
void main(){vec3 n=normalize(p),v=normalize(cameraPosition-p);float lat=asin(clamp(n.y,-1.,1.)),lon=atan(n.x,n.z);vec2 u=vec2(lon/6.2831853+.5,lat/3.1415927+.5);
 dx=dFdx(u);dy=dFdy(u);dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
 vec3 c=textureGrad(day,u,dx,dy).rgb;vec2 a=textureGrad(aux,u,dx,dy).rg;
 if(nearK>0.){vec2 q=(vec2(lon,lat)*57.29578-box.xy)/(box.zw-box.xy);vec2 e=smoothstep(vec2(0.),vec2(.18),q)*smoothstep(vec2(1.),vec2(.82),q);c=mix(c,texture2D(near,q).rgb,e.x*e.y*nearK);}
 float m=dot(n,sun),d=smoothstep(-.07,.16,m),face=max(dot(n,v),0.),rim=1.-face;
 vec3 up=normalize(vec3(0.,1.,0.)-n*n.y+1e-4),ea=cross(up,n),s=sun-n*m;vec2 off=vec2(dot(s,ea)/max(cos(lat),.2)/6.2831853,dot(s,up)/3.1415927)*.012;
 float w=sky(u),grain=texture2D(noi,u*vec2(64.,32.)).g*.6+texture2D(noi,u*vec2(210.,105.)).g*.4;w=mix(w,smoothstep(.1,.9,w+(grain-.5)*.9*sqrt(w)),.35+.5*close);
 float sh=sky(u+off);
 vec3 warm=mix(vec3(1.,.60,.34),vec3(1.),smoothstep(.0,.30,m));
 vec3 lit=c*warm*(.05+1.18*pow(max(m,0.),.75))*(1.-.45*sh*(1.-w));
 vec3 h=normalize(sun+v);float g=max(dot(n,h),0.);lit+=warm*a.g*d*(pow(g,420.)*.55+pow(g,50.)*.17)*(1.-w);
 vec3 dark=c*vec3(.16,.21,.34)+vec3(.008,.015,.034)+vec3(1.,.74,.42)*a.r*1.7*(1.-.7*w);
 vec3 o=mix(dark,lit,d);o=mix(o,mix(vec3(.13,.16,.24),warm*(.16+.92*pow(max(m,0.),.6)),d),w*.95);
 float air=pow(rim,2.6);o+=d*(vec3(.035,.085,.17)*(1.-.5*w)*(1.-close*.5)+vec3(.24,.50,.95)*air*.85)+(1.-d)*vec3(.02,.05,.11)*air;
 gl_FragColor=vec4(o,1.);}` })); S.add(ball);
    // The thin blue air at the edge, brightest where the sun is on it.
    const halo = new T.Mesh(new T.SphereGeometry(1.14, 64, 40), new T.ShaderMaterial({ uniforms: { sun: U.sun }, side: T.BackSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;uniform vec3 sun;void main(){vec3 o=cameraPosition,d=normalize(p-o);float t=-dot(o,d);vec3 q=o+d*t;float b=length(q)-1.;if(b<-.004)discard;float h=max(b,0.),s=smoothstep(-.22,.35,dot(normalize(q),sun));
 gl_FragColor=vec4((vec3(.45,.72,1.)*exp(-h*95.)*.85+vec3(.14,.34,.85)*exp(-h*34.)*.42)*(.05+.95*s),1.);}` })); S.add(halo);
    { const n = 1100, a = new Float32Array(n * 3), b = new Float32Array(n); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { const z = r() * 2 - 1, f = r() * 6.2832, q = Math.sqrt(1 - z * z); a.set([q * Math.cos(f) * 30, z * 30, q * Math.sin(f) * 30], i * 3); b[i] = Math.pow(r(), 5); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); g.setAttribute('b', new T.BufferAttribute(b, 1)); const st = new T.Points(g, new T.ShaderMaterial({ uniforms: { px: { value: 1 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'attribute float b;uniform float px;varying float q;void main(){q=b;gl_PointSize=px*(1.8+2.6*b);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float q;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.85,.92,1.)*(.45+.75*q)*max(0.,1.-r*r),1.);}' })); S.add(st); S.stars = st; }

    // A link is a glowing ribbon just above the ground. Light runs along it the way the wind, water or animal really goes.
    const links = {}; function link(id, pts) {
      const N = 90, cv = new T.CatmullRomCurve3(pts.map(([x, y]) => dir(x, y)), false, 'centripetal').getSpacedPoints(N), P = [], K = [], I = [];
      cv.forEach((q, i) => { q.normalize(); const a = cv[Math.max(0, i - 1)], b = cv[Math.min(N, i + 1)], side = b.clone().sub(a).cross(q).normalize().multiplyScalar(.02), r = 1.006 + .035 * Math.sin(i / N * Math.PI); for (const s of [-1, 1]) { const w = q.clone().multiplyScalar(r).addScaledVector(side, s); P.push(w.x, w.y, w.z); K.push(i / N, s); } if (i < N) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('q', new T.Float32BufferAttribute(K, 2)); g.setIndex(I);
      const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { th: U.th, t: { value: 0 }, to: { value: 1 }, al: { value: 1 } }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'attribute vec2 q;varying vec2 u;void main(){u=q;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float th,t,to,al;void main(){if(u.x>to)discard;float e=min(1.,abs(u.y)/th),run=fract(u.x*3.-t*.28),f=exp(-e*e*40.)+.34*exp(-e*e*5.)*(1.-e),h=exp(-(to-u.x)*26.)*step(to,.999);gl_FragColor=vec4(vec3(1.,.80,.36)*f*(.62+.75*pow(run,5.)*(1.-smoothstep(.93,1.,run))+h*1.6)*al,1.);}' }));
      m.renderOrder = 3; S.add(m); return links[id] = m.material.uniforms;
    }
    const G = { S, cam, U, dir, lon: -40, lat: 14, d: 4, off: 0, links, link, sun: sun(Date.now()), sky: null,
      async load() { const [d, a, n] = await Promise.all([tex(big ? 'day.webp' : 'day2.webp', { anisotropy: 4, wrapS: T.RepeatWrapping }), tex('night.webp', { wrapS: T.RepeatWrapping }), tex('../dust/noise.jpg', { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping })]); U.day.value = d; U.aux.value = a; U.noi.value = n; },
      // Shows a cloud picture. The second one fades in over the first.
      async show(img) { const d = await clouds(img), t = skyT(d); if (!G.sky) { U.c0.value = U.c1.value = t; U.k.value = 0; } else { const old = U.c0.value; if (old !== U.c1.value) old.dispose(); U.c0.value = U.c1.value; U.c1.value = t; U.k.value = 0; G.fade = true; } G.sky = d; },
      near(t, box) { U.near.value = t; U.box.value.set(...box); },
      place(t, dt) { if (G.fade) { U.k.value = Math.min(1, U.k.value + dt / 1.6); if (U.k.value >= 1) G.fade = false; } dir(G.sun.lon, G.sun.lat, U.sun.value); dir(G.lon, G.lat, cam.position).multiplyScalar(G.d); cam.up.set(0, 1, 0); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); for (const k in links) links[k].t.value = t; },
      // the distance at which the whole planet fits the screen
      fit() { const v = cam.fov * D / 2, h = Math.atan(Math.tan(v) * cam.aspect), m = Math.min(v, h); return 1 / Math.sin(m * (cam.aspect < 1 ? .93 : .84)); } };
    return G;
  };
  root.Globe.sun = sun; root.Globe.clouds = clouds;
})(window);
