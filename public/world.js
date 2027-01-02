// The planet. Everything that stands still is modelled on a real globe, R metres in radius. A few lines of shader then
// unroll that globe around wherever you stand: k=0 draws it perfectly flat, k=1 draws the true sphere.
const R=2000,V=THREE.Vector3,C=THREE.Color,TAU=Math.PI*2,D2R=Math.PI/180;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
/* A park map, not a survey: the Pacific is squeezed and the Americas are stretched. Pictures and places go through the same change, so data still lines up */
const WARP=(()=>{const w=[];for(let i=0;i<720;i++){const l=i/2-180;w.push(l>-130&&l<-35?1.25:l<-130||l>150?.55:1)}
  const s=w.map((_,i)=>{let a=0;for(let j=-20;j<=20;j++)a+=w[(i+j+720)%720];return a/41}),t=s.reduce((a,b)=>a+b),c=[0];s.forEach(v=>c.push(c[c.length-1]+v/t*360));return c})();
const toWorld=l=>{const f=clamp((l+180)*2,0,719.999),i=f|0;return mix(WARP[i],WARP[i+1],f-i)-180};
const toReal=l=>{const x=l+180;let a=0,b=720;while(b-a>1){const m=(a+b)>>1;WARP[m]<=x?a=m:b=m}return (a+(x-WARP[a])/(WARP[b]-WARP[a]))/2-180};
const at=(lat,lon,o)=>{const a=lat*D2R,b=toWorld(lon)*D2R;return(o||new V()).set(Math.cos(a)*Math.cos(b),Math.sin(a),-Math.cos(a)*Math.sin(b))};
const latlon=q=>[Math.asin(clamp(q.y,-1,1))/D2R,Math.atan2(-q.z,q.x)/D2R];// longitude in world degrees
const east=(q,o=new V())=>Math.hypot(q.x,q.z)<1e-6?o.set(1,0,0):o.set(q.z,0,-q.x).normalize();
const step=(q,dx,dz,o=new V())=>{const r=Math.hypot(dx,dz);if(!r)return o.copy(q);const e=east(q),s=new V().crossVectors(e,q),a=r/R;return o.copy(q).multiplyScalar(Math.cos(a)).addScaledVector(e,dx/r*Math.sin(a)).addScaledVector(s,dz/r*Math.sin(a))};

/* Places: name, lat, lon, the page of its ride if it has one, island [radius, height] if the real one is too small to see, and what the plan has in mind */
const PLACES=[
 {id:'city',n:'Front Range city',at:[40,-103.5],p:'The one city. Streets run straight into dry forest, so this is where people, elk and wildfire meet.',w:'Fire weather forecasts, smoke, and the tornado and weather map from Meteora out on the plains.'},
 {id:'arctic',n:'Utqiaġvik',at:[69.8,-154],p:'A town on the Arctic coast, home to Iñupiat whaling families and one of four NOAA observatories that take the pulse of the air.',w:'Sea ice, thawing ground and how life here has changed, told with people from the community.'},
 {id:'green',n:'Greenland ice',at:[69,-42],p:'Up to two miles thick, with blue meltwater on top.',w:'Melt the ice here, then ride to the hurricane coast and see how far up the street the sea has come.'},
 {id:'delta',n:'Low country',at:[51.5,7],p:'Farms, some of them below sea level, kept dry by walls and pumps.',w:'Set the sea wall for 2100, then find out whether you built it high enough.'},
 {id:'sav',n:'Savanna',at:[-2.5,33.5],p:'Herds follow the rain. So do the farmers.',w:'Read a seasonal rain forecast and decide when to plant.'},
 {id:'peak',n:'Roof of the world',at:[30,88],p:'Glaciers here feed rivers that more than a billion people live beside.',w:'Climb through thinning air, and take an ice core at the top.'},
 {id:'wave',n:'Tsunami coast',at:[37.5,139.5],p:'The ground shakes, and the clock starts.',w:'Start the wave here and race it across the Pacific, buoy to buoy.'},
 {id:'reef',n:'Great reef',at:[-17,149.5],p:'Coral gardens in warm, shallow water.',w:'Heat stress from this year\'s El Niño, seen the way NOAA\'s Coral Reef Watch sees it.'},
 {id:'samoa',n:'Samoa',at:[-14.2,-168],isl:[110,26],p:'An island of navigators, with a NOAA observatory on its eastern cape.',w:'Learn to steer by the stars. On a round world, new stars really do rise as you sail south.'},
 {id:'loa',n:'Mauna Loa',at:[19.5,-155.6],isl:[170,70],to:'mauna-loa',act:'Climb a year of air',p:'Scientists have measured the air up here since 1958. Walk through the ring to climb a year of it.'},
 {id:'nino',n:'El Niño buoy',at:[0,-100],isl:[34,2.4],p:'Turn on "Color the sea" and look around. You are standing in an El Niño that rivals the strongest on record.',w:'Push the warm water east or west and watch rain move on the far side of the world.'},
 {id:'ama',n:'Amazon',at:[-4,-60],to:'amazon',act:'Go to the forest edge',p:'Follow the macaws through the ring to the edge of the rainforest.'},
 {id:'cabo',n:'Cabo Verde',at:[15.5,-24],isl:[80,22],to:'dust',act:'Follow the dust',p:'Dust from the Sahara blows past these islands and out to sea. Follow it through the ring.'},
 {id:'hur',n:'Hurricane coast',at:[27.6,-81.3],isl:[90,3],p:'The other end of the ripple\'s journey.',w:'Fly the P-3 into the storm you followed, then make the forecast.'},
 {id:'pole',n:'South Pole',at:[-89.6,0],p:'Cold, dry and very far from everything, which makes this some of the cleanest air on Earth.',w:'Drill an ice core and read old air. Winter over with the crew. Walk around the world in ten steps.',off:1},
 {id:'creek',real:1,way:-2.356,rail:[-95,-5],n:'An eel’s creek',at:[33.325,-79.175],to:'eel',act:'Follow the eel',p:'An eel is slipping down this South Carolina creek on her way to the sea. Follow her through the ring.'}];
