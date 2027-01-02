// Following an American eel out to sea. Out to sea is -z, which is southeast: a South Carolina creek to the southwest Sargasso Sea. So +x is southwest, up is +y, the surface is y = 0. Colours are display-ready: no lights at run time.
// The order of things (z): creek 20, open shelf -40, sunrise and shark -115, the dive -130, flashing jellies -200 to -270,
// the evening climb -280 to -345, golden weed -350 to -405, the eel is lost at -470, then up to the storm.
(async()=>{
const T=THREE,V=T.Vector3,$=i=>document.getElementById(i),Q=new URLSearchParams(location.search);
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(77);
const tl=new T.TextureLoader(),tex=async u=>{const t=await tl.loadAsync('../dust/'+u);t.colorSpace=T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;return t};
const [sea,noi,sto]=await Promise.all(['sea.jpg','noise.jpg','storm.jpg'].map(tex));sto.wrapS=sto.wrapT=T.ClampToEdgeWrapping;sea.anisotropy=8;
const R=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});R.outputColorSpace=T.LinearSRGBColorSpace;R.info.autoReset=false;$('v').appendChild(R.domElement);
const S=new T.Scene(),cam=new T.PerspectiveCamera(66,1,.08,2500);cam.rotation.order='YXZ';S.add(cam);

// ---- the way the eel goes
const KF=[[40,-1.7],[-18,-1.7],[-60,-4.5],[-112,-7],[-130,-11],[-188,-74],[-268,-76],[-284,-70],[-345,-11],[-400,-9],[-440,-13],[-462,-19],[-500,-36],[-560,-78],[-620,-130]];
const yE=z=>{let i=0;while(i<KF.length-2&&z<KF[i+1][0])i++;const a=KF[i],b=KF[i+1];return mix(a[1],b[1],ss(0,1,(z-a[0])/(b[0]-a[0]))*.55+cl((z-a[0])/(b[0]-a[0]))*.45)};
const xE=z=>Math.sin(z*.045)*2.2*ss(24,0,z)+Math.sin(z*.019+1)*5*ss(-20,-90,z);
const eX=z=>xE(z)+(Math.sin(z*.17)*1.25-1.25)*ss(30,14,z);// she weaves, a little to your left
const LOST=-470,UP=-492,STORM=new V(xE(UP)+4,0,UP-88);
const floorY=(x,z)=>{const o=Math.abs(x-xE(z)),c=ss(-14,-62,z);return -3.5+Math.sin(x*.9+z*.31)*.16+Math.sin(x*.31-z*.5)*.2+Math.pow(Math.max(0,o-3.4),1.35)*.55*(1-c)-c*(6+ss(-50,-118,z)*16+ss(-112,-165,z)*190)};
const dayAt=z=>z>-280?ss(-78,-122,z):z>-440?.015+.30*(1-ss(-372,-430,z))+.685*(1-ss(-256,-318,z)):.015+.5*ss(-446,-490,z);
const warmAt=z=>ss(-76,-96,z)*ss(-135,-110,z)+ss(-275,-325,z)*ss(-428,-390,z)+ss(-446,-470,z);

// ---- shared light and water
const sunD=new V();// sunrise is a little left of straight ahead, noon is to the right, sunset is behind. The nights have no moon: eels leave on dark ones
const sunAt=z=>{const n=ss(-118,-195,z),e=ss(-215,-310,z),w=z<-432?0:1,a=(-10+w*(65*n+62*e))*Math.PI/180,h=(15+w*(32*n-38*e))*Math.PI/180;sunD.set(Math.sin(a)*Math.cos(h),Math.sin(h),-Math.cos(a)*Math.cos(h))};sunAt(20);
const U={t:{value:0},day:{value:0},warm:{value:0},creek:{value:1},sun:{value:sunD},noi:{value:noi},sea:{value:sea},px:{value:1}};
const COM=`uniform float t,day,warm,creek;uniform vec3 sun;uniform sampler2D noi,sea;
vec3 skyA(vec3 d){float h=max(d.y,0.),s=max(dot(d,sun),0.);vec3 nt=mix(vec3(.10,.19,.30),vec3(.04,.09,.18),sqrt(h));
 vec3 dy=mix(vec3(.62,.80,.88),vec3(.16,.42,.70),pow(h,.55));vec3 dn=mix(vec3(.98,.66,.42),vec3(.18,.36,.52),smoothstep(0.,.5,h));dn=mix(dn,vec3(.55,.52,.58),.35*exp(-h*5.)*(1.-s));
 vec3 c=mix(nt,mix(dy,dn,warm),smoothstep(0.,.42,day));
 vec2 q=d.xz/(h+.14);float cl=texture2D(noi,q*.045+t*.0006).g*.65+texture2D(noi,q*.13+.3).g*.35;c=mix(c,mix(vec3(.06,.09,.14),mix(vec3(1.),vec3(1.,.72,.52),warm),smoothstep(0.,.42,day)),smoothstep(.5,.78,cl)*.45*smoothstep(0.,.12,h));
 vec3 sc=vec3(1.,.82,.55)*smoothstep(.03,.25,day);return c+sc*(pow(s,900.)*2.+pow(s,60.)*.28+pow(s,7.)*.10*smoothstep(0.,.4,day));}
float amb(float y){return(.42+1.05*day)*exp(min(y,0.)/mix(25.,34.,creek));}
vec3 tint(){vec3 c=mix(vec3(.05,.25,.42),vec3(.04,.50,.68),smoothstep(0.,.5,day));c=mix(c,vec3(.24,.36,.38),warm*.5);return mix(c,vec3(.24,.42,.33),creek);}
vec3 water(vec3 d){float u=.5+.5*d.y;return vec3(.003,.010,.024)+tint()*amb(cameraPosition.y)*(.22+.20*day+1.15*u*u*mix(u,1.,day*.7));}
float fog(float l){return 1.-exp(-l*mix(.026,.085,creek));}
vec3 air(vec3 d){d.y=max(d.y,.015);return skyA(normalize(d));}
vec3 veil(vec3 c,vec3 p){vec3 d=p-cameraPosition;float l=length(d);return cameraPosition.y>0.?mix(c,air(d),1.-exp(-l*.0052)):mix(c,water(d/l),fog(l));}
vec3 lit(vec3 a,vec3 n,float y){return a*(tint()*1.5+.28)*amb(y)*(.42+.85*max(n.y,0.)+.25*max(dot(n,sun),0.))*1.5;}
`;
const mat=(vs,fs,un={},o={})=>new T.ShaderMaterial({uniforms:{...U,...un},vertexShader:'varying vec2 vu;varying vec3 vw;uniform float px;'+COM+vs,fragmentShader:'varying vec2 vu;varying vec3 vw;'+COM+fs,...o});
const add=(g,m,o=0,p=S)=>{const q=new T.Mesh(g,m);q.frustumCulled=false;q.renderOrder=o;p.add(q);return q};
const geo=(a,ix)=>{const g=new T.BufferGeometry();for(const k in a)g.setAttribute(k,new T.Float32BufferAttribute(a[k][0],a[k][1]));if(ix)g.setIndex(ix);return g};
const many=(b,n,at)=>{const g=new T.InstancedBufferGeometry();g.index=b.index;for(const k in b.attributes)g.setAttribute(k,b.attributes[k]);g.instanceCount=n;for(const k in at)g.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(at[k][0]),at[k][1]));return g};
const PV='gl_Position=projectionMatrix*viewMatrix*vec4(vw,1.);',DS={side:T.DoubleSide},BL={transparent:true,depthWrite:false},GL={...BL,blending:T.AdditiveBlending};
const fill=(n,f)=>[].concat(...[...Array(n)].map((_,i)=>f(i)));

// background: water below the surface, sky above it
add(new T.SphereGeometry(1,32,20),mat('void main(){vw=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position*800.,1.);}','void main(){vec3 d=normalize(vw);gl_FragColor=vec4(cameraPosition.y>0.?skyA(vec3(d.x,max(d.y,.001),d.z)):water(d),1.);}',{},{depthTest:false,depthWrite:false,side:T.BackSide}),-9);
// the surface, seen from either side
const surf=add(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),mat(`uniform vec2 at;void main(){vw=vec3(position.x*3000.+at.x,0.,position.z*3000.+at.y);${PV}}`,`
void main(){vec3 d=vw-cameraPosition;float l=length(d);vec3 e=d/l;vec2 q=vw.xz;float k=1./(1.+l*.018);
vec2 n=(texture2D(sea,q*.05+vec2(.004,.019)*t).xy-.5)*.5+(texture2D(sea,q.yx*.16+vec2(.03,-.012)*t).xy-.5)*.36*k+(texture2D(sea,q*.014-t*.004).xy-.5)*.4;
if(cameraPosition.y<0.){vec3 N=normalize(vec3(n.x*.55,-1.,n.y*.55));float c=dot(-e,N);vec3 r=refract(e,N,1.33);vec3 w=water(reflect(e,N)*vec3(1.,1.,1.));float f=.03+.97*pow(1.-max(c,0.),5.);
 vec3 o;if(dot(r,r)>.1){r.y=abs(r.y);o=mix(skyA(normalize(r))*mix(1.25,1.,creek),w,smoothstep(.55,1.,f));}else o=w*1.1;
 o+=mix(vec3(.25,.36,.42),vec3(.8,.9,.8),day)*pow(texture2D(sea,q*.11+t*.012).b,5.)*.5*(day+.12)*k;gl_FragColor=vec4(mix(o,water(e),fog(l)),1.);}
else{vec3 N=normalize(vec3(-n.x,1.,-n.y));float f=min(.02+.98*pow(1.-max(dot(-e,N),0.),5.),.88);vec3 r=reflect(e,N);r.y=abs(r.y)+.01;vec3 o=mix(vec3(.02,.13,.17),min(skyA(normalize(r)),1.1),f);o+=vec3(1.,.72,.42)*pow(max(dot(normalize(r),sun),0.),90.)*.9;
 vec2 v=q-vec2(${STORM.x.toFixed(1)},${STORM.z.toFixed(1)});float sr=length(v);o*=mix(.5,1.,smoothstep(12.,42.,sr));float fo=texture2D(noi,vec2(atan(v.y,v.x)*1.6+t*.05,sr*.03+t*.01)).g;o+=.5*smoothstep(.55,.75,fo)*smoothstep(50.,22.,sr)*smoothstep(6.,14.,sr);
 gl_FragColor=vec4(mix(o,air(e),1.-exp(-l*.0045)),1.);}}`,{at:{value:new T.Vector2()}},DS),-5);
