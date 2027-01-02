// Offline cloud renderer for concept pictures. Units: km.
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <algorithm>
#include <functional>
#include <cstdint>
using namespace std;
typedef float F;
struct V{F x,y,z;V(F a=0,F b=0,F c=0):x(a),y(b),z(c){}};
inline V operator+(V a,V b){return V(a.x+b.x,a.y+b.y,a.z+b.z);}inline V operator-(V a,V b){return V(a.x-b.x,a.y-b.y,a.z-b.z);}
inline V operator*(V a,F s){return V(a.x*s,a.y*s,a.z*s);}inline V operator*(V a,V b){return V(a.x*b.x,a.y*b.y,a.z*b.z);}
inline F dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}inline V cross(V a,V b){return V(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
inline F len(V a){return sqrtf(dot(a,a));}inline V norm(V a){return a*(1/len(a));}
inline F cl(F x,F a=0,F b=1){return x<a?a:x>b?b:x;}inline F ss(F a,F b,F x){x=cl((x-a)/(b-a));return x*x*(3-2*x);}inline F mix(F a,F b,F t){return a+(b-a)*t;}inline V mix(V a,V b,F t){return a+(b-a)*t;}
inline uint32_t hs(uint32_t x){x^=x>>16;x*=0x7feb352d;x^=x>>15;x*=0x846ca68b;x^=x>>16;return x;}
inline F h3(int x,int y,int z,int s=0){return (hs(x*73856093u^y*19349663u^z*83492791u^s*2654435761u)&0xffffff)/16777216.f;}
const int N=128;vector<F> P(N*N*N),W(N*N*N);
F perl(F x,F y,F z,int per,int s){int X=floorf(x),Y=floorf(y),Z=floorf(z);F fx=x-X,fy=y-Y,fz=z-Z;auto q=[](F t){return t*t*t*(t*(t*6-15)+10);};F u=q(fx),v=q(fy),w=q(fz),r=0;
 for(int i=0;i<8;i++){int a=i&1,b=i>>1&1,c=i>>2&1;int A=(X+a)%per,B=(Y+b)%per,C=(Z+c)%per;F gx=h3(A,B,C,s)*2-1,gy=h3(A,B,C,s+1)*2-1,gz=h3(A,B,C,s+2)*2-1;r+=(a?u:1-u)*(b?v:1-v)*(c?w:1-w)*(gx*(fx-a)+gy*(fy-b)+gz*(fz-c));}return r;}
F wor(F x,F y,F z,int per,int s){int X=floorf(x),Y=floorf(y),Z=floorf(z);F m=9;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++)for(int c=-1;c<2;c++){int A=(X+a+per)%per,B=(Y+b+per)%per,C=(Z+c+per)%per;F dx=X+a+h3(A,B,C,s)-x,dy=Y+b+h3(A,B,C,s+1)-y,dz=Z+c+h3(A,B,C,s+2)-z;m=min(m,dx*dx+dy*dy+dz*dz);}return 1-cl(sqrtf(m));}
void mk(){
#pragma omp parallel for
 for(int k=0;k<N;k++)for(int j=0;j<N;j++)for(int i=0;i<N;i++){F x=(i+.5f)/N,y=(j+.5f)/N,z=(k+.5f)/N;F p=0,a=1;for(int o=0,f=4;o<4;o++,f*=2,a*=.55)p+=a*perl(x*f,y*f,z*f,f,o*7);p=cl(p*.75f+.5f);
  F w1=wor(x*4,y*4,z*4,4,31)*.6f+wor(x*8,y*8,z*8,8,41)*.28f+wor(x*16,y*16,z*16,16,51)*.12f;F w2=wor(x*8,y*8,z*8,8,61)*.55f+wor(x*16,y*16,z*16,16,71)*.3f+wor(x*32,y*32,z*32,32,81)*.15f;
  P[k*N*N+j*N+i]=cl(p*.5f+w1*.62f-.06f);W[k*N*N+j*N+i]=w2;}}
inline F tx(const vector<F>&T,F x,F y,F z){x=x*N;y=y*N;z=z*N;int X=floorf(x),Y=floorf(y),Z=floorf(z);F a=x-X,b=y-Y,c=z-Z;int x0=X&127,x1=(X+1)&127,y0=(Y&127)*N,y1=((Y+1)&127)*N,z0=(Z&127)*N*N,z1=((Z+1)&127)*N*N;const F*t=T.data();
 F r0=mix(mix(t[z0+y0+x0],t[z0+y0+x1],a),mix(t[z0+y1+x0],t[z0+y1+x1],a),b),r1=mix(mix(t[z1+y0+x0],t[z1+y0+x1],a),mix(t[z1+y1+x0],t[z1+y1+x1],a),b);return mix(r0,r1,c);}
inline F n2(F x,F y){return tx(P,x,y,.37f);}
int S;bool pano=false;V cam,tgt,sun,sunC,ambT,ambB,hazeC;F fov,haze,tmax,expo=1,sig=14,RE=6371;F roll=0;
F eyeR=17,slope=.75f;int lite=6;
V light[8],lightC[8];int nl=0;F lightR=3;
struct Tri{V a,b,c,n,col;F em;int kind;};vector<Tri> T;struct Cap{V a,b;F r0,r1;V col;F em;};vector<Cap> C;
struct Glow{V p;V c;F r;};vector<Glow> G;
inline F rem(F v,F lo,F hi){return cl((v-lo)/(hi-lo));}
// generic cumulus: cover c (0..1), returns density
inline F cloud(V p,F c,F L,F er,bool hi){if(c<=.01f)return 0;F b=tx(P,p.x/L,p.y/L,p.z/L);F d=rem(b,1-c*.78f-.1f,1.02f-c*.2f);if(d<=0)return 0;if(hi){F w=tx(W,p.x/(L*.28f)+.3f,p.y/(L*.28f),p.z/(L*.28f));F w2=tx(W,p.x/(L*.07f),p.y/(L*.07f)+.6f,p.z/(L*.07f));F e=(w*.65f+w2*.35f);d=rem(d,er*(1-e),1);}return d;}
inline V swirl(V p,F k){F r=sqrtf(p.x*p.x+p.y*p.y)+.5f;F a=k*logf(r);F c=cosf(a),s=sinf(a);return V(p.x*c+p.y*s,-p.x*s+p.y*c,p.z);}
// whole storm, centred on the origin
F storm(V p,bool hi){F r=sqrtf(p.x*p.x+p.y*p.y),z=p.z;if(z<.4f||z>17||r>420)return 0;
 F th=atan2f(p.y,p.x);F R=eyeR*(1+.05f*sinf(3*th+1)+.03f*sinf(5*th));F ri=R+slope*max(0.f,z-1)+ (z>12?(z-12)*1.5f:0);V q=swirl(p,-1.6f);F d=0;
 if(r<ri+1.5f){ // floor of the eye: low, broken, swirling cloud
  if(z<2.6f){F m=n2(q.x/20,q.y/20);F c=(S==5&&pano?.30f:1)*ss(.47f,.66f,m+.35f*ss(R*.45f,R,r))*ss(.4f,.7f,z)*(1-ss(.9f+1.2f*m,1.5f+1.2f*m,z));d=cloud(q,c*.95f,5,.5f,hi)*.8f;}
  F wall=ss(-1.6f,1.3f,r-ri);if(wall<=0)return d;F c=wall;return max(d,cloud(V(q.x,q.y,z*.8f),c,9,.55f,hi)*ss(.4f,.9f,z));}
 F ph=th+logf(r/R)*2.1f;F band=.5f+.5f*cosf(2*ph+.6f*sinf(ph));F far=ss(R*1.5f,R*3.2f,r);
 F nn=n2(q.x/90+.2f,q.y/90);F cov=mix(1,ss(.48f,.80f,band*.62f+nn*.5f),far)*(1-ss(170,290,r+90*(nn-.5f)));
 F top=mix(15.5f,mix(4.5f,13.f,ss(.45f,.95f,band)),far);
 F b=cov*ss(.5f,1.1f,z)*(1-ss(top-3.5f,top,z+2.5f*(nn-.5f)));d=cloud(V(q.x,q.y,z*.8f),b,9,.55f,hi);
 // cirrus shield streaming out the other way
 if(z>11.5f&&z<15.5f){V o=swirl(p,-.8f);F a=n2(o.x/120,o.y/120);F st=tx(W,o.x/60,o.y/60,z/30);F s=ss(.42f,.95f,a*.7f+st*.45f)*(1-ss(190,400,r+120*(a-.5f)))*ss(11.5f,12.8f,z)*(1-ss(13.6f,15.5f,z));d=max(d,s*.16f);}
 return d;}
F rainT=0;
int ST=0,SEED=0;thread_local F lastTr=1;
// Inside the wall, thinned into a canyon so you can see: cloud on both sides, a low ceiling, rain below.
F canyon(V p,bool hi){F z=p.z;if(z<.03f||z>2.2f)return 0;F n=n2(p.x/2.2f+.3f*ST,p.y/2.2f+.37f*ST)-.5f;F bend=-.05f*p.y*p.y*.35f;F ax=fabsf(p.x-bend);F lean=.16f*z;
 F w=.20f+.05f*p.y;F side=ss(w,w+.34f,ax-lean+.42f*n);F top=ss(.62f,1.0f,z+.7f*n-.02f*p.y)*(ST==2?.95f:.80f)*(1-.55f*ss(.0f,.5f,.28f-fabsf(ax-.1f))*ss(1.f,3.f,p.y));F a=max(side*ss(.03f,.22f,z),top);a=max(a,.62f*ss(.56f,.72f,n2(p.x/.7f+.4f,p.y/.7f+ST*.2f))*ss(.14f,.24f,z)*(1-ss(.3f,.45f,z))*ss(.5f,1.1f,p.y));
 return cloud(V(p.x+SEED*.31f,p.y+ST*.77f,z*.85f),a,.62f,.55f,hi);}
// One loose piece of cloud, for flying past.
F puff(V p,bool hi){V q=p;q.z*=1.25f;F r=len(q);if(r>1)return 0;r=min(1.f,r+.75f*max(0.f,tx(P,p.x/3.1f+SEED*.37f,p.y/3.1f+.2f*SEED,p.z/3.1f)-.42f)*2.f*ss(.1f,.6f,r));F a=(1-ss(.5f,1.0f,r))*1.15f;if(SEED>=6){q.z*=2.1f;r=len(q);a=.95f*(1-ss(.35f,1.f,r));}return cloud(V(p.x+SEED*1.37f,p.y+SEED*.71f,p.z+SEED*.33f),a,.95f,.6f,hi)*(SEED>=6?.35f:1);}
F dens(V p,bool hi){if(S==8)return canyon(p,hi);if(S==9)return puff(p,hi);
 if(S==4||S==5||S==6)return storm(p,hi);
 if(S==1){ // small spinning cloud cluster near origin
  F r=sqrtf(p.x*p.x+p.y*p.y),z=p.z;if(z<.45f||z>7.5f||r>16)return 0;V q=swirl(p,-1.5f);F th=atan2f(p.y,p.x);F ph=th+logf((r+.6f)/2)*1.9f;F band=.5f+.5f*cosf(2*ph);F n=n2(q.x/14,q.y/14);
  F core=1-ss(1.5f,3.6f,r);F arms=ss(.4f,.9f,band*.8f+n*.35f)*(1-ss(8,15.5f,r+5*(n-.5f)));F top=mix(1.3f+3.0f*arms,6.2f,core);F hole=ss(.25f,1.0f,r-.10f*z);
  return cloud(V(q.x,q.y,z*.85f),max(core,arms*.9f)*hole*ss(.45f,.75f,z)*(1-ss(top*.55f,top,z)),3.4f,.55f,hi);}
 if(S==2){ // corridor between two bands; storm centre is far to the left (-x)
  F z=p.z;if(z<.3f||z>14)return 0;V c(-60,20,0);F dx=p.x-c.x,dy=p.y-c.y;F r=sqrtf(dx*dx+dy*dy);F th=atan2f(dy,dx);F rr=r+9*th; F n=n2(p.x/40,p.y/40);
  F mid=60+2.5f*(n-.5f)*4;F w=4.2f+.25f*z;F c0=max(ss(mid-w+2,mid-w-2.5f,rr),ss(mid+w-2,mid+w+2.5f,rr));
  F top=(rr<mid?13.f:10.5f)+4*(n-.5f);F a=c0*ss(.5f,1.0f,z)*(1-ss(top-4,top,z));
  F d=cloud(V(p.x,p.y+.5f*z,z*.85f),a,6.5f,.55f,hi);
  if(z<3.5f){F low=n2(p.x/18+.5f,p.y/18);d=max(d,cloud(p,ss(.58f,.8f,low)*.7f*ss(.6f,.9f,z)*(1-ss(1,1.9f,z)),2.5f,.5f,hi)*.8f);}
  return d;}
 if(S==3){F z=p.z;if(z<.18f||z>3.2f)return 0;F n=n2(p.x/16,p.y/16);F c=ss(.18f+.25f*(1-n),.75f,z)*(1-.55f*ss(.45f,.7f,n2(p.x/9+.4f,p.y/9)));return cloud(p,c,2.6f,.5f,hi)*.9f;}
 if(S==7){ // storm shield far offshore
  F z=p.z;if(z<.5f||z>16)return 0;F n=n2(p.x/70,p.y/70);F d=0;if(p.y>60&&z<15){F x=p.x-15;F top=3.5f+11*expf(-x*x/5200)+5*(n-.5f);F a=ss(95,125,p.y+30*(n-.5f)+.004f*x*x)*ss(.5f,1.3f,z)*(1-ss(top-3.5f,top,z));a=max(a,.72f*ss(.52f,.68f,n2(p.x/24+.3f,p.y/24))*ss(60,75,p.y)*ss(.7f,1.2f,z)*(1-ss(2,4,z)));d=cloud(V(p.x,p.y,z*.8f),a,10,.55f,hi);}if(z>10.5f&&z<13){F X=p.x-15,Y=p.y-190;F R=sqrtf(X*X+Y*Y),A=atan2f(Y,X);F st=tx(W,A*3.5f+R*.004f,R/160,.3f)*.6f+tx(P,A*9+R*.01f,R/90,z/30)*.5f;d=max(d,.10f*ss(.5f,.85f,st)*(1-ss(150,230,R)));}return d;}
 return 0;}
inline F rain(V p){if(S==8){F f=1-ss(.05f,.9f,p.z);return .035f*f*(.55f+.9f*ss(.35f,.75f,n2((p.x+.3f*p.z)/.5f,p.y/.5f)));} if(S==2){if(p.z>1.6f)return 0;V c(-60,20,0);F dx=p.x-c.x,dy=p.y-c.y;F r=sqrtf(dx*dx+dy*dy),th=atan2f(dy,dx);F rr=r+9*th;F o=fabsf(rr-60);F s=n2((p.x+.5f*p.z)/9,p.y/9+.3f);return ss(4.5f,7.5f,o)*ss(.42f,.75f,s)*.05f*(1-ss(1,1.6f,p.z));}
 if(S==3){if(p.z>.5f)return 0;F s=n2((p.x+.9f*p.z)/3,p.y/3);return ss(.4f,.8f,s)*.035f*(1-ss(.3f,.5f,p.z))+.5f*expf(-p.z/.006f);}
 if(S==7){if(p.y<62||p.z>1.3f)return 0;return .05f*ss(.4f,.7f,n2(p.x/20,p.y/20))*ss(62,80,p.y);}
 return 0;}
V sky(V d){F h=max(0.f,d.z);V c;if(S==8)return hazeC*(1+.9f*h);if(S==9)return V();F s=max(0.f,dot(d,sun));
 auto disc=[&](F k){return sunC*(powf(s,900)*6*k+powf(s,60)*.10f*k+powf(s,8)*.05f*k);};
 if(S==1){c=mix(V(.95f,.62f,.34f),V(.22f,.38f,.62f),powf(h,.42f));F g=ss(.3f,-.6f,d.x);c=mix(c,V(.95f,.60f,.30f),.55f*g*(1-h));return c*.85f+disc(.9f);}
 if(S==2){c=mix(V(.62f,.70f,.76f),V(.17f,.33f,.60f),powf(h,.5f));return c*.8f+disc(.6f);}
 if(S==3){c=mix(V(.34f,.38f,.38f),V(.20f,.24f,.27f),powf(h,.5f));return c*.8f;}
 if(S==4){c=mix(V(.24f,.29f,.34f),V(.10f,.15f,.24f),powf(h,.5f));return c;}
 if(S==5){c=mix(V(.55f,.70f,.88f),V(.10f,.27f,.62f),powf(h,.5f));return c+disc(1);}
 if(S==6){F hh=d.z+.238f;F a=cl(hh*7);c=mix(V(.95f,.66f,.44f),V(.16f,.33f,.66f),ss(0,.45f,a));c=mix(c,V(.008f,.014f,.045f),ss(.3f,1,a));return c*.9f+disc(1);}
 if(S==7){F w=ss(-1,.9f,-d.x);c=mix(mix(V(.50f,.42f,.48f),V(1.0f,.58f,.32f),w),V(.13f,.20f,.38f),powf(h,.5f));return c*.62f+disc(.6f);}
 return c;}
F hgt(F x,F y){ // sea for room 3, metres-scale waves in km
 F h=0,a=.0048f;F wx=.8f,wy=.6f;F L=.16f;for(int i=0;i<7;i++){F an=i*1.3f*(i%2?1:-1)*.45f;F c=cosf(an),s=sinf(an);F dx=wx*c-wy*s,dy=wx*s+wy*c;F p=(x*dx+y*dy)/L*6.2832f+i*2.1f+1.3f*n2(x/(L*6),y/(L*6)+i*.13f)*6.28f;F v=1-fabsf(sinf(p*.5f));h+=a*(v*v*1.5f-.5f);a*=.52f;L*=.56f;}return h;}
inline F alt(V p){if(S!=6&&S!=5)return p.z;F dx=p.x-cam.x,dy=p.y-cam.y;return p.z+(dx*dx+dy*dy)/(2*RE);}
inline V ap(V p){p.z=alt(p);return p;}
inline F phase(F c,F g){return (1-g*g)/(4*3.14159f*powf(1+g*g-2*g*c,1.5f));}
F sunTau(V p){F t=0,s=S>=8?.03f:.12f,d=S>=8?.02f:.1f;for(int i=0;i<lite;i++){V q=ap(p+sun*d);t+=dens(q,i<2)*s*sig;s*=1.9f;d+=s;if(t>25)break;}return t;}
struct Hit{F t;V n,col;F em;};
Hit obj(V o,V d){Hit h{1e9f,V(),V(),0};for(auto&t:T){V e1=t.b-t.a,e2=t.c-t.a,p=cross(d,e2);F D=dot(e1,p);if(fabsf(D)<1e-14f)continue;F i=1/D;V s=o-t.a;F u=dot(s,p)*i;if(u<0||u>1)continue;V q=cross(s,e1);F v=dot(d,q)*i;if(v<0||u+v>1)continue;F k=dot(e2,q)*i;if(k<1e-5f||k>=h.t)continue;h.t=k;V n=norm(cross(e1,e2));if(dot(n,d)>0)n=n*-1;h.n=n;h.col=t.col;h.em=t.em;
  if(t.kind==1){ // wall with windows
   V x=o+d*k;F a=(fabsf(n.x)>fabsf(n.y)?x.y:x.x)*1000,b=x.z*1000;F lx=a/2.6f;F fx=lx-floorf(lx),lz=(b-t.a.z*1000)/3.f;F fz=lz-floorf(lz);bool win=fx>.3f&&fx<.7f&&fz>.35f&&fz<.75f;if(win){F r=h3((int)floorf(lx)+500,(int)floorf(lz)+50,(int)(t.a.x*90000));if(r<t.em){h.col=V(1,.58f,.22f);h.em=1.5f;}else{h.col=V(.06f,.07f,.1f);h.em=0;}}else h.em=0;}}
 // tapered capsules by sphere tracing within a bound
 for(auto&c:C){V m=(c.a+c.b)*.5f;F R=len(c.a-c.b)*.5f+max(c.r0,c.r1);V oc=o-m;F b=dot(oc,d),q=dot(oc,oc)-R*R,D=b*b-q;if(D<0)continue;F s=sqrtf(D);F t=max(0.f,-b-s),te=-b+s;if(te<0||t>h.t)continue;V ab=c.b-c.a;F L2=dot(ab,ab);auto sd=[&](V p){F k=cl(dot(p-c.a,ab)/L2);return len(p-c.a-ab*k)-mix(c.r0,c.r1,k);};
  for(int i=0;i<60&&t<te;i++){V p=o+d*t;F e=sd(p);if(e<R*2e-4f){if(t<h.t&&t>1e-5f){h.t=t;F z=R*1e-3f;h.n=norm(V(sd(p+V(z))-e,sd(p+V(0,z))-e,sd(p+V(0,0,z))-e));h.col=c.col;h.em=c.em;}break;}t+=e*.9f;}}
 return h;}
#include "land.h"
V shade(V p,V n,V col,F em){F tau=sunTau(p);F nd=max(0.f,dot(n,sun));V a=mix(ambB,ambT,.5f+.5f*n.z);return col*(sunC*(nd*expf(-tau)*.32f)+a*1.1f)+col*em;}
V render(V o,V d,F j){F tEnd=tmax;V bg=sky(d);bool solid=false;Hit h=obj(o,d);V surf;
 if(h.t<tEnd){tEnd=h.t;solid=true;surf=shade(o+d*h.t,h.n,h.col,h.em);}
 // ground or sea
 F ts=1e9f;V sn(0,0,1);F foam=0;bool sea=false;
 if(S==3){F t=.0005f;V p;F lo=0;for(int i=0;i<420&&t<14;i++){p=o+d*t;F e=p.z-hgt(p.x,p.y);if(e<0){F hi=t;for(int k=0;k<12;k++){F m=(lo+hi)/2;p=o+d*m;if(p.z-hgt(p.x,p.y)<0)hi=m;else lo=m;}ts=hi;break;}lo=t;t+=max(e*.35f,.0002f+t*.0025f);if(p.z>.04f&&d.z>0)break;}
  if(ts<1e8f){p=o+d*ts;F e=.0004f+ts*.002f;F a=hgt(p.x,p.y);sn=norm(V(a-hgt(p.x+e,p.y),a-hgt(p.x,p.y+e),e));F w=tx(W,p.x/.03f+p.y/.05f,p.y/.012f-p.x/.016f,.2f);F w2=tx(P,p.x/.09f,p.y/.09f,.6f);foam=ss(.001f,.007f,a)*ss(.42f,.60f,w*.6f+w2*.5f)*1.0f+.45f*ss(.52f,.74f,w)*ss(.38f,.62f,w2);sea=true;}}
 else if(S==7){ts=landHit(o,d);if(ts<1e8f){V p=o+d*ts;F lh=land(p.x,p.y);if(lh>.0005f){if(ts<tEnd){tEnd=ts;solid=true;surf=landShade(p,d);}ts=1e9f;}else sea=true;}}
 else if(S>=8){}else if(pano&&S==5){}else if(d.z<.02f){if(S==6||S==5){V oc(0,0,o.z+RE);F b=dot(oc,d),q=o.z*(2*RE+o.z),D=b*b-q;if(D>0){F t=-b-sqrtf(D);if(t>0)ts=t;}}else if(d.z<-1e-4f)ts=-o.z/d.z;if(ts<1e8f)sea=true;}
 if(sea&&ts<tEnd){tEnd=ts;solid=true;V p=o+d*ts;if(S!=3){F f=1/(1+ts*.06f);F k=S==4||S==5?3:1;F a=.16f*f;sn=norm(V(a*(tx(P,p.x/.35f,p.y/.35f,.1f)-tx(P,p.x/.11f,p.y/.13f,.7f)),a*(tx(P,p.x/.3f,p.y/.3f,.5f)-tx(P,p.x/.12f,p.y/.1f,.3f)),1));foam=ss(.60f,.78f,tx(W,p.x/.5f,p.y/.5f,.4f)*.6f+tx(W,p.x/.13f,p.y/.13f,.8f)*.45f)*.35f*f*k;if(S==7)foam=seaFoam(p);}
  F fr=.02f+.98f*powf(1-cl(-dot(sn,d)),5);fr=min(fr,S==3?.45f:.7f);V rf=d-sn*(2*dot(d,sn));if(rf.z<0)rf.z=-rf.z;V sk=sky(norm(rf));if(S==4)sk=sk*.8f;F tau=sunTau(ap(p+V(0,0,.05f)));F vis=expf(-tau);V deep=S==3?V(.035f,.085f,.085f):S==4?V(.02f,.045f,.06f):V(.012f,.06f,.10f);F sp=powf(max(0.f,dot(norm(rf),sun)),S==6?90:220)*vis;
  V base=deep*(sunC*(.14f*vis)+ambT*1.3f);if(S==3)base=base+V(.02f,.07f,.06f)*ss(0,.012f,p.z)*1.2f;surf=base*(1-fr)+sk*fr+sunC*(sp*.5f);V fc=(sunC*(.20f*vis)+ambT)*.8f;surf=mix(surf,fc,cl(foam));}
 if(!solid)surf=bg;
 // clouds
 F t=0;if(o.z>17&&d.z<0&&S==6)t=(o.z-17.5f)/-d.z*.97f;V L;F Tr=1;F c=dot(d,sun);F zmax=S==8?2.3f:S==9?1:S==6?18:S==1?8:S==2?14:S==3?3.3f:17;F hz=0;F hzT=1;
 F ph0=phase(c,.75f)*.55f+phase(c,-.25f)*.45f,ph1=phase(c,.4f)*.6f+phase(c,-.12f)*.4f,ph2=1/(4*3.14159f);
 t+=.004f*j;F base=S==8?.010f:S==9?.022f:S==3?.02f:S==7?.25f:S==1?.045f:.07f;F gr=S==6?.0035f:S==5?.0055f:S==7?.006f:.008f;int emp=0;
 for(int i=0;i<900&&t<tEnd;i++){V p=ap(o+d*t);if(p.z>zmax&&d.z>=0&&S!=6)break;if(S>=8&&p.z<-1.05f)break;F dt=max(base,t*gr);if(S==7&&t<40){t+=2;continue;}
  F s=t+dt*j;if(s>tEnd){break;}V q=ap(o+d*s);F dn=dens(q,true);F rn=rain(q);
  if(dn>.004f||rn>.0005f){emp=0;F ext=dn*sig+rn*6;F tau=dn>.004f?sunTau(o+d*s):2.5f;F up=0;if(dn>.004f){V u=q;F us=S>=8?.16f:1;u.z+=.5f*us;up=dens(u,false)*.5f*us*sig;u.z+=1.2f*us;up+=dens(u,false)*1.2f*us*sig*.6f;}
   V lit=sunC*(expf(-tau)*ph0+.55f*expf(-tau*.35f)*ph1+.34f*expf(-tau*.09f)*ph2);F pw=1-.55f*expf(-dn*sig*.35f);V am=mix(ambB,ambT,cl(q.z/zmax*1.2f+.1f))*(.30f+.70f*expf(-up*.10f));V sc=lit*(pw*3.4f)+am;if(rn>dn*sig)sc=ambT*.55f;
   for(int k=0;k<nl;k++){V dl=light[k]-q;F r2=dot(dl,dl);sc=sc+lightC[k]*(expf(-sqrtf(r2)/lightR)/(r2+.6f));}
   F a=expf(-ext*dt);V fog=sky(V(d.x,d.y,max(d.z,.02f)));F f=expf(-s*haze);sc=sc*f+hazeC*(1-f);L=L+sc*(Tr*(1-a));Tr*=a;if(Tr<.008f){Tr=0;break;}t+=dt;}
  else{emp++;t+=emp>3?dt*1.7f:dt;}}
 lastTr=Tr;F f=solid?expf(-tEnd*haze):1;surf=surf*f+hazeC*(1-f);V out=L+surf*Tr;
 for(auto&g:G){V w=g.p-o;F k=dot(w,d);if(k<0||k>tEnd+g.r*.5f)continue;F r=len(w-d*k);out=out+g.c*(expf(-r*r/(g.r*g.r))*(k<tEnd+g.r?1:0));}
 return out;}
V tone(V c){c=c*expo;auto f=[](F x){x=max(0.f,x);F y=(x*(2.51f*x+.03f))/(x*(2.43f*x+.59f)+.14f);return powf(cl(y),1/2.2f);};return V(f(c.x*.72f),f(c.y*.72f),f(c.z*.72f));}
#include "scenes.h"
void setup2(){
 if(S==8){cam=V(0,0,.05f);sun=norm(V(.12f,.62f,.78f));haze=.13f;tmax=9;sig=34;
  F k[3]={1,.66f,.42f};F m=k[ST];sunC=V(1.0f,1.0f,.95f)*(4.6f*m);ambT=V(.27f,.315f,.35f)*m;ambB=V(.045f,.06f,.072f)*m;hazeC=(ST==0?V(.36f,.405f,.43f):ST==1?V(.225f,.262f,.28f):V(.135f,.165f,.18f));}
 if(S==5){T.clear();C.clear();eyeR=17;cam=V(-3,-11.5f,.06f);tgt=V(-3,0,.06f);expo=.78f;haze=.006f;hazeC=V(.60f,.72f,.84f)*.85f;sun=norm(V(-.42f,.55f,.72f));}
 if(S==9){cam=V(0,-6,.1f);tgt=V(0,0,0);sun=norm(V(.25f,.45f,.85f));sunC=V(1,1,1)*1.35f;ambT=V(.46f,.49f,.52f);ambB=V(.20f,.225f,.25f);haze=0;tmax=9;sig=SEED>=6?5:7;expo=1.15f;}}
// c MODE STAGE W H SPP OUT : 8 canyon view, 5 eye view (both -85..85 by -15..60 degrees), 9 loose piece with alpha
int main2(int c,char**v){S=atoi(v[1]);ST=SEED=atoi(v[2]);if(S==8)SEED=0;int w=atoi(v[3]),hh=atoi(v[4]),spp=atoi(v[5]);mk();if(S==5)setup();setup2();pano=S!=9;int ch=S==9?4:3;vector<unsigned char> im(w*hh*ch);F rad=.0174533f;
#pragma omp parallel for schedule(dynamic,2)
 for(int y=0;y<hh;y++)for(int x=0;x<w;x++){V s;F al=0;for(int i=0;i<spp;i++){F a=(x+h3(x,y,i,5))/w,b=(y+h3(x,y,i,6))/hh;F jj=fmodf(h3(x,y,0,9)+i*.618034f,1.f);V d,o=cam;if(pano){F az=(a*170-85)*rad,el=(60-b*75)*rad;d=V(sinf(az)*cosf(el),cosf(az)*cosf(el),sinf(el));if(S==5)d=norm(V(d.x,d.y,d.z));}else{o=V((a*2-1)*1.05f,-1.4f,(1-b*2)*1.05f);d=V(0,1,0);}
   V r=render(o,d,jj);if(ch==4){F A=1-lastTr;al+=A;s=s+tone(r*(1/max(A,.02f)))*A;}else s=s+tone(r);}
  if(ch==4){F A=al/spp;s=al>0?s*(1/al):V(.6f,.6f,.6f);im[(y*w+x)*4+3]=A*255;}else s=s*(1.f/spp);im[(y*w+x)*ch]=s.x*255;im[(y*w+x)*ch+1]=s.y*255;im[(y*w+x)*ch+2]=s.z*255;}
 FILE*f=fopen(v[6],"wb");fwrite(im.data(),1,im.size(),f);fclose(f);return 0;}
int main(int c,char**v){if(c==7)return main2(c,v);S=atoi(v[1]);int w=atoi(v[2]),hh=atoi(v[3]),spp=atoi(v[4]);mk();setup();vector<unsigned char> im(w*hh*3);V fw=norm(tgt-cam),rt=norm(cross(fw,V(0,0,1))),up=cross(rt,fw);F cr=cosf(roll),sr=sinf(roll);V r2=rt*cr+up*sr,u2=up*cr-rt*sr;F k=tanf(fov*.5f*.0174533f);
#pragma omp parallel for schedule(dynamic,2)
 for(int y=0;y<hh;y++)for(int x=0;x<w;x++){V s;for(int i=0;i<spp;i++){F a=h3(x,y,i,5),b=h3(x,y,i,6);F jj=fmodf(h3(x,y,0,9)+i*.618034f,1.f);V d=norm(fw+r2*(((x+a)/w*2-1)*k)+u2*((1-(y+b)/hh*2)*k*hh/w));s=s+tone(render(cam,d,jj));}s=s*(1.f/spp);im[(y*w+x)*3]=s.x*255;im[(y*w+x)*3+1]=s.y*255;im[(y*w+x)*3+2]=s.z*255;}
 FILE*f=fopen(v[5],"wb");fprintf(f,"P6 %d %d 255\n",w,hh);fwrite(im.data(),1,im.size(),f);fclose(f);}