// The side you arrive from, as a direction out from the middle: x east, z south
PLACES.forEach(p=>{p.q=at(...p.at);p.e=east(p.q);p.s=new V().crossVectors(p.e,p.q);const w=p.way??.3;p.door={x:Math.sin(w),z:Math.cos(w)};p.cr=Math.cos((p.isl?p.isl[0]*2.6:90)/R)});
let HM=null,LC=null;const W=720,H=360;// height in metres and land colour, on the park map
const dist=(a,b)=>2*R*Math.asin(clamp(a.distanceTo(b)/2));
const bs=t=>{const a=1-t;return[a*a*a/6,(3*t*t*t-6*t*t+4)/6,(3*a*a*a-6*a*a+4)/6,t*t*t/6]};
function base(q){const [la,lo]=latlon(q),x=(lo+180)*2-.5,y=(90-la)*2-.5,i=Math.floor(x),j=Math.floor(y),X=bs(x-i),Y=bs(y-j);let h=0;
  for(let b=0;b<4;b++){let jj=j+b-1,sh=0;if(jj<0){jj=-1-jj;sh=W/2}if(jj>=H){jj=2*H-1-jj;sh=W/2}for(let a=0;a<4;a++)h+=X[a]*Y[b]*HM[jj*W+((i+a-1+sh)%W+W)%W]}
  const x3=q.x*R,y3=q.y*R,z3=q.z*R,n=Math.sin(x3*.031+1)*Math.cos(z3*.027+y3*.02)+.5*Math.sin(y3*.071+x3*.05)*Math.cos(z3*.066)+.25*Math.sin(x3*.17+z3*.13+y3*.15);
  h+=n*(h>0?.5+h*.16:.5)*sst(.4,3,Math.abs(h));
  for(const p of PLACES)if(p.isl&&q.dot(p.q)>p.cr){const d=dist(q,p.q),[r,t]=p.isl,f=d/r;h=Math.max(h,f<1?1.8*sst(1,.8,f)+(t-1.8)*Math.pow(Math.max(0,1-f/.86),1.2)*(1+.1*n):-7*sst(1,2.2,f)*1.3)}
  return h}
const CREEK=PLACES.find(p=>p.real),CREEKC=Math.cos(125/R);
function height(q){let h=base(q);if(q.dot(CREEK.q)>CREEKC){const x=q.dot(CREEK.e)*R,z=q.dot(CREEK.s)*R,d=CREEK.door;h=mix(MARSH.ground(x*d.z-z*d.x,x*d.x+z*d.z),h,sst(96,122,Math.hypot(x,z)))}for(const p of PLACES)if(p.pad!==undefined&&!p.real&&q.dot(p.q)>p.padc){const d=dist(q,p.q);h=mix(p.pad,h,sst(p.padr,p.padr+26,d))}return h}
function setPads(){for(const p of PLACES){if(p.real){p.padr=116;p.padc=2;p.treec=Math.cos(270/R);p.pad=0;continue}p.padr=p.isl?Math.min(40,p.isl[0]*.42):44;p.padc=Math.cos((p.padr+26)/R);p.pad=p.id==='reef'?-2.3:Math.max(2.4,base(p.q)*(p.isl&&p.isl[1]>30?.86:1))}}