// shafts of light
add(many(new T.PlaneGeometry(1,1),16,{s:[fill(16,()=>[rnd(),rnd(),rnd(),rnd()]),4]}),mat(`attribute vec4 s;varying float va;void main(){vec3 c=cameraPosition;float z=c.z-mod(s.x*70.+c.z,70.)+6.,x=c.x+(s.y-.5)*44.;vu=uv;vw=vec3(x,-21.,z)+vec3(1.,0.,.2)*position.x*(2.5+s.z*5.)+vec3(.28,1.,.5)*position.y*44.;va=smoothstep(4.,16.,c.z+6.-z+abs(x-c.x)*.3)*smoothstep(64.,40.,c.z+6.-z)*(.5+.5*sin(t*.3+s.w*40.));if(c.y>0.)va=0.;${PV}}`,`varying float va;void main(){float a=texture2D(noi,vec2(vu.x*.5+t*.008,t*.005+vu.y*.03)).g;float e=sin(vu.x*3.1416);gl_FragColor=vec4(mix(vec3(.30,.50,.60),vec3(.75,.85,.72),day)*e*smoothstep(.35,.75,a)*pow(vu.y,1.6)*va*.25*day*(1.-creek*.5)*smoothstep(-60.,-15.,cameraPosition.y),1.);}`,{},{...GL,...DS}),6);

// creek bed and shelf
{const p=[],ix=[],NX=44,NZ=130;for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){const z=mix(44,-170,j/NZ),f=i/NX*2-1,x=xE(z)+Math.sign(f)*Math.pow(Math.abs(f),1.5)*mix(17,90,ss(-10,-80,z));p.push(x,Math.min(floorY(x,z),1.4),z);if(i<NX&&j<NZ){const k=j*(NX+1)+i;ix.push(k,k+1,k+NX+1,k+1,k+NX+2,k+NX+1)}}
 const g=geo({position:[p,3]},ix);g.computeVertexNormals();add(g,mat(`varying vec3 vn;void main(){vn=normal;vw=position;${PV}}`,`varying vec3 vn;void main(){if(cameraPosition.y>0.)discard;vec2 q=vw.xz;float a=texture2D(noi,q*.07).r,b=texture2D(noi,q*.4).g;float rp=sin(q.y*5.+a*18.+q.x);vec3 n=normalize(vn+vec3(.1,0.,.3)*rp*.4*smoothstep(16.,3.,length(vw-cameraPosition)));vec3 c=mix(vec3(.36,.31,.20),vec3(.62,.55,.40),smoothstep(-8.,-60.,vw.z))*(.6+.8*b);
 float ca=pow(1.-abs(texture2D(sea,q*.13+t*.02).b-texture2D(sea,q.yx*.16-t*.017).b),14.);c=lit(c,n,vw.y)*(1.+1.5*ca*exp(vw.y*.12));gl_FragColor=vec4(veil(c,vw),1.);}`,{},DS))}
// marsh grass standing in the creek
{const b=geo({position:[[-1,0,0,1,0,0,-.75,.5,0,.75,.5,0,0,1,0],3]},[0,1,2,1,3,2,2,3,4]),A=[],B=[];for(let i=0;i<900;i++){const z=mix(36,-46,Math.pow(rnd(),1.2)),q=rnd()<.5?-1:1,x=xE(z)+q*(3.1+Math.pow(rnd(),1.6)*6);A.push(x,Math.min(floorY(x,z),-.2)-.1,z,rnd());B.push(1.3+rnd()*2.4,rnd()*6.28)}
 add(many(b,900,{o:[A,4],k:[B,2]}),mat(`attribute vec4 o;attribute vec2 k;varying float vh;void main(){vh=position.y;float b=vh*vh;vec3 q=vec3(position.x*.035,vh*k.x,0.);float c=cos(k.y),s=sin(k.y);vw=o.xyz+vec3(q.x*c,q.y,q.x*s)+vec3(sin(t*.9+o.z*.4+o.w*6.)*.16,0.,-.35-.2*sin(t*.7+o.x))*b*k.x*.5;${PV}}`,`varying float vh;void main(){if(cameraPosition.y>0.)discard;gl_FragColor=vec4(veil(lit(mix(vec3(.16,.15,.06),vec3(.42,.46,.16),vh),vec3(0.,1.,0.),vw.y)*1.3,vw),1.);}`,{},DS))}

// ---- a body drawn along a line of points. Used for the eel and the shark
const BN=26;
function tube(prof,N,A,extra){const p=[],k=[],ix=[];const pr=s=>{let i=0;while(i<prof.length-2&&prof[i+1][0]<s)i++;const f=(s-prof[i][0])/(prof[i+1][0]-prof[i][0]);return[1,2].map(j=>mix(prof[i][j],prof[i+1][j],f))};
 for(let j=0;j<=N;j++){const s=j/N,[w,h]=pr(s);for(let i=0;i<=A;i++){const a=i/A*6.2832;p.push(Math.sin(a)*w,Math.cos(a)*h,0);k.push(s,0);if(j<N&&i<A){const b=j*(A+1)+i;ix.push(b,b+1,b+A+1,b+1,b+A+2,b+A+1)}}}
 const v=(s,x,y,f)=>{p.push(x,y,0);k.push(s,f);return p.length/3-1};extra(v,ix,pr);const g=geo({position:[p,3],k:[k,2]},ix);return g}
const BV=`attribute vec2 k;uniform vec3 bone[${BN}];varying vec3 vn;varying vec3 vl;void main(){float f=clamp(k.x,0.,1.)*${(BN-3).toFixed(1)}+1.;int i=int(f);float r=f-float(i);vec3 a=bone[i-1],b=bone[i],c=bone[i+1];vec3 p=mix(b,c,r),T=normalize(mix(b-a,c-b,r)),S1=normalize(cross(vec3(0.,1.,0.),T)),W=cross(T,S1);vw=p+S1*position.x+W*position.y;if(k.x>1.)vw+=T*(k.x-1.)*length(c-b)*${(BN-3).toFixed(1)};vl=vec3(position.xy,k.x);vu=k;vec2 m=normalize(position.xy+1e-5);vn=S1*m.x+W*m.y;${PV}}`;
const bones=()=>({value:[...Array(BN)].map(()=>new V(0,-999,0))});
// the eel: one long ribbon of fin from her back, around her tail, to her belly
const eelU={bone:bones(),dim:{value:1}};const ER=.2;
const eel=add(tube([[0,.066,.05],[.02,.11,.09],[.05,.15,.13],[.1,ER*.97,ER*1.0],[.3,ER,ER*1.06],[.55,ER*.9,ER*1.02],[.8,ER*.55,ER*.8],[.95,ER*.16,ER*.45],[1,.006,.02]],60,14,(v,ix,pr)=>{
 for(const q of[1,-1]){let a;for(let i=0;i<=34;i++){const s=mix(q>0?.3:.42,1.035,i/34),h=pr(Math.min(s,1))[1],e=ss(0,.16,i/34)*.13*(1-ss(.9,1.035,s)*.35),b=[v(s,0,q*h*.9*(s>1?.0:1),.3),v(s,0,q*(h+e)*(s>1?.35:1),1)];if(a)ix.push(a[0],b[0],a[1],b[0],b[1],a[1]);a=b}}
 for(const q of[1,-1]){const a=v(.115,q*ER*.9,0,.3),b=v(.15,q*ER*.9,-.02,.3),c=v(.155,q*(ER+.2),-.03,1),d=v(.18,q*(ER+.15),-.05,1);ix.push(a,b,c,b,d,c)}}),
 mat(BV,`varying vec3 vn,vl;uniform float dim;void main(){if(cameraPosition.y>0.)discard;vec3 d=normalize(vw-cameraPosition),n=normalize(vn);if(dot(n,d)>0.)n=-n;vec2 m=normalize(vl.xy+1e-5);float up=m.y,fin=vu.y;
 vec3 back=vec3(.20,.19,.13),belly=vec3(.86,.84,.78);float g=texture2D(noi,vec2(atan(vl.x,vl.y)*.25,vl.z*5.)).g;vec3 a=mix(belly,back,smoothstep(-.35,.35,up+(g-.5)*.5));if(fin>.1)a=vec3(.34,.30,.22)*(.9+.10*sin(vl.z*420.));
 vec3 c=lit(a*(.8+.4*g),n,vw.y);float rim=pow(1.-abs(dot(n,d)),2.);float dk=1.-smoothstep(.05,.7,amb(vw.y));c+=vec3(.20,.62,.72)*(rim*.62+.13+fin*.22*(.6+.4*sin(vl.z*50.-t*9.)))*(.25+.75*dk)*(.55+.45*a);
 if(fin<.05){vec2 e=vec2(vl.z-.036,atan(vl.y,abs(vl.x))*.1-.022);float r=length(e*vec2(3.2,1.));if(abs(vl.x)>.045){c=mix(c,vec3(.75,.80,.72)*(.35+amb(vw.y)),smoothstep(.040,.034,r));c=mix(c,vec3(.01,.015,.02),smoothstep(.029,.025,r));c+=.8*smoothstep(.010,.005,length(e*vec2(3.2,1.)-vec2(-.01,.010)));}}
 vec3 v=veil(c,vw);float l=length(vw-cameraPosition);gl_FragColor=vec4(mix(water(d),mix(v,c,.35*dk),dim),1.);}`,eelU,DS));
// the shark, mostly a shadow
const shU={bone:bones(),gl:{value:0}};const shark=add(tube([[0,.05,.05],[.05,.26,.24],[.14,.48,.46],[.3,.66,.68],[.45,.62,.66],[.65,.36,.42],[.82,.15,.2],[.92,.10,.09],[1,.05,.06]],40,14,(v,ix)=>{
 const fn=P=>{const q=P.map(a=>v(...a,1));for(let i=1;i<q.length-1;i++)ix.push(q[0],q[i],q[i+1])};
 fn([[.33,0,.6],[.43,0,1.5],[.47,0,1.45],[.475,0,.55]]);fn([[.94,0,0],[1.05,0,1.15],[1.09,0,1.15],[1.0,0,0]]);fn([[.94,0,0],[1.04,0,-.8],[1.07,0,-.8],[1.0,0,0]]);fn([[.76,0,.2],[.8,0,.45],[.81,0,.18]]);
 for(const q of[1,-1]){fn([[.27,q*.55,-.25],[.41,q*1.75,-.6],[.44,q*1.7,-.62],[.39,q*.5,-.28]]);fn([[.63,q*.3,-.25],[.69,q*.62,-.4],[.7,q*.25,-.25]])}}),
 mat(BV,`varying vec3 vn,vl;uniform float gl;void main(){if(cameraPosition.y>0.)discard;vec3 n=normalize(vn);float up=normalize(vl.xy+1e-5).y;vec3 a=mix(vec3(.80,.84,.84),vec3(.16,.22,.27),smoothstep(-.25,.05,up));if(vu.y>.5)a=vec3(.17,.23,.28);vec3 c=lit(a,n,vw.y);if(vl.z>.17&&vl.z<.25&&abs(up)<.5&&vu.y<.5)c*=1.-.6*smoothstep(.6,.9,sin(vl.z*400.));if(length(vec2((vl.z-.075)*6.,up-.25))<.085)c=vec3(.01);if(vu.y<.5){float m=abs(up+.55-vl.z*1.2);if(vl.z>.03&&vl.z<.135)a=mix(vec3(.02),a,smoothstep(.07,.14,m));if(length(vec2((vl.z-.075)*6.,up-.25))<.10)a=vec3(0.);}vec3 e=normalize(vw-cameraPosition);gl_FragColor=vec4(veil(c*min(vec3(1.),a*9.+.1),vw)+vec3(.20,.62,.75)*gl*(a*.34+.35*pow(1.-abs(dot(n,e)),2.)),1.);}`,shU,DS));shark.visible=false;

