// The realistic look, tried on one stretch of the walkable world: a South Carolina salt marsh where a creek meets the sea.
// Everything is in metres from the ring, with the sea toward -z and the creek running back to +z. Colours are display-ready, with no lights
// or shadows at run time. The grass is pictures on crossed cards, each tree is one picture facing you, and the shore trees hide where the
// simpler land begins.
const MARSH = (() => {
  // The sun's place in the sky picture, turned to shine ahead and to the left, over the sea
  const SKYTURN = '.27', ss = sst, cl = clamp, EDGE = 112, WATER = 900;
  // The creek's middle, half its width, and the height of the ground. Shader and script use the same creek
  const mid = z => 1.5 * Math.sin(z * .11) + 14 * ss(50, 110, z) * Math.sin((z - 50) * .05), half = z => mix(4.4, 15, ss(2, -42, z));
  const CREEK = `float cmid(float z){return 1.5*sin(z*.11)+14.*smoothstep(50.,110.,z)*sin((z-50.)*.05);}float chalf(float z){return mix(4.4,15.,1.-smoothstep(-42.,2.,z));}`;
  function ground(x, z) {
    const n = Math.sin(x * .21 + 1) * Math.cos(z * .17) * .5 + Math.sin(x * .07 - z * .09) * .5, e = Math.abs(x - mid(z)) - half(z), shore = ss(-24, -58, z + n * 7);
    const land = .55 + .12 * n + .1 * ss(6, 1, e) + 1.5 * ss(62, 100, Math.hypot(x, z)) * (1 - shore) - 3.2 * shore, bed = -.45 - 1.6 * ss(-12, -60, z);
    return mix(Math.min(bed, land), land, ss(-1.6, .9, e));
  }
  function make(world) {
    const T = THREE, g = new T.Group(), tl = new T.TextureLoader(), tex = (u, rep) => tl.loadAsync(u).then(t => { t.colorSpace = T.NoColorSpace; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; });
    let s = 11; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const sunD = new V(-.3, .78, -.55).normalize();
    return Promise.all([tex('amazon/sky.jpg', 1), tex('dust/noise.jpg', 1), tex('dust/sand.jpg', 1), tex('dust/leaves.jpg', 1), tex('amazon/grass.webp'), tex('dust/trees.webp')]).then(([sky, noi, mud, leaf, blade, tree]) => {
      sky.wrapT = T.ClampToEdgeWrapping;
      const u = { t: { value: 0 }, eye: { value: new V() }, sun: { value: sunD }, sky: { value: sky }, noi: { value: noi }, mud: { value: mud }, leaf: { value: leaf }, blade: { value: blade }, tree: { value: tree }, eel: { value: new V(0, 0, 999) }, you: { value: new V(0, 0, 999) } };
      // vw is the place in the marsh, and eye is where you look from, also in the marsh
      const COM = `uniform float t;uniform vec3 eye,sun,eel,you;uniform sampler2D sky,noi,mud,leaf,blade,tree;varying vec3 vw;varying vec2 vu;${CREEK}
const vec3 HZ=vec3(.79,.83,.87);vec3 skyAt(vec3 d,float b){return mix(textureLod(sky,vec2(atan(d.x,-d.z)/6.2831853+${SKYTURN},1.-acos(clamp(d.y,0.,1.))/1.7181),b).rgb,HZ,smoothstep(.12,0.,d.y));}
vec3 air(vec3 c,float l){return mix(c,HZ,(1.-exp(-max(l-25.,0.)/520.))*.9);}`, PV = 'gl_Position=projectionMatrix*modelViewMatrix*vec4(vw,1.);';
      const mat = (vs, fs, o = {}) => new T.ShaderMaterial({ uniforms: u, vertexShader: COM + vs, fragmentShader: COM + fs, ...o }), add = (geo, m, order = 0) => { const o = new T.Mesh(geo, m); o.frustumCulled = false; o.renderOrder = order; g.add(o); return o; };
      // ground, finer near the creek
      { const NX = 96, NZ = 130, p = [], ix = []; for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const z = mix(-EDGE, EDGE, j / NZ), f = i / NX * 2 - 1, x = cl(mid(z) * (1 - Math.abs(f)) + Math.sign(f) * Math.pow(Math.abs(f), 1.7) * EDGE, -EDGE, EDGE); p.push(x, ground(x, z), z); if (i < NX && j < NZ) { const k = j * (NX + 1) + i; if (Math.hypot(x, z) < EDGE - 1) ix.push(k, k + NX + 1, k + 1, k + 1, k + NX + 1, k + NX + 2); } }
        const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setIndex(ix); q.computeVertexNormals();
        add(q, mat(`varying vec3 vn;void main(){vn=normal;vw=position;vu=uv;${PV}}`, `varying vec3 vn;void main(){float l=length(vw-eye),n=texture2D(noi,vw.xz*.035).g,n2=texture2D(noi,vw.zx*.21).r,d=mix(texture2D(mud,vw.xz*.31).g,.22,smoothstep(8.,60.,l))*3.6;
vec3 wet=vec3(.25,.21,.155),grn=mix(vec3(.30,.31,.13),vec3(.42,.38,.20),n2),dry=mix(texture2D(leaf,vw.xz*.16).rgb*1.35,vec3(.34,.29,.17),.35);float e=abs(vw.x-cmid(vw.z))-chalf(vw.z);
vec3 c=mix(wet,grn,smoothstep(.8,3.5,e+n*2.-1.)*smoothstep(.25,.5,vw.y));c=mix(c,dry,smoothstep(1.1,1.7,vw.y+(n-.5)*.5));c=mix(c,vec3(.62,.55,.42),smoothstep(-26.,-38.,vw.z+n*8.)*smoothstep(-.6,.1,vw.y)*.8);
c*=(.55+.5*d)*(.62+.55*max(dot(normalize(vn),sun),0.)+.2*n);float damp=smoothstep(.42,.02,vw.y);vec3 v=normalize(vw-eye);c=mix(c,skyAt(reflect(v,vec3(0.,1.,0.)),4.),damp*.45*pow(1.-max(-v.y,0.),3.));gl_FragColor=vec4(air(c,l),1.);}`)); }
      // water: brown in the creek, greener at sea, and a darker edge where the grass is reflected
      add(new T.CircleGeometry(WATER, 64).rotateX(-Math.PI / 2), mat(`void main(){vw=position+vec3(0.,.02,0.);vu=uv;${PV}}`, `void main(){vec3 d=vw-eye;float l=length(d);d/=l;float out1=smoothstep(-15.,-90.,vw.z),f=1./(1.+l*.03);vec2 p=vw.xz;
vec2 w=(texture2D(noi,p*.11+vec2(t*.012,t*.02)).rg-.5+(texture2D(noi,p.yx*.27-vec2(t*.03,t*.011)).gr-.5)*exp(-l/60.))*mix(.16,.42,out1)*exp(-l/260.);w+=(texture2D(noi,p*.021+t*.006).rg-.5+texture2D(noi,mat2(.8,.6,-.6,.8)*p*.0067-t*.003).gr-.5)*.2*out1;
for(int i=0;i<2;i++){vec3 c=i==0?eel:you;vec2 q=p-c.xy;float r=length(q);w+=normalize(q+1e-4)*sin(r*5.-t*7.)*.16*c.z*smoothstep(3.6,.3,r);}
vec3 n=normalize(vec3(w.x*(.35+.65*f),1.,w.y*(.35+.65*f)));float e=chalf(vw.z)-abs(vw.x-cmid(vw.z)),c1=1.-out1;vec3 r=reflect(d,n);r.y=abs(r.y);float F=.03+.97*pow(1.-max(dot(-d,n),0.),5.);
vec3 body=mix(vec3(.17,.155,.085),vec3(.10,.27,.29),out1),R=skyAt(r,3.5);float bank=smoothstep(3.4,.2,e+w.x*9.)*c1;R=mix(R,vec3(.20,.22,.09)*(.7+.6*texture2D(noi,vec2(p.y*.6,.3)).r),bank*.85);
vec3 c=mix(body,R,clamp(F*1.15+.1,0.,1.));c+=vec3(1.,.93,.78)*pow(max(dot(r,sun),0.),420.)*1.6*(1.-bank);float a=mix(.74,.96,clamp(F*1.4+out1,0.,1.))*smoothstep(-.1,.35,e+out1*9.);if(vw.z<-20.)a=max(a,.9*smoothstep(-20.,-34.,vw.z));gl_FragColor=vec4(air(c,l),a*smoothstep(${WATER}.,${WATER - 70}.,length(p)));}`, { transparent: true, depthWrite: false }), 2);
      // cordgrass: tallest along the creek's edge, as in a real marsh. The list is mixed up so a slow phone can draw only part of it
      const many = (base, n, at) => { const q = new T.InstancedBufferGeometry(); q.setIndex(base.index); for (const k in base.attributes) q.setAttribute(k, base.attributes[k]); for (const k in at) q.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(at[k][0]), at[k][1])); q.instanceCount = n; return q; };
      const G = []; for (let i = 0; i < 3400; i++) { const z = mix(-30, 84, r()), q = r() < .5 ? -1 : 1, x = mid(z) + q * (half(z) + .5 + Math.pow(r(), 1.5) * 7); G.push([x, z, 1.15 + r() * .65, r()]); }
      for (let i = 0; i < 15000; i++) { const a = r() * TAU, d = 92 * Math.sqrt(r()), x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x - mid(z)) > half(z) + 5) G.push([x, z, -1 - r() * .5, r()]); }
      const gs = G.filter(([x, z]) => { const h = ground(x, z); return h > .2 && h < 1.9 && Math.hypot(x, z) < 104; }); for (let i = gs.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [gs[i], gs[j]] = [gs[j], gs[i]]; }
      const card = new T.BufferGeometry(); card.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0, 0, 0, -1, 0, 0, 1, 0, 1, 1, 0, 1, -1], 3)); card.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1], 2)); card.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
      const gg = many(card, gs.length, { o: [gs.flatMap(([x, z, h, k]) => [x, ground(x, z) - .08, z, h]), 4], k: [gs.map(q => q[3]), 1] });
      add(gg, mat(`attribute vec4 o;attribute float k;varying float vk;void main(){vu=uv;vk=k;float a=k*6.283,c=cos(a),s=sin(a);float H=abs(o.w);vec3 q=vec3(position.x*c-position.z*s,0.,position.x*s+position.z*c)*H*(o.w<0.?1.5:.95);q.y=position.y*H*(o.w<0.?.8:1.);float b=position.y*position.y;q.xz+=vec2(.5,-.25)*b*H*(.22*sin(t*1.1+o.x*.13+o.z*.09)+.07*sin(t*3.1+k*40.)+.12);vw=o.xyz+q;${PV}}`,
        `varying float vk;void main(){vec4 x=texture2D(blade,vu);float l=length(vw-eye);if(l<2.4||x.a<mix(.42,.16,smoothstep(8.,70.,l)))discard;float b=dot(x.rgb,vec3(.4,.5,.1)),n=texture2D(noi,vw.xz*.02).g;vec3 c=mix(vec3(.25,.33,.10),vec3(.70,.70,.34),smoothstep(.2,.75,b))*mix(vec3(1.),vec3(1.14,1.,.8),smoothstep(.35,.7,n)*.8);c*=mix(.34,1.08,smoothstep(0.,.75,vu.y))*(.86+.28*vk);vec3 d=normalize(vw-eye);c+=vec3(.26,.24,.07)*pow(max(dot(d,sun),0.),3.)*vu.y;gl_FragColor=vec4(air(c,l),1.);}`, { side: T.DoubleSide }), -2);// drawn first, so the ground behind it is skipped
      // the trees along the land side. Look-alikes, not a survey of what grows here
      const W = []; for (const [n, d0, d1, h0, h1] of [[86, 84, 92, 4, 6.5], [92, 90, 100, 9, 13], [84, 99, 109, 12, 17]]) for (let i = 0; i < n; i++) { const a = (i + r() * .8) / n * TAU, d = mix(d0, d1, r()), x = Math.cos(a) * d, z = Math.sin(a) * d, h = ground(x, z); if (h > .7 && Math.abs(x - mid(z)) > half(z) + 3) W.push([x, h, z, mix(h0, h1, r()), r() * 16 | 0, r()]); }
      for (let i = 0; i < 620; i++) { const a = r() * TAU, d = mix(108, 265, Math.sqrt(r())), x = Math.cos(a) * d, z = Math.sin(a) * d, h = world(x, z); if (h > .9) W.push([x, h - .5, z, mix(11, 18, r()), r() * 16 | 0, r()]); }
      W.sort((a, b) => Math.hypot(a[0], a[2]) - Math.hypot(b[0], b[2])); const quad = new T.PlaneGeometry(1, 1);
      add(many(quad, W.length, { o: [W.flatMap(w => w.slice(0, 4)), 4], k: [W.flatMap(w => w.slice(4)), 2] }), mat(`attribute vec4 o;attribute vec2 k;varying float vk,vy;void main(){float flip=k.y>.5?1.:-1.,S=o.w*1.5;vu=vec2((mod(k.x,4.)+.5+position.x*flip*.98)/4.,(floor(k.x/4.)+.5+position.y*.98)/4.);vk=k.y;vy=position.y+.5;vec2 f=normalize(eye.xz-o.xz);vw=o.xyz+vec3(f.y,0.,-f.x)*position.x*S*1.15+vec3(0.,(position.y+.5-.2)*S,0.);${PV}}`,
        `varying float vk,vy;void main(){vec4 x=texture2D(tree,vu);if(x.a<.35)discard;vec3 c=x.rgb*mix(vec3(.80,.82,.70),vec3(1.02,.96,.72),vk)*mix(.45,1.12,smoothstep(.15,.8,vy));gl_FragColor=vec4(air(c,length(vw-eye)),1.);}`), -1);
      // the eel: a smooth body on a line of points, longer than life so you can see her
      const N = 34, A = 10, ep = new Float32Array((N + 1) * (A + 1) * 3), ei = [], eu = []; for (let j = 0; j <= N; j++) for (let i = 0; i <= A; i++) { eu.push(i / A, j / N); if (j < N && i < A) { const k = j * (A + 1) + i; ei.push(k, k + 1, k + A + 1, k + 1, k + A + 2, k + A + 1); } }
      const eg = new T.BufferGeometry(); eg.setAttribute('position', new T.BufferAttribute(ep, 3)); eg.setAttribute('uv', new T.Float32BufferAttribute(eu, 2)); eg.setIndex(ei);
      const eel = add(eg, mat(`void main(){vu=uv;vw=position;${PV}}`, `void main(){float up=cos(vu.x*6.2832);vec3 c=mix(vec3(.50,.47,.34),vec3(.15,.16,.10),smoothstep(-.3,.5,up))*(.85+.4*texture2D(noi,vu*vec2(1.,5.)).g);vec3 d=normalize(vw-eye);c+=vec3(.5,.55,.55)*pow(max(up,0.),9.)*.5;gl_FragColor=vec4(air(c,length(vw-eye)),1.);}`, { side: T.DoubleSide }));
      const swim = (t, calm) => { const sp = calm ? .6 : 1.7, head = 34 - (t * sp) % 35, line = d => mid(d) * .8 + Math.sin(d * .3) * 1.1; u.eel.value.set(line(head), head, ss(-1, 3, head) * ss(34, 30, head)); eel.visible = head > -.5;
        for (let j = 0; j <= N; j++) { const q = j / N, z = head + q * 2.9, wob = Math.sin(t * sp * 3.4 - q * 8) * .2 * q + line(z), w = .135 * Math.min(1, .45 + q * 7) * Math.pow(1 - q * .96, .55), h = w * (1 + q * .9); for (let i = 0; i <= A; i++) { const a = i / A * TAU, k = (j * (A + 1) + i) * 3; ep[k] = wob + Math.sin(a) * w; ep[k + 1] = .0 + Math.cos(a) * h; ep[k + 2] = z; } } eg.attributes.position.needsUpdate = true; };
      return { g, u, sky, swim, grass: gg, full: gs.length, thin(k) { gg.instanceCount = gs.length * k | 0; } };
    });
  }
  return { ground, make, EDGE, WATER };
})();