/* The unrolling, in script and in the shader. Both must agree */
const U={B:{value:new THREE.Matrix3()},k:{value:0},t:{value:0},data:{value:0},hm:{value:null},sm:{value:null},mq:{value:new V()},mr:{value:0},mw:{value:0}};
const EPS=1e-3;
function local(q,h,F,o){const x=q.dot(F.e),y=q.dot(F.p),z=q.dot(F.s),l=Math.hypot(x,z),th=Math.atan2(l,y),k=Math.max(U.k.value,EPS),a=k*th,r=(R/k+h)*Math.sin(a),i=l>1e-9?r/l:0;return o.set(x*i,h*Math.cos(a)-R/k*2*Math.sin(a/2)**2,z*i)}
const BEND=`uniform mat3 B;uniform float k;varying float vTh;varying vec3 vDir;
vec3 bu,bt,bs2,bU,bT;float bh,bk,ba;
void bend(vec3 pos){float r=length(pos);vec3 q=B*(pos/r);vDir=pos/r;bh=r-${R.toFixed(1)};float l=length(q.xz);vec2 d=l>1e-7?q.xz/l:vec2(1.,0.);float th=atan(l,q.y);vTh=th;bk=max(k,${EPS});ba=bk*th;
bu=vec3(d.x*l,q.y,d.y*l);bt=vec3(d.x*q.y,-l,d.y*q.y);bs2=vec3(-d.y,0.,d.x);bU=vec3(d.x*sin(ba),cos(ba),d.y*sin(ba));bT=vec3(d.x*cos(ba),-sin(ba),d.y*cos(ba));}
vec3 bendN(vec3 n){vec3 m=B*n;return bU*dot(m,bu)+bT*dot(m,bt)+bs2*dot(m,bs2);}
vec3 bendP(){float K=${R.toFixed(1)}/bk,s=sin(ba*.5);return vec3(bU.x*(K+bh),bh*cos(ba)-K*2.*s*s,bU.z*(K+bh));}
`;
function rolled(m,frag){m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=BEND+s.vertexShader.replace('#include <beginnormal_vertex>','bend(position);vec3 objectNormal=bendN(normal);').replace('#include <begin_vertex>','vec3 transformed=bendP();');
  // whatever is straight through the planet from you would be smeared across the whole flat view, so it isn't drawn
  s.fragmentShader='uniform float k,t,data,mr,mw;uniform vec3 mq;uniform sampler2D hm,sm;varying float vTh;varying vec3 vDir;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nif(k<.985&&vTh>2.6+.5*k)discard;'+(frag||''))};m.customProgramCacheKey=()=>'rolled'+(frag||'');return m}
const stuff=rolled(new THREE.MeshLambertMaterial({vertexColors:true}));
// Where the realistic land is drawn, the simpler land and sea leave room for it
const land=rolled(new THREE.MeshLambertMaterial({vertexColors:true}),`if(length(normalize(vDir)-mq)*${R.toFixed(1)}<mr)discard;`);
const sea=rolled(new THREE.MeshLambertMaterial({color:'#fff',transparent:true}),`if(length(normalize(vDir)-mq)*${R.toFixed(1)}<mw)discard;{vec3 q=normalize(vDir);vec2 uv=vec2(atan(-q.z,q.x)/6.2831853+.5,asin(clamp(q.y,-1.,1.))/3.14159265+.5);
float hh=texture2D(hm,uv).r*64.-32.,dp=smoothstep(.5,-9.,hh);vec3 c=mix(vec3(.16,.62,.62),vec3(.02,.2,.38),dp);vec3 g=q*${R.toFixed(1)};
float w=sin(g.x*.9+t*1.3)*sin(g.z*.8+g.y*.7-t)+sin(g.y*1.7+g.x*.4+t*1.7)*.6;c+=.03*smoothstep(.7,1.5,w)*(1.-k);
float a=(texture2D(sm,uv).r*255.-128.)/20./6.;vec3 e=a<0.?mix(vec3(.9,.88,.82),a<-.5?mix(vec3(.21,.43,.71),vec3(.014,.077,.33),(-a-.5)*2.):vec3(.21,.43,.71),a<-.5?1.:-a*2.):mix(vec3(.9,.88,.82),a>.5?mix(vec3(.87,.29,.107),vec3(.37,.007,.013),clamp((a-.5)*2.,0.,1.)):vec3(.87,.29,.107),a>.5?1.:a*2.);
diffuseColor.rgb=mix(c,e,data*.92);diffuseColor.a=mix(mix(.8,.97,dp),1.,max(data,k));}`);