// the giant squid: arms first, then head, then a long body with a fin at the far end
const sqU={bone:bones(),op:{value:0}};const squid=add(tube([[0,.0,.0],[.42,.0,.0],[.44,.22,.22],[.50,.30,.28],[.55,.27,.26],[.57,.40,.38],[.70,.50,.48],[.85,.38,.36],[.96,.14,.13],[1,.02,.02]],44,16,(v,ix)=>{
 for(let a=0;a<10;a++){const long=a>7,A=long?(a-8)*3.14+.3:a/8*6.283+.2,L=long?.44:.24+(a%3)*.03,c=Math.cos(A),d=Math.sin(A);let q;for(let i=0;i<=14;i++){const f=i/14,sp=long?.20+.28*Math.sin(f*2.6):.16+.62*Math.sin(f*2.3)*(.7+.3*(a%2)),w=long?.035+(f>.88?.08:0):.085*(1-f*.9),b=[v(.455-f*L,c*sp-d*w,d*sp+c*w,1),v(.455-f*L,c*sp+d*w,d*sp-c*w,1)];if(q)ix.push(q[0],q[1],b[0],q[1],b[1],b[0]);q=b}}
 for(const q of[1,-1]){const P=[[.80,.36],[.87,.95],[.93,.85],[1.0,.03]].map(([k,x])=>v(k,q*x,0,1));ix.push(P[0],P[1],P[2],P[0],P[2],P[3])}}),
 mat(BV,`varying vec3 vn,vl;uniform float op;void main(){if(cameraPosition.y>0.)discard;vec3 d=normalize(vw-cameraPosition),n=normalize(vn);if(dot(n,d)>0.)n=-n;float g=texture2D(noi,vl.xy*.5+vl.z*3.).g,rim=pow(1.-abs(dot(n,d)),1.6);vec3 a=mix(vec3(.62,.20,.13),vec3(.88,.66,.50),smoothstep(.35,.7,g));vec3 c=a*(.20+.55*rim+.25*max(-d.y*n.y+.4,0.));
 if(vu.y<.5){vec2 e=vec2((vl.z-.497)*11.,vl.y);float r=length(e);if(abs(vl.x)>.18){c=mix(c,vec3(.80,.86,.80),smoothstep(.155,.145,r));c=mix(c,vec3(.01),smoothstep(.108,.098,r));c+=.9*smoothstep(.035,.02,length(e-vec2(-.04,.045)));}}gl_FragColor=vec4(mix(water(d),c,op*exp(-max(length(vw-cameraPosition)-9.,0.)*.11)),1.);}`,sqU,DS));squid.visible=false;
// streaks that show the Gulf Stream running northeast, across your way
const gsU={amt:{value:0}};const gulf=add(many(new T.PlaneGeometry(1,1),260,{s:[fill(260,()=>[rnd(),rnd(),rnd(),rnd()]),4]}),mat(`attribute vec4 s;uniform float amt;varying float va;void main(){vec3 c=cameraPosition,b=vec3(34.,15.,32.);vec3 p=s.xyz*b-vec3(t*(5.+s.w*3.),0.,0.);vec3 a=c+mod(p-c-vec3(0.,0.,-12.),b)-b*.5+vec3(0.,0.,-12.);a.y+=sin(a.x*.35+t+s.w*20.)*.3;float l=length(a-c);vu=uv;vw=a+vec3(position.x*(1.6+s.w*2.4),position.y*.035,0.);va=step(s.w,amt)*smoothstep(1.,4.,l)*smoothstep(19.,10.,l)*smoothstep(-.1,-.8,a.y);${PV}}`,`varying float va;void main(){if(cameraPosition.y>0.)discard;gl_FragColor=vec4(mix(vec3(.45,.85,.85),vec3(1.,.78,.48),.35+.4*warm)*va*.55*sin(vu.x*3.14)*sin(vu.y*3.14),1.);}`,gsU,{...GL,...DS}),6);

// ---- shoals: little fish in a box that travels with you
const fishG=(()=>{const p=[],k=[],ix=[],pr=[[0,.02],[.18,.13],[.38,.17],[.62,.12],[.84,.04]];for(const [s,h] of pr){for(const [x,y] of[[0,1],[.45,0],[0,-1],[-.45,0]]){p.push(x*h,y*h,s-.5);k.push(s)}}for(let j=0;j<4;j++)for(let i=0;i<4;i++){const a=j*4+i,b=j*4+(i+1)%4;ix.push(a,b,a+4,b,b+4,a+4)}const q=p.length/3;p.push(0,0,.3,0,.17,.55,0,-.17,.55);k.push(.8,1.05,1.05);ix.push(q,q+1,q+2);p.push(0,.14,-.1,0,.27,.08,0,.12,.14);k.push(.4,.58,.64);ix.push(q+3,q+4,q+5);return geo({position:[p,3],k:[k,1]},ix)})();
function shoal(n,sz,box,up,lamp){const un={amt:{value:0},eel:eelU.bone,up:{value:up},lp:{value:lamp},bx:{value:new V(...box)},sz:{value:sz}};const m=add(many(fishG,n,{s:[fill(n,()=>[rnd(),rnd(),rnd(),rnd()]),4]}),mat(`attribute float k;attribute vec4 s;uniform vec3 bx,eel[${BN}];uniform float amt,up,sz;varying vec3 vn;varying float vk,vs;void main(){vec3 c=cameraPosition;vec3 b=vec3((s.x-.5)*bx.x+sin(t*.5+s.w*30.)*.6,0.,0.);
 float y=(s.y-.5)*bx.y+up*t*(.8+s.w);b.y=c.y+mod(y-c.y,bx.y)-bx.y*.5;float z=s.z*bx.z-t*(.7+s.w*.5);b.z=c.z+4.-mod(c.z+4.-z,bx.z);b.x+=c.x;float e=smoothstep(.0,.15,mod(c.z+4.-z,bx.z)/bx.z)*smoothstep(1.,.8,mod(c.z+4.-z,bx.z)/bx.z);b.y=min(b.y,-.3);
 vec3 a=b-c;float r=length(a);b+=a/r*smoothstep(3.2,0.,r)*2.6;a=b-eel[6];r=length(a);b+=a/r*smoothstep(2.,0.,r)*1.5;
 float on=step(s.w,amt)*e;vec3 q=position*sz*(.7+.7*s.x)*on;q.x+=sin(t*11.+s.y*40.-k*4.)*k*k*.13*sz;float p=up*.55+sin(t*.6+s.z*20.)*.15,w=sin(t*.35+s.x*9.)*.35;q=vec3(q.x,q.y*cos(p)-q.z*sin(p),q.y*sin(p)+q.z*cos(p));q=vec3(q.x*cos(w)+q.z*sin(w),q.y,q.z*cos(w)-q.x*sin(w));vn=normalize(vec3(position.x*2.,position.y,0.)+1e-4);vu=vec2(position.y,k);vk=k;vs=s.w;vw=b+q;${PV}}`,`varying vec3 vn;varying float vk,vs;uniform float lp;void main(){if(cameraPosition.y>0.)discard;vec3 n=normalize(vn);vec3 c=lit(mix(vec3(.85,.9,.9),vec3(.25,.32,.30),smoothstep(-.02,.06,vu.x)),n,vw.y)*1.3;float l=length(vw-cameraPosition);c=veil(c,vw);
 if(lp>0.){float d=smoothstep(.55,1.,sin(vk*34.))*smoothstep(-.015,-.05,vu.x)*step(vk,.84);c+=vec3(.25,.85,1.)*(d*1.2+.05)*(.5+.5*sin(t*3.+vs*60.))*exp(-l*.05);if(vk<.17&&abs(vu.x)<.05)c=vec3(.5,.7,.7);}gl_FragColor=vec4(c,1.);}`,un,DS));m.visible=false;return{m,un}}
const minnows=shoal(70,.34,[6,1.7,22],0,0),lantern=shoal(260,.62,[26,24,42],1,1);

// ---- points of light
function specks(n,vs,fs,un,o=7,st=GL){const g=geo({position:[Array(n*3).fill(0),3],s:[fill(n,()=>[rnd(),rnd(),rnd(),rnd()]),4]}),q=new T.Points(g,mat('attribute vec4 s;varying float va;varying vec3 vc;'+vs,'varying float va;varying vec3 vc;'+fs,un,st));q.frustumCulled=false;q.renderOrder=o;S.add(q);return q}
const DOT='void main(){if(cameraPosition.y>0.)discard;float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;gl_FragColor=vec4(vc*va*(pow(1.-r,2.)*.8+smoothstep(.28,.1,r)),1.);}';
// drifting flakes in the water
specks(520,`void main(){vec3 c=cameraPosition,b=vec3(22.,16.,26.);vec3 p=s.xyz*b+vec3(sin(t*.3+s.w*20.)*.4,-t*.12,0.);vw=c+mod(p-c,b)-b*.5;if(vw.y>-.05)vw.y=-.05;float l=length(vw-c);va=smoothstep(12.,7.,l)*smoothstep(.3,1.5,l)*(.22+.9*amb(vw.y));vc=mix(vec3(.5,.66,.70),vec3(.62,.60,.38),creek);${PV}gl_PointSize=min(px*(.012+.02*s.w)/max(gl_Position.w,.2),7.)+1.;}`,'void main(){if(cameraPosition.y>0.)discard;float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vc*va*smoothstep(1.,.2,r)*.6,1.);}',{});
// the evening climb: shrimp, jellies and krill as rising lights
const climb=specks(1100,`uniform float amt;void main(){vec3 c=cameraPosition,b=vec3(44.,36.,46.);vec3 p=s.xyz*b+vec3(sin(t*.5+s.w*30.)*.8,t*(1.3+s.w*1.6),cos(t*.4+s.x*40.)*.6);vw=c+mod(p-c-vec3(0.,0.,-13.),b)-b*.5+vec3(0.,0.,-13.);float l=length(vw-c);va=step(s.w,amt)*smoothstep(33.,16.,l)*smoothstep(.6,3.,l)*(.55+.65*pow(.5+.5*sin(t*(.8+s.x*2.)+s.y*50.),3.))*smoothstep(-.3,-3.,vw.y);vc=s.z<.55?vec3(.20,.75,1.):s.z<.85?vec3(.25,1.,.72):vec3(1.,.55,.35);${PV}gl_PointSize=min(px*(.11+.26*s.w*s.w)/max(gl_Position.w,.3),60.)+1.;}`,DOT,{amt:{value:0}});
// sparks: tiny glowing plankton lit by anything that moves
const SN=900,spA=new Float32Array(SN*4).fill(-999),spB=new Float32Array(SN*4);let si=0;
const sg=new T.BufferGeometry();sg.setAttribute('position',new T.BufferAttribute(new Float32Array(SN*3),3));sg.setAttribute('a',new T.BufferAttribute(spA,4).setUsage(T.DynamicDrawUsage));sg.setAttribute('b',new T.BufferAttribute(spB,4).setUsage(T.DynamicDrawUsage));
{const q=new T.Points(sg,mat(`attribute vec4 a,b;varying float va;varying vec3 vc;void main(){float g=t-a.w;vw=a.xyz+b.xyz*(1.-exp(-g*1.4));va=g<0.?0.:exp(-g*1.15)*smoothstep(0.,.08,g)*b.w*(.75+.25*sin(t*20.+a.x*90.));vc=mix(vec3(.15,.95,.85),vec3(.25,.60,1.),fract(a.w*7.3));${PV}gl_PointSize=va<.01?0.:min(px*.075*(.6+b.w*.7)/max(gl_Position.w,.25),46.)+1.;}`,'varying float va;varying vec3 vc;'+DOT,{},GL));q.frustumCulled=false;q.renderOrder=8;S.add(q)}
// the trail she leaves when you lose her: every fourth light is a big one you can catch
const TN=64,trP=new Float32Array(TN*3),trA=new Float32Array(TN*3).fill(-999),trG=new T.BufferGeometry();trG.setAttribute('position',new T.BufferAttribute(trP,3).setUsage(T.DynamicDrawUsage));trG.setAttribute('a',new T.BufferAttribute(trA,3).setUsage(T.DynamicDrawUsage));
const trail=new T.Points(trG,mat(`attribute vec3 a;varying float va;varying vec3 vc;void main(){vw=position+vec3(sin(t*1.3+a.z),cos(t*1.1+a.z*2.),0.)*.07;float big=mod(a.z,4.)<.5?1.:0.,c=a.y>0.?t-a.y:0.;va=smoothstep(a.x,a.x+.4,t)*(a.y>0.?exp(-c*2.4)*1.6:mix(.5,.85+.25*sin(t*5.-a.z*.55),big));vc=mix(vec3(.15,.85,.9),vec3(.35,1.,.75),big);${PV}gl_PointSize=va<.01||a.x<0.?0.:min(px*mix(.13,.52,big)*(1.+c*2.5)/max(gl_Position.w,.5),150.)+1.5;}`,'varying float va;varying vec3 vc;'+DOT,{},GL));trail.frustumCulled=false;trail.renderOrder=8;trail.visible=false;S.add(trail);
function spark(x,y,z,n,sp,w=1){for(let i=0;i<n;i++){const o=si*4,u=()=>Math.random()-.5;spA[o]=x+u()*sp*.3;spA[o+1]=y+u()*sp*.3;spA[o+2]=z+u()*sp*.3;spA[o+3]=U.t.value+Math.random()*.12;spB[o]=u()*sp;spB[o+1]=u()*sp;spB[o+2]=u()*sp;spB[o+3]=w*(.5+Math.random()*.7);si=(si+1)%SN}sg.attributes.a.needsUpdate=sg.attributes.b.needsUpdate=true}

// ---- Atolla, the jelly that flashes a turning ring of light
const JN=11,jel=[...Array(JN)].map((_,i)=>{const z=-196-i*7,q=i%2?1:-1,d=i<2?1.3:1.1+rnd()*2.6;return{p:new V(xE(z)+q*d,yE(z)+(rnd()-.35)*1.8,z),r:.55+rnd()*.5,hit:-99,by:-99}});
const jU={hit:{value:jel.map(()=>-99)},amt:{value:0}};
{const p=[],k=[],ix=[],A=40,pf=[[0,.34],[.3,.33],[.55,.27],[.74,.12],[.8,.02],[.86,.03],[1.02,-.10],[1.08,-.2]];pf.forEach(([r,y],j)=>{for(let i=0;i<=A;i++){const a=i/A*6.2832,l=j>5?1+.07*Math.sin(a*20):1;p.push(Math.cos(a)*r*l,y,Math.sin(a)*r*l);k.push(r,a,0);if(j&&i<A){const b=(j-1)*(A+1)+i;ix.push(b,b+1,b+A+1,b+1,b+A+2,b+A+1)}}});
 for(let i=0;i<20;i++){const a=i/20*6.2832+.1,L=i===3?5.5:1.5+rnd()*1.1;let q;for(let j=0;j<=7;j++){const f=j/7,w=.016*(1-f*.8),b=p.length/3;for(const e of[-1,1]){p.push(Math.cos(a)*.98-Math.sin(a)*w*e,-.08-f*L*.92,Math.sin(a)*.98+Math.cos(a)*w*e);k.push(1.2,a,f*L)}if(j)ix.push(b-2,b-1,b,b-1,b+1,b)}}
 const g=many(geo({position:[p,3],k:[k,3]},ix),JN,{o:[fill(JN,i=>[...jel[i].p.toArray(),jel[i].r]),4],id:[fill(JN,i=>[i]),1]});
 jU.m=add(g,mat(`attribute vec3 k;attribute vec4 o;attribute float id;uniform float hit[${JN}];varying vec3 vk,vn;varying float vh,vi;void main(){vi=id;vh=t-hit[int(id+.5)];float pu=sin(t*1.9+id*2.1-k.x*1.2);vec3 q=position;q.xz*=1.+.11*pu*min(k.x,1.);q.y-=.10*pu*k.x;if(k.z>0.){q.x+=sin(t*1.1+k.z*1.3+k.y)*.14*k.z;q.z+=cos(t*.9+k.z*1.1+k.y*2.)*.12*k.z;q.xz*=1.+k.z*.10;}float a=.5*sin(id*3.7),c=cos(a),s=sin(a);q=vec3(q.x*c-q.y*s,q.x*s+q.y*c,q.z);a=.35+.25*sin(id);c=cos(a);s=sin(a);q=vec3(q.x,q.y*c-q.z*s,q.y*s+q.z*c);vn=normalize(vec3(position.x,.7,position.z));vk=k;vw=o.xyz+vec3(0.,sin(t*.5+id)*.15+.12*pu,0.)+q*o.w;${PV}}`,
 `varying vec3 vk,vn;varying float vh,vi;void main(){vec3 d=vw-cameraPosition;float l=length(d);d/=l;float rim=pow(1.-abs(dot(normalize(vn),d)),2.);float rad=.6+.4*sin(vk.y*20.);
 vec3 c=vec3(.42,.05,.06)*(.16+.5*rim)+vec3(.55,.08,.10)*.35*smoothstep(.45,.72,vk.x)*rad;if(vk.z>0.)c=vec3(.34,.05,.07)*.5;
 float fl=exp(-max(vh,0.)*.42)*step(0.,vh);float an=fract(vk.y/6.2832-vh*.85),ch=pow(1.-an,3.)+pow(1.-fract(an+.5),3.);float ring=smoothstep(.62,.78,vk.x)*smoothstep(1.08,.86,vk.x);
 float idle=.10+.10*sin(t*.8+vi*2.);vec3 b=vec3(.12,.55,1.);c+=b*ring*(idle+fl*(ch*2.4+.25))*(.55+.45*rad);c+=b*fl*.13;if(vk.z>0.)c+=b*fl*.55*exp(-vk.z*.9)*(.5+.5*sin(vk.z*9.-t*12.));if(vk.x<.5&&vk.z<=0.)c+=b*fl*.10*(1.-vk.x);
 c=mix(c,water(d),fog(l)*.75);float al=vk.z>0.?.75:mix(.50,.92,max(rim,ring));gl_FragColor=vec4(c,clamp(al+fl*.2,0.,1.));}`,jU,{transparent:true,...DS}),5)}
function flash(i,loud=1){const j=jel[i];if(loud===1&&U.t.value-j.by>2.2||loud===1&&!met.has(i)){met.add(i);j.by=U.t.value}if(U.t.value-j.hit<2.2)return;j.hit=U.t.value;jU.hit.value[i]=j.hit;spark(j.p.x,j.p.y,j.p.z,14,2.2);chime(i%5,loud)}

// ---- golden weed
const weedT=(()=>{const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');const leaf=(x,y,a,l)=>{g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.moveTo(0,0);for(let i=1;i<=6;i++)g.lineTo(l*i/6,-(Math.sin(i/6*3.1)*l*.13+(i%2)*2));g.lineTo(l,0);for(let i=6;i>=1;i--)g.lineTo(l*i/6,Math.sin(i/6*3.1)*l*.13+(i%2)*2);g.closePath();const k=.75+rnd()*.5;g.fillStyle=`rgb(${205*k|0},${142*k|0},${40*k|0})`;g.fill();g.strokeStyle='rgba(90,50,8,.6)';g.lineWidth=1;g.beginPath();g.moveTo(0,0);g.lineTo(l*.9,0);g.stroke();g.restore()};
 const stem=(x,y,a,n,w)=>{for(let i=0;i<n;i++){const l=17,X=x+Math.cos(a)*l,Y=y+Math.sin(a)*l;if(X<30||Y<30||X>482||Y>482)return;g.strokeStyle='#7a4a12';g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();for(const q of[-1,1])if(rnd()<.85)leaf(X,Y,a+q*(.6+rnd()*.6),24+rnd()*26);if(rnd()<.6){const b=a+(rnd()-.5)*3,r=4+rnd()*4;g.beginPath();g.arc(X+Math.cos(b)*13,Y+Math.sin(b)*13,r,0,7);g.fillStyle='#e6b04c';g.fill();g.fillStyle='#fff0c0';g.beginPath();g.arc(X+Math.cos(b)*13-r*.3,Y+Math.sin(b)*13-r*.3,r*.3,0,7);g.fill()}if(rnd()<.28&&w>2)stem(X,Y,a+(rnd()<.5?-1:1)*(.7+rnd()*.5),n-i-2,w-1);a+=(rnd()-.5)*.55;x=X;y=Y}};
 for(let i=0;i<9;i++)stem(256,256,i/9*6.283+rnd()*.3,13,4.5);const t=new T.CanvasTexture(c);t.colorSpace=T.NoColorSpace;t.anisotropy=4;return t})();
const WN=230,weed=(()=>{const A=[],B=[],C=[];for(let i=0;i<13;i++){const z=-352-i*4.6;C.push([xE(z)+(i%3-1)*6+(rnd()-.5)*4,z,2.6+rnd()*2.6])}for(let i=0;i<WN;i++){const c=C[i%13],a=rnd()*6.283,d=Math.sqrt(rnd())*c[2];A.push(c[0]+Math.cos(a)*d*1.5,-.06-rnd()*rnd()*1.25*(1.2-d/c[2]),c[1]+Math.sin(a)*d,rnd());B.push(rnd()*6.283,(rnd()-.5)*1.5,.9+rnd()*.9)}
 return add(many(new T.PlaneGeometry(2,2),WN,{o:[A,4],k:[B,3]}),mat(`attribute vec4 o;attribute vec3 k;varying vec3 vn;void main(){vu=uv;vec2 p=position.xy*k.z;p=mat2(cos(k.x),-sin(k.x),sin(k.x),cos(k.x))*p;float c=cos(k.y),s=sin(k.y);vec3 q=vec3(p.x,p.y*s,p.y*c);vn=vec3(0.,c,-s);vw=o.xyz+q+vec3(sin(t*.6+o.z*.3)*.12,sin(t*.9+o.x*.5+o.z*.3)*.07,0.);vw.y=min(vw.y,.02);${PV}}`,`varying vec3 vn;uniform sampler2D m;void main(){if(cameraPosition.y>0.)discard;vec4 a=texture2D(m,vu);if(a.a<.45)discard;vec3 d=normalize(vw-cameraPosition);vec3 c=a.rgb*(.16+.72*amb(vw.y)*mix(vec3(.8,1.,1.),vec3(1.35,1.1,.75),warm))*(.75+.6*pow(max(dot(d,sun),0.),2.));gl_FragColor=vec4(veil(c,vw),1.);}`,{m:{value:weedT}},DS))})();