/* Ground, in tiles that follow you. A tile is six times finer once you're close */
const FACES=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].map(n=>{n=new V(...n);const u=new V(n.y?1:0,n.y?0:1,0),r=new V().crossVectors(u,n);if(n.y)u.crossVectors(n,r);return{n,r,u}});
const cube=(f,s,t,o)=>o.copy(f.n).addScaledVector(f.r,Math.tan(s*Math.PI/4)).addScaledVector(f.u,Math.tan(t*Math.PI/4)).normalize();
const col=new C(),SAND=new C('#e6cf98'),ROCK=new C('#8a7f76'),BED=new C('#5f8f86'),LAVA=new C('#54473f'),ICE=new C('#f4f9fc'),CLEAR=new C('#b98d57'),PALM=new C('#5fa04c');
function shade(q,h,slope,o){const [la,lo]=latlon(q),i=(clamp(Math.floor((90-la)*2),0,H-1)*W+clamp(Math.floor((lo+180)*2),0,W-1))*4;o.setRGB(LC[i]/255,LC[i+1]/255,LC[i+2]/255,THREE.SRGBColorSpace);
  o.r=Math.min(1,o.r*1.18);o.g=Math.min(1,o.g*1.2);o.b=Math.min(1,o.b*1.15);if(la<-62||la>60&&LC[i]>190)o.lerp(ICE,.8);
  for(const p of PLACES)if(p.isl&&q.dot(p.q)>p.cr&&dist(q,p.q)<p.isl[0]*1.2)o.copy(PALM).lerp(LAVA,p.isl[1]>30?sst(14,34,h):0);
  const am=PLACES[11];if(q.dot(am.q)>.99){const c=cleared(q);if(c)o.lerp(CLEAR,.85)}
  o.lerp(ROCK,sst(.88,.7,slope)*(la<-62?.2:.8));if(la>-62&&la<66)o.lerp(SAND,sst(2,1.1,h));o.lerp(BED,sst(-.1,-3,h));return o}
const cleared=q=>{const p=PLACES[11],e=east(p.q);return dist(q,p.q)<260&&q.dot(e)*R>16+6*Math.sin(q.y*R*.11)};
function tile(f,s0,t0,w,n){const N=n+3,P=[],Hh=new Float32Array(N*N),q=new V();
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const v=cube(f,s0+(i-1)/n*w,t0+(j-1)/n*w,new V()),h=height(v);Hh[j*N+i]=h;P.push(v.multiplyScalar(R+h))}
  const M=n+1,pos=[],nor=[],cl=[],ix=[],a=new V(),b=new V(),nn=new V();
  const push=(i,j,drop)=>{const p=P[j*N+i];a.subVectors(P[j*N+i+1],P[j*N+i-1]);b.subVectors(P[(j+1)*N+i],P[(j-1)*N+i]);nn.crossVectors(a,b).normalize();q.copy(p).normalize();const h=Hh[j*N+i];shade(q,h,nn.dot(q),col);const l=(R+h-drop)/(R+h);pos.push(p.x*l,p.y*l,p.z*l);nor.push(nn.x,nn.y,nn.z);cl.push(col.r,col.g,col.b);return pos.length/3-1};
  for(let j=1;j<=M;j++)for(let i=1;i<=M;i++)push(i,j,0);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*M+i;ix.push(k,k+1,k+M+1,k,k+M+1,k+M)}
  const edge=(L)=>{let pv=-1,pt=-1;for(const [i,j] of L){const t=(j-1)*M+i-1,d=push(i,j,w*R*.03);if(pv>=0)ix.push(pt,d,t,pt,pv,d,pt,t,d,pt,d,pv);pv=d;pt=t}},r=[...Array(M)].map((_,i)=>i+1);
  edge(r.map(i=>[i,1]));edge(r.map(i=>[i,M]));edge(r.map(i=>[1,i]));edge(r.map(i=>[M,i]));
  const m=geo(pos,nor,cl,ix);m.material=land;return m}
function geo(p,n,c,ix){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));if(c)g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));if(ix)g.setIndex(ix);const m=new THREE.Mesh(g,stuff);m.frustumCulled=false;return m}

/* Models are built from simple shapes in metres, x east and z south, then set down on the globe */
const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d),cyl=(a,b,h,s=10)=>new THREE.CylinderGeometry(a,b,h,s),ball=(r,a=10,b=8)=>new THREE.SphereGeometry(r,a,b),cone=(r,h,s=7)=>new THREE.ConeGeometry(r,h,s);
class Kit{constructor(){this.p=[];this.n=[];this.c=[]}
  add(g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){g=g.index?g.toNonIndexed():g;const m=new THREE.Matrix4().compose(new V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),new V(sx,sy,sz));g.applyMatrix4(m);this.p.push(...g.attributes.position.array);this.n.push(...g.attributes.normal.array);col.set(c);for(let i=0;i<g.attributes.position.count;i++)this.c.push(col.r,col.g,col.b);return this}
  set(q,h,into){const e=east(q),s=new V().crossVectors(e,q),o=into||{p:[],n:[],c:[]},d=new V();for(let i=0;i<this.p.length;i+=3){step(q,this.p[i],this.p[i+2],d).multiplyScalar(R+h+this.p[i+1]);o.p.push(d.x,d.y,d.z);const a=this.n[i],b=this.n[i+1],c=this.n[i+2];o.n.push(e.x*a+q.x*b+s.x*c,e.y*a+q.y*b+s.y*c,e.z*a+q.z*b+s.z*c)}for(const v of this.c)o.c.push(v);return into?o:geo(o.p,o.n,o.c)}}
const TREE=[...Array(6)].map((_,i)=>{const k=new Kit(),h=4+i*.7;if(i<3)k.add(cyl(.2,.3,h*.4,5),'#6b4b32',0,h*.2,0).add(cone(1.7,h*.8,6),['#2f6a3f','#3a7a45','#2a5e46'][i],0,h*.7,0);else k.add(cyl(.22,.34,h*.7,5),'#6b4b32',0,h*.35,0).add(ball(1.9,7,5),['#4c9a45','#5aa84a','#3f8a4a'][i-3],0,h*.85,0,0,0,0,1,.8,1);return k});
const BIG=[0,1].map(i=>new Kit().add(cyl(.4,.8,12,6),'#7a5a3c',0,6,0).add(ball(5,8,6),i?'#2f7d3b':'#256b36',0,13+i*2,0,0,0,0,1,.55,1)),STUMP=new Kit().add(cyl(.5,.7,.8,6),'#8a6a48',0,.4,0),FLAT=new Kit().add(cyl(.2,.3,4.5,5),'#6b4b32',0,2.2,0).add(ball(3.2,8,5),'#7f9a45',0,4.8,0,0,0,0,1,.25,1);
function trees(f,s0,t0,w){const o={p:[],n:[],c:[]},q=new V(),am=PLACES[11],sv=PLACES[4];for(let i=0;i<70;i++){cube(f,s0+rnd()*w,t0+rnd()*w,q);const r=rnd(),h=height(q);if(h<2.4)continue;if(PLACES.some(p=>q.dot(p.q)>(p.treec||p.padc)&&dist(q,p.q)<(p.real?260:p.padr+3)))continue;shade(q,h,1,col);const g=col.g/(col.r+col.b+.01);
  if(dist(q,am.q)<600){if(cleared(q)){if(i%5==0)STUMP.set(q,h,o)}else BIG[i%2].set(q,h-.3,o)}
  else if(dist(q,sv.q)<420){if(i%7==0)FLAT.set(q,h-.2,o)}
  else if(col.b<.6&&r<(g-.58)*2.6){const la=Math.abs(latlon(q)[0]);TREE[(la>38?0:3)+i%3].set(q,h-.2,o)}}
  return o.p.length?geo(o.p,o.n,o.c):null}