// baby turtles
const TU=[[-356,-2.6,-1.6],[-366,-1.3,2.2],[-379,-1.5,-2.4],[-388,-2.4,1.4]].map(([z,y,dx])=>({p:new V(xE(z)+dx,y,z),seen:0}));
const tuU={pos:{value:TU.map(a=>new T.Vector4(a.p.x,a.p.y,a.p.z,0))}};
const turtles=(()=>{const p=[],k=[],ix=[];const ell=(cx,cy,cz,a,b,c,id,U1=14,V1=8)=>{const o=p.length/3;for(let j=0;j<=V1;j++)for(let i=0;i<=U1;i++){const u=i/U1*6.2832,v=j/V1*3.1416;const y=Math.cos(v);p.push(cx+Math.cos(u)*Math.sin(v)*a,cy+y*b*(y<0&&id===0?.45:1),cz+Math.sin(u)*Math.sin(v)*c*(id===0&&Math.sin(u)>0?1+.12*Math.sin(u):1));k.push(id,0);if(j<V1&&i<U1){const q=o+j*(U1+1)+i;ix.push(q,q+1,q+U1+1,q+1,q+U1+2,q+U1+1)}}};
 ell(0,0,0,.42,.2,.52,0,20,10);ell(0,.03,-.66,.15,.13,.19,1);
 for(const q of[-1,1]){let a;for(let i=0;i<=6;i++){const f=i/6,w=.13*Math.sin(Math.PI*(.25+f*.72))+.01,x=q*(.34+f*.66),z=-.3+f*f*.38,b=p.length/3;p.push(x,.0,z-w,x,.0,z+w);k.push(2,f*q,2,f*q);if(a!==undefined)ix.push(a,b,a+1,b,b+1,a+1);a=b}a=undefined;for(let i=0;i<=3;i++){const f=i/3,w=.08*(1-f*.5),b=p.length/3;p.push(q*(.26+f*.22),-.02,.42+f*.2-w,q*(.26+f*.22),-.02,.42+f*.2+w);k.push(3,f*q,3,f*q);if(a!==undefined)ix.push(a,b,a+1,b,b+1,a+1);a=b}}
 const g=geo({position:[p,3],k:[k,2]},ix);g.computeVertexNormals();return add(many(g,TU.length,{id:[fill(TU.length,i=>[i]),1]}),mat(`attribute vec2 k;attribute float id;uniform vec4 pos[${TU.length}];varying vec3 vn,vl;varying float vk;void main(){vec4 o=pos[int(id+.5)];vec3 q=position;float b=sin(t*3.4+id*2.);if(k.x>1.5&&k.x<2.5){q.y+=b*abs(k.y)*.42;q.z+=cos(t*3.4+id*2.)*abs(k.y)*.14;}if(k.x>2.5)q.y+=sin(t*3.4+id)*.06*abs(k.y);vl=position;vk=k.x;float c=cos(o.w),s=sin(o.w);vn=vec3(normal.x*c+normal.z*s,normal.y,normal.z*c-normal.x*s);q.y+=b*-.03;q*=1.15;vw=o.xyz+vec3(q.x*c+q.z*s,q.y,q.z*c-q.x*s);${PV}}`,`varying vec3 vn,vl;varying float vk;void main(){if(cameraPosition.y>0.)discard;vec3 d=normalize(vw-cameraPosition),n=normalize(vn);if(dot(n,d)>0.)n=-n;vec3 a=vec3(.42,.27,.15);if(vk<.5){vec2 q=vl.xz*vec2(4.6,4.2);q.x+=.5*floor(mod(floor(q.y),2.));vec2 f=abs(fract(q)-.5);float e=smoothstep(.36,.48,max(f.x,f.y));a=mix(vec3(.50,.32,.16),vec3(.20,.12,.06),e);if(vl.y<-.02)a=vec3(.50,.38,.22);}else if(vk<1.5){a=vec3(.40,.28,.18);float r=length(vec3(abs(vl.x)-.125,vl.y-.055,vl.z+.72));a=mix(a,vec3(.01),smoothstep(.042,.034,r));}else a=mix(vec3(.30,.20,.12),vec3(.62,.50,.34),smoothstep(.55,.7,texture2D(noi,vl.xz*1.9).g));
 vec3 c=lit(a,n,vw.y)*1.15+a*.10+a*vec3(.35,.28,.16)*warm;gl_FragColor=vec4(veil(c,vw),1.);}`,tuU,DS))})();

// ---- baby eels: clear as glass, shaped like leaves
const leafU={amt:{value:0}};const leaves=add(many((()=>{const p=[],k=[],ix=[];for(let i=0;i<=14;i++){const f=i/14,w=.17*Math.pow(Math.sin(Math.PI*Math.min(1,f*.93+.05)),.8);p.push(0,w,f-.5,0,-w,f-.5);k.push(f,1,f,-1);if(i)ix.push(i*2-2,i*2-1,i*2,i*2-1,i*2+1,i*2)}return geo({position:[p,3],k:[k,2]},ix)})(),150,{s:[fill(150,()=>[rnd(),rnd(),rnd(),rnd()]),4]}),mat(`attribute vec2 k;attribute vec4 s;uniform float amt;varying float va;void main(){vec3 c=cameraPosition,b=vec3(16.,13.,18.);vec3 p=s.xyz*b+vec3(t*.12,t*(.45+.35*s.w),t*.55);vec3 a=c+mod(p-c-vec3(0.,0.,-7.),b)-b*.5+vec3(0.,0.,-7.);vec3 r=a-c;float l=length(r);a+=r/l*smoothstep(1.8,0.,l)*1.5;vec3 q=position;q.x+=sin(k.x*7.-t*5.+s.w*30.)*.07;q*=.75+.5*s.x;float w=s.y*2.4-1.2+3.14,e=(s.z-.5)*.9;q=vec3(q.x,q.y*cos(e)-q.z*sin(e),q.y*sin(e)+q.z*cos(e));q=vec3(q.x*cos(w)+q.z*sin(w),q.y,q.z*cos(w)-q.x*sin(w));vu=k;vw=a+q;va=smoothstep(0.,.25,amt-s.w*.75)*smoothstep(9.,5.,l)*smoothstep(.3,1.2,l)*smoothstep(-.2,-1.5,vw.y);${PV}}`,`varying float va;void main(){if(cameraPosition.y>0.)discard;float e=abs(vu.y);float li=smoothstep(.72,1.,e)*.8+.16+.35*smoothstep(.10,.03,e)+.18*smoothstep(.6,1.,sin(vu.x*90.+abs(vu.y)*9.))*(1.-e);vec3 c=mix(vec3(.55,.85,.95),vec3(1.,.82,.66),warm*.45)*min(li*(1.5+1.1*amb(vw.y)),1.1);float y=length(vec2((vu.x-.055)*3.4,vu.y*.30-.03));float d=smoothstep(.085,.06,y);gl_FragColor=vec4(mix(c,vec3(.01,.02,.03),d),va*mix(.6,1.,d));}`,leafU,{...BL,...DS}),7);

// ---- the spinning cloud. North of the equator storms turn counterclockwise seen from above. The rider circles the same way
// but slower, or the storm would look as if it turned backwards
const stU={ce:{value:STORM},ro:{value:0},fl:{value:0},st:{value:sto}};const storm=new T.Group();S.add(storm);storm.visible=false;
{const n=230,I=[],J=[];for(let i=0;i<n;i++){const f=i/n,arm=i%3,r=5.5+Math.pow(f,.8)*33,a=arm*2.0944+Math.log(r/5)*2.1+(rnd()-.5)*(.5+.3*f),h=3.5+Math.pow(1-f,1.4)*11*rnd()+rnd()*2;I.push(r,a,h,(3.6+rnd()*3.2)*(1-.25*f));J.push(rnd())}
 add(many(new T.PlaneGeometry(2,2),n,{o:[I,4],e:[J,1]}),mat(`attribute vec4 o;attribute float e;uniform float ro;uniform vec3 ce;varying float ve,vy;void main(){float a=-(o.y+ro*(1.2+5./o.x));vec3 b=ce+vec3(cos(a)*o.x,o.z,sin(a)*o.x);vec3 f=normalize(cameraPosition-b),r=normalize(vec3(f.z,0.,-f.x)+1e-5),u=cross(f,r);vw=b+(r*position.x*1.25+u*position.y*.8)*o.w;vu=position.xy;ve=e;vy=(vw.y-3.)/13.;${PV}}`,`varying float ve,vy;uniform float fl;void main(){float r=length(vu);if(r>1.)discard;vec2 q=vu*.20+ve*7.3;float n=texture2D(noi,q+t*.004).g,n2=texture2D(noi,q*2.7-t*.006).g;float e=1.-r+(n-.5)*1.15+(n2-.5)*.4,al=smoothstep(.12,.72,e)*smoothstep(1.,.7,r);float nl=texture2D(noi,q+vec2(-.018,.035)).g,li=clamp(.25+vy*.75+(n-nl)*1.4+vu.y*.22,0.,1.);vec3 d=normalize(vw-cameraPosition);vec3 c=mix(vec3(.25,.30,.40),vec3(1.,.90,.80),li);c=mix(c,vec3(1.,.66,.42),.3*li*(1.-vy));c+=vec3(1.,.66,.36)*pow(max(dot(d,sun),0.),5.)*(1.-al)*.7+vec3(.8,.85,1.)*fl*(1.-r)*step(.5,ve);float l=length(vw-cameraPosition);gl_FragColor=vec4(mix(c,air(d),1.-exp(-l*.0045)),al*.88*smoothstep(3.,14.,l)*(1.-smoothstep(.28,.62,-d.y)*.94));}`,stU,BL),10,storm);
 const LN=12;add(many(new T.PlaneGeometry(2,2,8,8).rotateX(-Math.PI/2),LN,{i:[fill(LN,i=>[(i+.5)/LN]),1]}),mat(`attribute float i;uniform vec3 ce;varying float vi;void main(){vi=i;vu=position.xz;vw=ce+vec3(position.x*42.,3.4+i*6.5-1.5*dot(vu,vu),position.z*42.);${PV}}`,`varying float vi;uniform sampler2D st;uniform float ro;void main(){if(dot(vu,vu)>1.)discard;float a=-ro*1.5,c=cos(a),s=sin(a);mat2 m=mat2(c,-s,s,c);vec2 o=m*vu*.5+.5;o.y=1.-o.y;float h=texture2D(st,o).r;float d=smoothstep(vi-.12,vi+.22,h);if(d<.01)discard;vec2 l=m*normalize(sun.xz)*.02;l.y=-l.y;float li=clamp(.5+(h-texture2D(st,o+l).r)*2.6+(vi-.45)*.8,0.,1.);vec3 dd=vw-cameraPosition;float L=length(dd);vec3 k=mix(vec3(.36,.40,.50),vec3(1.,.93,.85),li);gl_FragColor=vec4(mix(k,air(dd),1.-exp(-L*.0045)),d*.85*smoothstep(.02,.35,abs(dd.y)/L));}`,stU,{...BL,...DS}),9,storm);
 // rain hanging below
 const g=new T.CylinderGeometry(17,15,5.5,40,1,true).translate(0,2.6,0);add(g,mat(`uniform vec3 ce;void main(){vu=uv;vw=position+ce;${PV}}`,`uniform float ro;void main(){float n=texture2D(noi,vec2(vu.x*3.-ro*.5,vu.y*.10+t*.25)).g,a=texture2D(noi,vec2(vu.x*22.-ro*.5,t*.6+vu.y*.25)).g;gl_FragColor=vec4(vec3(.34,.39,.46),smoothstep(.35,.7,n)*(.35+.5*a)*.75);}`,stU,{...BL,...DS}),8,storm)}