function beast(k,c,x,z,s,r,trunk){const a=(g,cc,X,Y,Z,...e)=>k.add(g,cc,x+(X*Math.cos(r)+Z*Math.sin(r))*s,Y*s,z+(Z*Math.cos(r)-X*Math.sin(r))*s,0,r,0,...e.length?e:[s,s,s]);a(ball(1),c,0,1.7,0,s*.8,s*.8,s*1.35);a(ball(.55),c,0,2.2,1.5);for(const X of[-.45,.45])for(const Z of[-.8,.8])a(cyl(.16,.18,1.2,6),c,X,.6,Z);if(trunk){a(cyl(.1,.16,1.6,6),c,0,1.4,2);a(box(1.9,.9,.12),c,0,2.3,1.3)}else for(const X of[-.3,.3])a(cyl(.04,.05,1.3,4),'#d9c7a2',X,3.1,1.4)}
// The ring faces the way you arrive from, and the path runs out to you
const DOOR={x:Math.sin(.3),z:Math.cos(.3)},onPath=(x,z)=>Math.abs(x*DOOR.z-z*DOOR.x)<4.5&&x*DOOR.x+z*DOOR.z>-4;
function path(k,c,w=2){for(let i=0;i<23;i++){const t=i*2-1;k.add(cyl(w+(i%3)*.15,w+.2,.24,12),c,DOOR.x*t+Math.sin(i*1.7)*.3,.1+(i%2)*.02,DOOR.z*t)}}
const MODELS={
 city(k){const wall=['#e8dccb','#c98d62','#9fb8c0','#d9d2c4','#7e98a3'];k.add(box(9,.16,92),'#5b6165',0,.06,0);for(const z of[-18,-6,6,18])k.add(box(64,.14,3.4),'#5b6165',0,.05,z);for(let i=0;i<11;i++)k.add(box(.35,.18,3),'#ffd34d',0,.07,-40+i*8);
  for(let i=0;i<28;i++){const c=i%7,x=(c-3)*10,z=Math.floor(i/7)*12-24;if(c===3||c===0&&z>-20)continue;const h=5+22*Math.exp(-(x*x+(z+10)**2)/420)*(.55+rnd()*.6),w=wall[i%5];k.add(box(6.4,h,7),w,x,h/2,z);k.add(box(2.4,1.2,2.4),'#5c6a70',x+1,h+.6,z);for(let y=2.2;y<h-1;y+=2.4)k.add(box(6.6,.95,5.6),'#2b4a57',x,y,z).add(box(5,.95,7.2),'#2b4a57',x,y,z)}
  for(let i=0;i<9;i++){const x=-34+(i%3)*5-4,z=-14+Math.floor(i/3)*13;k.add(box(4,3,4.6),wall[(i+2)%5],x,1.5,z).add(cone(3.7,2.2,4),'#7a3b26',x,4.1,z,0,Math.PI/4)}// houses with the forest at the back door
  for(let i=0;i<60;i++){const x=-44-rnd()*26,z=-46+rnd()*92,b=z>22;k.add(cyl(.22,.3,3,5),b?'#2c2724':'#6b4b32',x,1.4,z);if(!b)k.add(cone(1.8,5.4,6),i%2?'#2f6a3f':'#2a5e46',x,5,z);else k.add(cyl(.05,.2,3.4,4),'#2c2724',x,4.4,z)}
  k.add(cyl(6,7,1,28),'#d9d2c4',0,.5,-30).add(ball(5.4,28,18),'#1b8fc8',0,8.6,-30).add(ball(5.44,9,6),'#4fa344',.12,8.6,-29.9,.4,1,0).add(new THREE.TorusGeometry(7.2,.25,6,44),'#ffd34d',0,8.6,-30,1.2);
  beast(k,'#8a6238',-39,27,1,1.4);beast(k,'#8a6238',-34,31,.8,2);beast(k,'#8a6238',-8,30,1,.6)},
 arctic(k){['#b3401d','#2f7fa6','#e8dccb','#ffd34d','#11846f'].forEach((c,i)=>{k.add(box(8,4,6),c,-24+i*12,3,10+(i%2)*9);k.add(cone(6,3,4),'#54605f',-24+i*12,6.4,10+(i%2)*9,0,Math.PI/4)});k.add(box(12,4,6),'#dfe7ea',6,3.4,-14).add(cyl(.3,.3,26,6),'#b3401d',18,13,-14);for(const s of[-1,1])k.add(new THREE.TorusGeometry(9,.55,6,18,1.45),'#f3ecd9',-20+s*-9,0,-16,0,s<0?Math.PI:0,0)},
 green(k){for(let i=0;i<9;i++){const a=i/9*TAU;k.add(cone(5+i%3*2,16+i%4*6,5),i%2?'#d9f0fb':'#a9d8f0',Math.cos(a)*32,7,Math.sin(a)*32,.1,a)}k.add(cyl(17,17,.3,30),'#2aa3dd',0,.25,0);k.add(new THREE.TorusGeometry(13,2.6,6,20,Math.PI),'#bfe6f7',0,-1,0)},
 delta(k){for(const [x,z] of[[-18,6],[12,-14],[22,16]]){k.add(cyl(2.4,4,12,8),'#e8dccb',x,6,z).add(cone(3,3.4,8),'#7a3b26',x,13.6,z);for(let i=0;i<4;i++)k.add(box(1.4,9,.2),'#fff',x+Math.sin(i*Math.PI/2+.5)*5,12.4+Math.cos(i*Math.PI/2+.5)*5,z+3.6,0,0,-(i*Math.PI/2+.5))}for(let i=0;i<8;i++)k.add(box(60,.3,2.6),['#d64545','#ffd34d','#e46fa8','#f3ecd9'][i%4],0,.2,-34+i*4)},
 sav(k){for(const [x,z,s,r] of[[-10,-6,1.5,.4],[-2,2,1.7,1],[8,-4,1.4,.8],[3,-14,.8,1.4],[16,10,1.6,2.4]])beast(k,'#8d8a86',x,z,s,r,1);k.add(cyl(9,9,.3,24),'#3f8fae',20,.2,-12);for(let i=0;i<5;i++)k.add(cyl(3,3,2.6,12),'#b98d57',-30+i*7,1.3,26).add(cone(3.8,3,12),'#c9ab62',-30+i*7,4,26)},
 peak(k){for(const [x,z,h] of[[0,-26,64],[-24,-14,40],[26,-12,46]])k.add(cone(h*.42,h,6),'#8a8f9a',x,h/2-2,z).add(cone(h*.2,h*.48,6),'#fff',x,h*.76-1.5,z);for(let i=0;i<20;i++)k.add(box(1.2,1,.08),['#2f7fa6','#fff','#d64545','#11846f','#ffd34d'][i%5],-19+i*2,5-2*Math.cos((i-10)*.16),14);k.add(box(9,5,7),'#f3ecd9',10,2.5,4).add(box(10,1,8),'#7a3b26',10,5.4,4)},
 wave(k){for(const x of[-8,8])k.add(cyl(.9,1,17,10),'#d64530',x,8.5,0);k.add(box(24,1.5,1.8),'#d64530',0,16.6,0).add(box(27,.9,2.4),'#3a2a28',0,17.9,0).add(box(18,1.1,1.2),'#d64530',0,12.4,0);for(let i=0;i<6;i++)k.add(box(6,4,6),'#e8dccb',-26+i*10,2,-24).add(cone(5.4,2.6,4),'#46545c',-26+i*10,5.3,-24,0,Math.PI/4)},
 reef(k){const c=['#ff7a59','#ffd34d','#e46fa8','#8e6bd1','#36c5b0'];for(let i=0;i<26;i++){const a=i*2.4,r=9+i*1.2,x=Math.cos(a)*r,z=Math.sin(a)*r;if(i%3)for(let j=0;j<4;j++)k.add(cone(.8,5+j,5),c[i%5],x+j-1.5,2,z+(j%2),(j-1.5)*.2,0,(j-1.5)*.25);else k.add(ball(2.6),c[i%5],x,1,z,0,0,0,1,.7,1)}},
 samoa(k){for(const s of[-2.6,2.6])k.add(ball(1.2,12,8),'#7a3b26',-16+s,1.4,12,0,0,0,.9,.9,8);k.add(box(6,.4,9),'#c9ab62',-16,2.6,12);k.add(new THREE.ConeGeometry(4.6,13,3),'#d64530',-16,9.4,11,0,0,0,1,1,.14);for(let i=0;i<4;i++)k.add(cyl(3.4,3.4,2.4,14),'#c9ab62',4+i*8,1.2,20).add(ball(4.4,14,8),'#a88848',4+i*8,2.6,20,0,0,0,1,.7,1);k.add(box(10,3.6,6),'#fff',14,1.8,-10).add(cyl(.2,.2,16,6),'#b3401d',22,8,-10)},
 // Places with a ride have a path to a gold ring. play.js hangs the ring, and whatever is going through it
 loa(k){path(k,'#8b7f78');for(let i=0;i<26;i++){const a=i*2.4,r=13+(i*7)%24,s=.5+(i%5)*.35;if(!onPath(Math.cos(a)*r,Math.sin(a)*r))k.add(new THREE.DodecahedronGeometry(s),i%3?'#3d332e':'#5b4a42',Math.cos(a)*r,s*.4,Math.sin(a)*r,i,i*2)}},
 nino(k){k.add(new THREE.TorusGeometry(5,2.2,10,28),'#ff7a1a',0,2.4,0,Math.PI/2);for(let i=0;i<3;i++){const a=i/3*TAU;k.add(cyl(.25,.25,13,6),'#fff',Math.cos(a)*2,8.6,Math.sin(a)*2,Math.sin(a)*-.2,0,Math.cos(a)*.2)}k.add(cyl(1.7,1.7,1.4,10),'#ffd34d',0,15,0).add(cyl(.12,.12,5,5),'#46545c',0,18,0).add(box(4,.2,.2),'#46545c',0,20,0)},
 ama(k){path(k,'#a8643f');for(let i=0;i<30;i++){const a=i*2.4,r=9+i*1.1,x=Math.cos(a)*r,z=Math.sin(a)*r;if(!onPath(x,z))for(let j=0;j<3;j++)k.add(cone(.35,2+j*.5,4),i%2?'#4c8a3c':'#6a9a45',x+j*.5-.5,1,z,(j-1)*.3,0,(j-1)*.3)}},
 cabo(k){path(k,'#e0b878');['#ffd34d','#e46fa8','#36c5b0','#ff7a59'].forEach((c,i)=>k.add(box(6,4.4,5),c,(i<2?-27:13)+(i%2)*8,2.2,-9));k.add(cyl(.3,.3,14,6),'#fff',14,7,8).add(cone(1.3,6,8),'#ff7a1a',11,13.6,8,0,0,1.6)},
 creek(){},// marsh.js draws this one
 hur(k){for(let i=0;i<110;i++){const a=i*.17+(i%2)*Math.PI,r=8+i*.36;k.add(ball(3.2+i*.02,6,5),i%3?'#fff':'#dfe7ea',Math.cos(a)*r,40-i*.12,-Math.sin(a)*r,0,0,0,1,.5,1)}['#ff7a59','#36c5b0','#ffd34d','#e46fa8'].forEach((c,i)=>{k.add(box(6,4,6),c,-20+i*12,5,16);for(const x of[-2.4,2.4])for(const z of[-2.4,2.4])k.add(cyl(.2,.2,3,5),'#7a5a3c',-20+i*12+x,1.5,16+z)})},
 pole(k){for(let i=0;i<12;i++){const a=i/12*TAU;k.add(cyl(.12,.12,7,5),'#9aa5ab',Math.cos(a)*11,3.5,Math.sin(a)*11).add(box(2,1.2,.08),['#2f7fa6','#d64545','#11846f','#ffd34d'][i%4],Math.cos(a)*11+1,6.3,Math.sin(a)*11)}for(let i=0;i<8;i++)k.add(cyl(.35,.35,.5,10),i%2?'#fff':'#d64530',0,.25+i*.5,0);k.add(ball(1,20,14),'#cfd8dc',0,4.9,0);k.add(box(44,7,9),'#54687a',0,8,-28);for(let i=0;i<10;i++)k.add(cyl(.5,.5,5,6),'#8a979e',-20+i*4.4,2.5,-28);k.add(cone(9,9,14),'#ff7a1a',30,4.5,14).add(cyl(.5,.5,20,8),'#cfe9f5',30,10,14);for(let i=0;i<9;i++)k.add(cyl(.7,.7,1.6,10),i%2?'#cfe9f5':'#a9d8f0',18+i*1.6,.9,24,0,0,Math.PI/2)}};

/* The monorail: one loop of the planet, beside every land except the pole */
const LINE=PLACES.filter(p=>!p.off),railCurve=new THREE.CatmullRomCurve3(LINE.map(p=>step(p.q,...(p.rail||[52,34]))),true,'centripetal');
let RAIL=[];function makeRail(S){const n=2400,q=railCurve.getSpacedPoints(n).slice(0,n).map(v=>v.normalize());let y=q.map(v=>Math.max(height(v),0)+9);for(let k=0;k<40;k++){const o=y;y=o.map((v,i)=>Math.max(v,(o[(i+n-1)%n]+v+o[(i+1)%n])/3))}
  let len=0;RAIL=q.map((v,i)=>{const r={q:v,y:y[i],s:len};len+=dist(v,q[(i+1)%n]);return r});RAIL.len=len;LINE.forEach(p=>{p.u=RAIL.reduce((b,r)=>dist(r.q,p.q)<dist(b.q,p.q)?r:b).s});
  const p=[],N=[],c=[],ix=[],d=new V(),sd=new V(),w=new C('#f4f1ea');RAIL.forEach((r,i)=>{d.subVectors(q[(i+1)%n],q[(i+n-1)%n]).normalize();sd.crossVectors(d,r.q).normalize();for(const [a,b] of[[-.6,0],[.6,0],[.6,-1.2],[-.6,-1.2]]){const v=r.q.clone().multiplyScalar(R+r.y+b).addScaledVector(sd,a);p.push(v.x,v.y,v.z);const m=sd.clone().multiplyScalar(Math.sign(a)).addScaledVector(r.q,b?-.8:.8).normalize();N.push(m.x,m.y,m.z);c.push(w.r,w.g,w.b)}for(let e=0;e<4;e++){const A=i*4+e,B=i*4+(e+1)%4,A2=((i+1)%n)*4+e,B2=((i+1)%n)*4+(e+1)%4;ix.push(A,B,A2,B,B2,A2,A,A2,B,B,A2,B2)}});S.add(geo(p,N,c,ix));
  const o={p:[],n:[],c:[]};for(let i=0;i<n;i+=5){const r=RAIL[i],f=height(r.q),h=r.y-1.2-f+1;new Kit().add(cyl(.45,.6,h,6),'#cfc8ba',0,h/2-1,0).set(r.q,f,o)}S.add(geo(o.p,o.n,o.c))}