// the veil of bubbles as you break the surface
const splash=document.createElement('div');splash.style.cssText='position:fixed;inset:0;background:#e9f6f4;opacity:0;pointer-events:none';document.body.insertBefore(splash,$('how'));

// ---- sound: everything here is made on the spot
let A=null,mute=false,G={};
function sound(){if(A)return;const C=window.AudioContext||window.webkitAudioContext;if(!C)return;A=new C();const o=A.createGain();o.gain.value=mute?0:.9;o.connect(A.destination);G.o=o;
 const nb=A.createBuffer(1,A.sampleRate*4,A.sampleRate),d=nb.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b=(b+.03*w)/1.03;d[i]=b*3+w*.06}
 const bed=(type,f,q)=>{const s=A.createBufferSource();s.buffer=nb;s.loop=true;const fl=A.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=A.createGain();g.gain.value=0;s.connect(fl).connect(g).connect(o);s.start(0,Math.random()*3);return g};
 // underwater: a soft low hum and the push of your own swimming, both well muffled. The open, hissing sounds are only for above the surface
 G.deep=bed('lowpass',120,.5);G.rush=bed('lowpass',240,.5);G.top=bed('lowpass',900,.4);G.wind=bed('bandpass',300,1);
 // an echo makes the deep feel large
 const dl=A.createDelay(2),fb=A.createGain(),wet=A.createGain();dl.delayTime.value=.46;fb.gain.value=.5;wet.gain.value=.5;G.fx=A.createGain();G.fx.connect(o);G.fx.connect(dl);dl.connect(fb).connect(dl);dl.connect(wet).connect(o);
 // a slow chord that opens as you go down
 G.pad=A.createGain();G.pad.gain.value=0;const lp=A.createBiquadFilter();lp.type='lowpass';lp.frequency.value=620;G.pad.connect(lp).connect(G.fx);for(const [f,v] of[[73.4,.5],[110,.34],[146.8,.22],[220.6,.12],[329,.07]]){const s=A.createOscillator(),g=A.createGain(),m=A.createOscillator(),mg=A.createGain();s.type='triangle';s.frequency.value=f;s.detune.value=Math.random()*8-4;g.gain.value=v;m.frequency.value=.05+Math.random()*.09;mg.gain.value=v*.5;m.connect(mg).connect(g.gain);s.connect(g).connect(G.pad);s.start();m.start()}}