function railAt(s){const n=RAIL.length;s=(s%RAIL.len+RAIL.len)%RAIL.len;let a=0,b=n;while(b-a>1){const m=(a+b)>>1;RAIL[m].s<=s?a=m:b=m}const A=RAIL[a],B=RAIL[(a+1)%n],e=a+1<n?B.s:RAIL.len,t=(s-A.s)/(e-A.s);return{q:A.q.clone().lerp(B.q,t).normalize(),y:mix(A.y,B.y,t),d:B.q.clone().sub(A.q).normalize()}}

async function loadWorld(){const img=async u=>{const i=new Image();i.src=u;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0);return g.getImageData(0,0,i.width,i.height)};
  const [h,l,s]=await Promise.all(['height.png','land.jpg','sst.png'].map(img)),T=(a,w,hh)=>{const t=new THREE.DataTexture(a,w,hh);t.wrapS=THREE.RepeatWrapping;t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t};
  // onto the park map
  HM=new Float32Array(W*H);LC=new Uint8ClampedArray(W*H*4);const ht=new Uint8Array(W*H*4),st=new Uint8Array(W*H*4);
  for(let x=0;x<W;x++){const rl=toReal((x+.5)/2-180)+180,x2=clamp(Math.floor(rl*2),0,719),fs=rl-.5;for(let y=0;y<H;y++){const a=(y*W+x2)*4,b=(y*W+x)*4,e=h.data[a];HM[y*W+x]=e>=100?(e-100)/2:(e-100)/3.7;for(let i=0;i<3;i++)LC[b+i]=l.data[a+i];LC[b+3]=255;
    const i0=(Math.floor(fs)+360)%360,j=y>>1,v=mix(s.data[(j*360+i0)*4],s.data[(j*360+(i0+1)%360)*4],fs-Math.floor(fs)),f=((H-1-y)*W+x)*4;st[f]=v;st[f+3]=255}}
  setPads();const q=new V();for(let y=0;y<H;y++)for(let x=0;x<W;x++){const a=(90-(y+.5)/2)*D2R,b=((x+.5)/2-180)*D2R;q.set(Math.cos(a)*Math.cos(b),Math.sin(a),-Math.cos(a)*Math.sin(b));const f=((H-1-y)*W+x)*4;ht[f]=clamp((base(q)+32)*4,0,255);ht[f+3]=255}
  U.hm.value=T(ht,W,H);U.sm.value=T(st,W,H)}