const set=(g,v,k=.6)=>{if(A&&g)g.gain.setTargetAtTime(v,A.currentTime,k)};
function note(f,v,l){if(!A)return;const s=A.createOscillator(),g=A.createGain(),a=A.currentTime;s.frequency.value=f;g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(v,a+.015);g.gain.exponentialRampToValueAtTime(.0008,a+l);s.connect(g).connect(G.fx);s.start(a);s.stop(a+l+.05)}
// bubbles: each is a short note that rises as it goes. More of them while you swim
let nextB=0;function bubbles(t,on){if(!A||t<nextB)return;nextB=t+(on?.25:1.1)+Math.random()*(on?.9:3);const n=1+(Math.random()*4|0);for(let i=0;i<n;i++){const s=A.createOscillator(),g=A.createGain(),a=A.currentTime+i*(.05+Math.random()*.07),f=210+Math.random()*330,l=.07+Math.random()*.08;s.frequency.setValueAtTime(f,a);s.frequency.exponentialRampToValueAtTime(f*1.9,a+l);g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(.022+Math.random()*.02,a+.012);g.gain.exponentialRampToValueAtTime(.0006,a+l);s.connect(g).connect(G.fx);s.start(a);s.stop(a+l+.03)}}
const PEN=[293.7,349.2,440,523.3,587.3,698.5,880];function chime(i,v=1){for(let q=0;q<4;q++)setTimeout(()=>note(PEN[(i+q*2)%7]*(q>1?2:1),.085*v,1.5),q*110)}
function whoosh(){if(!A)return;const s=A.createBufferSource(),n=A.createBuffer(1,A.sampleRate*1.8,A.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++){const u=i/d.length;d[i]=(Math.random()*2-1)*Math.min(1,u*9)*Math.pow(1-u,2)}s.buffer=n;const f=A.createBiquadFilter();f.type='lowpass';f.frequency.value=2600;const g=A.createGain();g.gain.value=.5;s.connect(f).connect(g).connect(G.o);s.start()}
// words come after the surprise, and are read aloud for children who don't read yet
const said=new Set();let sayT=0;
function speak(s){if(mute||!A||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.lang='en-US';u.rate=.92;speechSynthesis.speak(u)}
function say(id,h,p){if(said.has(id))return;said.add(id);const e=$('say'),b=document.createElement('b');b.textContent=h;e.replaceChildren(b,p);e.classList.add('on');sayT=8;speak(h+'. '+p)}

// ---- riding
const P=new V(0,-1.5,26),K={};let yaw=0,pit=0,ez=17,sp=0,wake=0,phase=0,pt=0,used=0,lastS=0,shT=-1,lx=0,ly=0,lastG=0,started=false;
// met: jellies you touched yourself. bumps: times a shark reached you. glow: how much light your own swimming makes
let lastOn=-9,bumps=0,glow=0,roll=0,sq=-1;const met=new Set(),kick=new V(),H={i:0,u:-1,p:new V(),d:new V(),hit:0,night:0};
const aim=new V(),tmp=new V(),B=eelU.bone.value;
const jump=z=>{P.set(xE(z),yE(z)+.5,z);ez=z-8.6;U.day.value=dayAt(z);U.warm.value=warmAt(z);U.creek.value=ss(-62,-12,z)};if(Q.has('at'))jump(+Q.get('at'));
const vEl=$('v');let hold=null;
const first=()=>{sound();if(A&&A.state==='suspended')A.resume();started=true};
function stir(x,y,n=18){const r=vEl.getBoundingClientRect(),q=tmp.set((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2,.5).unproject(cam).sub(cam.position).normalize();if(phase>2)return;
 let best=-1,bd=70;for(let i=0;i<JN;i++){const c=aim.copy(jel[i].p).project(cam);if(c.z<1&&P.distanceTo(jel[i].p)<26){const d=Math.hypot((c.x*.5+.5)*r.width-x,(.5-c.y*.5)*r.height-y);if(d<bd){bd=d;best=i}}}if(best>=0)return flash(best);
 glow=Math.min(1,glow+.25);spark(P.x+q.x*3.4,Math.min(P.y+q.y*3.4,-.15),P.z+q.z*3.4,n,1.5,.9);if(n>9)note(PEN[Math.random()*7|0]*2,.035,.7)}
const where=e=>{const r=vEl.getBoundingClientRect();hold.x=cl((e.clientX-r.left)/r.width*2-1,-1,1);hold.y=cl((e.clientY-r.top)/r.height*2-1,-1,1)};
vEl.addEventListener('pointerdown',e=>{first();if(hold)return;hold={id:e.pointerId,x:0,y:0,m:0};where(e);vEl.setPointerCapture(e.pointerId);vEl.focus();stir(e.clientX,e.clientY)});
vEl.addEventListener('pointermove',e=>{if(!hold||e.pointerId!==hold.id)return;where(e);if((hold.m+=Math.hypot(e.movementX,e.movementY))>26){hold.m=0;stir(e.clientX,e.clientY,4)}});
for(const n of['pointerup','pointercancel'])vEl.addEventListener(n,e=>{if(hold&&hold.id===e.pointerId){first();hold=null}});
addEventListener('keydown',e=>{if(!$('true').hidden){if(e.code==='Escape')info(0);return}first();K[e.code]=1;if(e.code.startsWith('Arrow'))e.preventDefault();if(e.code==='Space'&&e.target===vEl&&!e.repeat){e.preventDefault();stir(innerWidth/2+(Math.random()-.5)*200,innerHeight/2+(Math.random()-.5)*120)}});
addEventListener('keyup',e=>K[e.code]=0);addEventListener('blur',()=>{for(const k in K)K[k]=0});
$('how').textContent=matchMedia('(pointer:coarse)').matches?'Just ride. Or press and hold where you want to swim.':'Just ride. Or hold the mouse or arrow keys to steer.';
const info=o=>{$('true').hidden=!o;if(o){for(const k in K)K[k]=0;$('x').focus()}else $('q').focus()};$('q').onclick=$('more').onclick=()=>info(1);$('x').onclick=()=>info(0);$('again').onclick=()=>location.href=location.pathname;
$('snd').onclick=()=>{first();mute=!mute;$('snd').textContent=mute?'Sound off':'Sound on';$('snd').setAttribute('aria-pressed',!mute);if(G.o)G.o.gain.setTargetAtTime(mute?0:.9,A.currentTime,.1);if(mute&&window.speechSynthesis)speechSynthesis.cancel()};
// sharpness gives way first, so the ride stays smooth
const cap=Math.min(devicePixelRatio||1,1.5);let sc=+Q.get('sharp')||cap;const auto=!Q.has('sharp');
const size=()=>{const W=innerWidth,H=innerHeight;R.setPixelRatio(sc);R.setSize(W,H,false);cam.aspect=W/H;cam.fov=W<H?78:64;cam.updateProjectionMatrix();U.px.value=H*sc/Math.tan(cam.fov*Math.PI/360)/2};size();addEventListener('resize',size);

const go=p=>{phase=p;pt=0};
function spine(z0){let z=z0,y;const t=U.t.value;for(let i=0;i<BN;i++){y=yE(z);const f=i/(BN-1),w=(.07+.42*f*f+.14*f)*Math.sin(f*8.5-t*5.4);B[i].set(eX(z)+w,y+Math.sin(t*.8-f*2)*.05,z);const s=(yE(z+.1)-y)/.1;z+=.235/Math.sqrt(1+s*s)}}
function move(dt){
 let x=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0),y=(K.KeyS||K.ArrowDown?1:0)-(K.KeyW||K.ArrowUp?1:0),on=x||y;if(hold){x=hold.x;y=hold.y;on=1}
 if(phase<2){lx+=((on?x:0)-lx)*Math.min(1,dt*5);ly+=((on?y:0)-ly)*Math.min(1,dt*5);if(on){used+=dt;lastOn=U.t.value}
  const px=xE(P.z),py=yE(P.z)+1.15,slope=(yE(P.z-1.5)-yE(P.z+.5))/2,off=Math.hypot(P.x-px,P.y-py);
  // behind the eel the water is already moving, so it carries you faster
  wake+=((off<1.7?1:0)-wake)*Math.min(1,dt*1.5);
  aim.copy(B[11]);if(L.on&&L.next<TN-4)aim.fromArray(trP,Math.min(TN-4,L.next+4)*3);aim.sub(P);const ay=Math.atan2(-aim.x,-aim.z),ap=Math.atan2(aim.y,Math.hypot(aim.x,aim.z));
  const ty=phase?cl(ay,-.6,.6)*ss(12,8,pt):cl(ay,-.6,.6),look=ss(1.2,2.6,shT)*ss(6.5,5,shT),tp=phase?cl(ap,-.7,0)*ss(12,8,pt)-.08:mix(cl(ap,-1,.9),.12,look);
  yaw+=((on?cl(ty*.45-x*.95,-1.25,1.25):ty)-yaw)*Math.min(1,dt*(on?2.6:1.6));pit+=((on?cl(tp*.95-y*.85,-1.2,1.1):tp)-pit)*Math.min(1,dt*(on?2.6:1.4));
  const want=phase?.25:(on?4.5:3.9)+wake*(on?1.7:.5)-ss(-404,-412,P.z)*ss(-458,-450,P.z)*(on?.9:1.7)-(sq>=0&&sq<8?2.6:0)+(z=>ss(-130,-160,z)*ss(-195,-180,z)*3.2+ss(-284,-300,z)*ss(-345,-330,z)*.8)(P.z);sp+=(want*(started||P.z<20?1:.25)-sp)*Math.min(1,dt*1.2);
  const k=Math.sqrt(1+slope*slope),vz=Math.max(sp/k*.6,sp*Math.cos(yaw)*Math.cos(pit)*(on?1:1)/(on?1:1));
  P.z-=(on?Math.min(vz,sp):sp/k)*dt;const back=on?.10:1.5;
  P.x+=((on?-Math.sin(yaw)*sp*.95:0)+(px-P.x)*(back+ss(6,11,Math.abs(P.x-px))*2))*dt;
  P.y+=((on?Math.sin(pit)*sp*.95:slope*sp/k)+(py-P.y)*(back+ss(6,12,Math.abs(P.y-py))*2))*dt;
  // the Gulf Stream shoves you to the left, which is northeast
  P.x-=ss(-60,-70,P.z)*ss(-108,-98,P.z)*(on?2.6:2.2)*dt;P.addScaledVector(kick,dt);kick.multiplyScalar(Math.exp(-dt*2.2));roll*=Math.exp(-dt*1.6);
  const fl=floorY(P.x,P.z)+.75;if(P.z>-60&&Math.abs(P.x-xE(P.z))>4)P.x=mix(P.x,xE(P.z)+Math.sign(P.x-xE(P.z))*4,Math.min(1,dt*4)*ss(-60,-25,P.z));P.y=cl(P.y,Math.min(fl,-.8),-.5);
  if(phase)P.y=Math.max(P.y,-27);
  const gap=P.z-ez,ek=phase?2.2+pt*.75:cl(sp/k*(1+((P.z<-134&&P.z>-180?6.6:8.6)+L.k*17-gap)*.35),.3,14);ez-=ek*dt;
 }else if(phase===2){const r=Math.min(1,pt/2);P.y+=dt*r*7.5;P.z-=dt*1.2;pit+=(.95*ss(-.5,-9,P.y)+.02-pit)*Math.min(1,dt*1.6);yaw+=(0-yaw)*dt*2;if(P.y>-.35){P.y=1.5;go(3);whoosh();splash.style.transition='none';splash.style.opacity=calm?.5:.92;requestAnimationFrame(()=>requestAnimationFrame(()=>{splash.style.transition='opacity 1.5s';splash.style.opacity=0}));$('v').dataset.up=1}}
 else{// the wind takes over
  lx+=((on?x:0)-lx)*Math.min(1,dt*3);ly+=((on?y:0)-ly)*Math.min(1,dt*3);const q=phase===3?ss(1,9,pt):1;const dx=P.x-STORM.x,dz=P.z-STORM.z;let r=Math.hypot(dx,dz),a=Math.atan2(dz,dx);const t=U.t.value;
  if(phase===3){r-=dt*(1+6.5*q);P.x=STORM.x+Math.cos(a)*r;P.z=STORM.z+Math.sin(a)*r;P.y=1.45+(calm?.1:.35)*Math.sin(t*1.1)+.15*Math.sin(t*1.9);if(r<50)go(4)}
  else{const f=ss(0,15,pt),h=ss(2,14,pt);a-=dt*.08*f*(calm?.4:1);r+=(mix(50,27,h)-r)*dt;P.x=STORM.x+Math.cos(a)*r;P.z=STORM.z+Math.sin(a)*r;P.y=1.45+h*66+(1-h)*.3*Math.sin(t*1.1)}
  aim.copy(STORM).setY(phase===3?9:5).sub(P);let w=Math.atan2(-aim.x,-aim.z)-lx*.8-yaw;w=Math.atan2(Math.sin(w),Math.cos(w));yaw+=w*Math.min(1,dt*2);pit+=(Math.atan2(aim.y,Math.hypot(aim.x,aim.z))-ly*.5-(phase===4?.2*ss(13,17,pt):0)-pit)*Math.min(1,dt*2)}
}
// A shark comes in. It aims at you only if it can see you: by daylight unless you are well down in the dark, at night only by your glow.
// Someone who just rides is never hit
// Losing her. A shark's bump, or wandering too far off, and she pulls ahead and fades. Catch six of the lights she left to find her.
// Miss them and she comes back by herself, so nobody is ever stuck. k is how far gone she is
const L={on:0,k:0,t:0,n:0,got:0,far:0,rest:0,armed:1,next:0,tell:0};
function lose(){if(L.on||L.rest>0||phase||P.z>-40||P.z<-432)return;L.on=1;L.t=L.got=L.next=0;L.tell=1;L.n++;const t=U.t.value,k=Math.sqrt(1+((yE(P.z-4)-yE(P.z))/4)**2),step=Math.max(.42,sp*.15/k),ox=P.x-xE(P.z),oy=P.y-yE(P.z)-1.15,g=L.n*2.3;
 for(let i=0;i<TN;i++){const f=i/TN,z=P.z-sp/k*1.9-3-i*step,e=ss(.05,.3,f)*ss(1,.85,f),b=1-ss(0,.35,f);trP[i*3]=xE(z)+ox*b+Math.sin(f*8+g)*3.4*e;trP[i*3+1]=cl(yE(z)+1.15+oy*b+Math.cos(f*9+g)*2.1*e,Math.min(floorY(xE(z),z)+.8,-.9),-.8);trP[i*3+2]=z;trA[i*3]=t+.5+f*1.6;trA[i*3+1]=0;trA[i*3+2]=i}
 trG.attributes.position.needsUpdate=trG.attributes.a.needsUpdate=true;note(220,.09,2.4);setTimeout(()=>note(174.6,.09,3),420)}
function find(own){L.on=0;L.rest=9;L.armed=0;if(own){say('found','You found her!','Stay close. She is fast.');for(let i=0;i<4;i++)setTimeout(()=>note(PEN[i+2]*1.0,.08,1.4),i*120)}else say('back','Here she is again','She came back for you.');for(let i=0;i<TN;i++)if(!trA[i*3+1])trA[i*3+1]=U.t.value;trG.attributes.a.needsUpdate=true}
function losing(dt){const d=Math.hypot(P.x-xE(P.z),P.y-yE(P.z)-1.15);L.rest-=dt;if(d<4)L.armed=1;const calmZone=P.z<-335&&P.z>-404||P.z<-118&&P.z>-195;// room to visit the turtles, and to dive away from the shark
 L.far=d>7.5&&!calmZone&&L.armed?L.far+dt:0;if(L.far>1)lose();L.k+=((L.on?1:0)-L.k)*Math.min(1,dt*(L.on?1.5:.9));trail.visible=L.on||L.k>.05;if(!L.on)return;L.t+=dt;
 if(L.tell&&L.t>2){L.tell=0;say('alone'+Math.min(L.n,2),L.n>1?'She slipped away again':'Where did she go?','Follow the glowing trail she left.')}
 const k=Math.sqrt(1+((yE(P.z-2)-yE(P.z))/2)**2);while(L.next<TN&&trP[L.next*3+2]>P.z-.6){const i=L.next;L.next+=4;if(Math.hypot(trP[i*3]-P.x,(trP[i*3+1]-P.y)/k)<1.75){trA[i*3+1]=U.t.value;trG.attributes.a.needsUpdate=true;note(PEN[Math.min(6,L.got)],.09,1);spark(trP[i*3],trP[i*3+1],trP[i*3+2],8,1.6);if(++L.got>=6)return find(1)}}
 if(L.t>13||L.next>=TN||P.z<-456)find(0)}
const sees=()=>H.night?glow>.45:U.t.value-lastOn<2&&P.y>yE(P.z)-2.2;
function lunge(night,side){H.night=night;H.u=0;H.hit=0;shT=99;const z=P.z-32;H.p.set(mix(P.x,xE(z),.5)+side*(cam.aspect<1?4.2:8.5),yE(z)+3.6,z);H.side=side;H.d.copy(P).sub(H.p).normalize();shU.gl.value=night?1:.7;note(55,.3,2.2);note(58.3,.3,2.2)}
function hunt(dt){if(H.u<0)return;H.u+=dt;const far=H.p.distanceTo(P);if(H.u<2.6&&far>9&&H.p.z<P.z){tmp.copy(P);if(!sees()){tmp.x-=H.side*4.5;tmp.y+=3.2}tmp.sub(H.p).normalize();H.d.lerp(tmp,Math.min(1,dt*3)).normalize()}H.p.addScaledVector(H.d,dt*(H.night?9.5:12));
 const b=shU.bone.value,X=Math.cos(Math.atan2(H.d.x,-H.d.z)),Z=Math.sin(Math.atan2(H.d.x,-H.d.z));for(let i=0;i<BN;i++){const f=i/(BN-3),w=Math.sin(f*5-H.u*7)*.55*f*f;b[i].set(H.p.x-H.d.x*f*6.4+X*w,Math.min(H.p.y-H.d.y*f*6.4,-.9),H.p.z-H.d.z*f*6.4+Z*w)}
 if(H.night)for(let i=0;i<3;i++){const q=b[Math.random()*(BN-3)|0];spark(q.x,q.y,q.z,1,1.1,.9)}
 if(!H.hit)for(let i=1;i<14;i+=3)if(b[i].distanceTo(P)<1.35){H.hit=1;bumps++;lose();kick.set(-H.side*7,-2.5,0);if(!calm)roll=H.side*.7;whoosh();spark(P.x,P.y,P.z-2,40,3.5,1);say('bump'+H.night,'Bump!',H.night?'Your glow gave you away. Let go, and glide in the dark.':'It saw you in the bright water. Go deeper to hide.');break}
 shark.visible=H.u<5;if(H.u>5)H.u=-1}
function story(dt){pt+=dt;losing(dt);const t=U.t.value,z=P.z,e=(u,v,s=1.2)=>u.value+=(v-u.value)*Math.min(1,dt*s);
 sunAt(z);e(U.day,phase>1?.56:dayAt(z)*(1-.45*L.k));e(U.warm,phase>1?1:warmAt(z));e(U.creek,ss(-62,-12,z));if(phase<2){spine(ez);eelU.dim.value=phase?ss(9.5,5.5,pt):1-ss(.25,.8,L.k)}eel.visible=phase<2&&eelU.dim.value>.01;
 if(z<20&&phase===0)say('eel','An eel is leaving home','She lived in this creek for years. Tonight she swims out to sea.');if(used>2.5||z<2)$('how').style.opacity=0;
 // her wake lights up in the dark
 glow+=((t-lastOn<.3?1:0)-glow)*Math.min(1,dt*(t-lastOn<.3?1.1:1.4));const dark=1-ss(.10,.5,(.30+1.05*U.day.value)*Math.exp(P.y/25));if(phase<2&&t-lastS>.045){lastS=t;const b=B[BN-3];if((phase||dark>.02)&&eelU.dim.value>.1){spark(b.x,b.y,b.z,1+(dark>.5)+(dark>.3)+phase*2,.55,(phase?1.6:dark*.95)*(1-U.creek.value*.6));if(wake>.5&&!(z<-404)&&Math.random()<.5)spark(P.x+(Math.random()-.5)*2.4,P.y+(Math.random()-.5)*1.6,P.z-3.2,1,.7,dark*.8)}}
 // at night, swimming hard lights up the water all around you
 if(phase===0&&z<-400&&glow>.2&&t-lastG>.05){lastG=t;spark(P.x+(Math.random()-.5)*3,P.y+(Math.random()-.5)*2.2,P.z-2.6,1+(glow>.6),1,glow)}
 const gs=ss(-58,-68,z)*ss(-110,-98,z);gulf.visible=gs>.01&&phase===0;gsU.amt.value=gs;if(z<-66&&z>-100)say('gulf','The Gulf Stream','A warm, fast river in the sea. It shoves you left, so swim right!');
 minnows.m.visible=z>-75&&phase===0;minnows.un.amt.value=ss(-72,-45,z);const r=ss(-262,-292,z)*ss(-372,-338,z);lantern.m.visible=climb.visible=r>.01&&phase===0;lantern.un.amt.value=r;climb.material.uniforms.amt.value=Math.max(r,0);
 // the shark crosses between you and the light
 if(shT<0&&z<-104&&z>-150&&phase===0){shT=0;shU.gl.value=0;shU.c=new V(P.x,0,P.z-30)}if(shT>=0&&shT<11){shT+=dt;shark.visible=shT<10.5;const c=shU.c,s0=shT*3.6-11.5;for(let i=0;i<BN;i++){const s=s0-i/(BN-3)*6.4,f=i/BN;shU.bone.value[i].set(c.x-s,-4.6-Math.cos(s*.13)*.8,c.z-Math.cos(s*.11)*5+Math.sin(f*5-shT*3.4)*.5*f*f)}if(shT>4)say('shark','The sun is up, and so are the hunters','Hide in the dark with her. Swim down!')}else if(H.u<0)shark.visible=false;
 if(phase===0&&H.u<0&&!L.on){if(H.i===0&&z<-140&&z>-160)H.i=1,lunge(0,1);else if(H.i<2&&z<-166&&z>-185)H.i=2,lunge(0,-1);else if(H.i<3&&z<-418)H.i=3,lunge(1,1);else if(H.i===3&&z<-438&&z>-448)H.i=4,lunge(1,-1)}hunt(dt);
 if(z<-405&&phase===0)say('glow','Shh. Something is hunting','Swimming makes the water glow. Let go, and glide in the dark.');
 jU.m.visible=z<-165&&z>-300;if(jU.m.visible)for(let i=0;i<JN;i++){const j=jel[i];if(Math.abs(ez-j.p.z)<.5&&i%4===0)flash(i,.5);else if(P.distanceTo(j.p)<2)flash(i)}
 if(z<-202&&phase===0)say('jelly','A crown jelly','Touch it! When it is bothered, it flashes a ring of light.');
 if(met.size>=3&&z>-262&&phase===0)say('more','Keep touching them','Something big is watching the lights.');
 if(sq<0&&met.size>=5&&z>-272&&z<-196&&phase===0){sq=0;sqU.c=new V(P.x,P.y,P.z);note(49,.35,4)}
 if(sq>=0&&sq<14){sq+=dt;const k=ss(0,3.6,sq),o=ss(7.5,11,sq),hx=mix(-17,-2.0,k)-o*16,hz=P.z-mix(15,6.6,k)-o*9,hy=P.y+mix(2.5,.5,k)+o*3,hd=.35+.25*Math.sin(t*.4);sqU.op.value=ss(0,1.5,sq)*ss(12.5,10,sq);squid.visible=sq<12.5;const b=sqU.bone.value,dx=-Math.cos(hd),dz=-Math.sin(hd);for(let i=0;i<BN;i++){const f=i/(BN-3)*11,w=Math.sin(f*.55-t*1.7)*.22*ss(4.5,0,f);b[i].set(xE(P.z)+2.2+hx+dx*f-dz*w,hy+w+Math.sin(t*.8)*.12-f*.05,hz+dz*f+dx*w)}if(sq>3.2)say('squid','A giant squid!','The flashing lights brought it. It came to see what was glowing.')}
 if(z<-296&&phase===0)say('rise','Everybody is going up','Every night, all over the world, sea animals climb up in the dark to eat.');
 weed.visible=turtles.visible=z<-300&&z>-440;if(weed.visible){TU.forEach((a,i)=>{const o=tuU.pos.value[i],d=P.distanceTo(a.p);if(d<16)a.seen=1;const s=a.seen?dt*(d<4?1.9:1.1):0;o.w=Math.sin(t*.4+i*2)*.5;a.p.z-=Math.cos(o.w)*s;a.p.x-=Math.sin(o.w)*s;a.p.y+=(-2.3-Math.sin(t*.5+i)*.5-a.p.y)*dt*.12;o.set(a.p.x,a.p.y+Math.sin(t*1.7+i)*.05,a.p.z,o.w)});if(z<-341&&z>-400)say('weed','A forest that floats','Golden seaweed drifts here. Baby sea turtles hide in it.')}
 if(phase===0&&z<LOST){go(1);said.add('weed')}
 if(phase===1){if(pt>6)say('lost','She is gone','Nobody has ever seen where she goes. Not even scientists.');leafU.amt.value=ss(10,17,pt);if(pt>14.5)say('baby','But look. Baby eels!','They drift up from the same deep place, as clear as glass.');if(pt>23)go(2)}leaves.visible=leafU.amt.value>0&&phase<3;
 storm.visible=phase>1;stU.ro.value+=dt*(calm?.08:.24);if(phase>2){const q=Math.sin(t*1.7)*Math.sin(t*.63+2);stU.fl.value=calm?0:q>.75?.6:0}
 if(phase===3&&pt>2.5)say('storm','A storm is starting to spin','Warm sea water feeds it, and the wind is pulling you in.');if(phase===4&&pt>15&&$('end').hidden){$('end').hidden=false;$('extra').textContent=(met.size>=5?'A giant squid came to see your lights. ':'Something huge comes to look if you touch enough crown jellies. ')+(used>12?L.n?'She got away from you this time. Can you stay with her the whole way?':'And you never lost her, all the way to the end!':'');$('say').classList.remove('on');sayT=0;speak('You followed an eel to where the storms spin.')}
 if(sayT>0&&(sayT-=dt)<=0)$('say').classList.remove('on');
 if(A){const u=phase<3?1:0,d=ss(-3,-50,P.y);const mv=t-lastOn<.3?1:0;set(G.deep,u*(.13+.10*d));set(G.rush,u*(.03+.10*mv+.05*ss(-60,-70,z)*ss(-108,-98,z)+.07*ss(-130,-150,z)*ss(-192,-176,z)+.03*Math.sin(t*.55)));set(G.top,u?0:.15,u?.12:.4);if(u)bubbles(t,mv);set(G.wind,phase>2?.10+.34*ss(1,10,phase===4?10:pt):0);set(G.pad,u*(.035+.07*Math.max(d,ss(-284,-320,z)*ss(-480,-440,z),phase===1?1:0))*(1-.8*L.k),1.5)}}
function draw(){const t=U.t.value;surf.material.uniforms.at.value.set(P.x,P.z);cam.position.copy(P);if(!calm&&phase<2)cam.position.y+=Math.sin(t*1.3)*.04;cam.rotation.set(pit,yaw,calm?0:phase<2?roll-lx*.12+Math.sin(t*.7)*.012:phase===3?Math.sin(t*.9)*.03:0);cam.updateMatrixWorld();R.info.reset();R.render(S,cam)}
let last=0,ac=0,fr=0,wait=0;function tick(dt){if(!$('true').hidden)return;U.t.value+=dt;move(dt);story(dt)}
function loop(n){const dt=Math.min(.05,(n-last)/1000||.016);if(n-last<400)ac+=n-last,fr++;last=n;tick(dt);draw();if(ac>700){const f=fr/ac*1000;if(Q.has('stats')){$('st').hidden=false;$('st').textContent=`${Math.round(f)} frames a second, ${Math.round(sc/cap*100)}% sharp, ${Math.round(R.info.render.triangles/1000)}k triangles, ${R.info.render.calls} draw calls`}if(auto&&n>2500){if(f<46&&sc>.5){sc=Math.max(.5,sc*.86);wait=8;size()}else if(f>57&&sc<cap&&--wait<0){sc=Math.min(cap,sc*1.08);wait=8;size()}}ac=fr=0}requestAnimationFrame(loop)}
window.EX={L,lose,trP,get snd(){return[A,G]},met,H,stormG:storm,get bumps(){return bumps},get sq(){return sq},storm:STORM,P,K,U,R,B,TU,jel,said,tick,draw,cam,jump,start(){started=true},hold(x,y){hold=x===undefined?null:{id:-1,x,y,m:0}},get s(){return{phase,pt,ez,sp,wake,yaw,pit}}};
spine(ez);draw();if(!Q.has('still'))requestAnimationFrame(loop);$('load').style.opacity=0;window.DONE=1;
})().catch(e=>{console.error(e.stack);document.getElementById('load').textContent='This device could not load the ride: '+e.message;window.DONE=2});
