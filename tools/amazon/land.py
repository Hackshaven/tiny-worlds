import numpy as np,json,math
from PIL import Image
from scipy.ndimage import map_coordinates,gaussian_filter,zoom
from sheet import aces
OUT='../site/amazon/';rng=np.random.default_rng(11);ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
el,az=math.radians(30),math.radians(62);S=np.array([math.sin(az)*math.cos(el),math.sin(el),-math.cos(az)*math.cos(el)])
mid=np.load('mid.npy').astype(np.float32);Fm=((mid[0]<75)&(mid[1]>mid[0]*.9)).astype(np.float32);Fm=(gaussian_filter(Fm,1)>.5).astype(np.float32)
edge=lambda z:5+.083*z
wob=lambda z:np.sin(z*.11)*1.2+np.sin(z*.37+1)*.8
def fd(x,z):return edge(z)+wob(z)-x   # metres inside the forest
def isF(x,z):
    near=fd(x,z)>0;i=np.clip((z/10+400),0,799).astype(int);j=np.clip((x/10+400),0,799).astype(int);return np.where((abs(x)<320)&(abs(z)<320),near,Fm[i,j]>.5)
TW=np.array([-9.,0.])
# ---- every tree: x, y of crown centre, z, crown radius, species, tint, depth shade
T=[]
def scatter(r0,r1,sp,fn):
    n=int(2*r1/sp);g=(np.arange(n)+.5)*sp-r1;X,Z=np.meshgrid(g,g);X=X+rng.uniform(-.42,.42,X.shape)*sp;Z=Z+rng.uniform(-.42,.42,X.shape)*sp;r=np.hypot(X,Z);k=(r>=r0)&(r<r1);X,Z=X[k],Z[k]
    for x,z in zip(X[isF(X,Z)],Z[isF(X,Z)]):fn(x,z)
def canopy(x,z):
    R=rng.uniform(7.2,10.5);top=rng.uniform(25,33);s=rng.choice(4,p=[.3,.2,.32,.18])
    if rng.random()<.025:R=14.5;top=41;s=rng.choice([0,3])
    if math.hypot(x-TW[0],z-TW[1])<R*.72+(3 if top<40 else 40):return
    T.append((x,top-R*.62,z,R,s,rng.uniform(.84,1.12)))
def under(x,z):
    R=rng.uniform(3.2,5.5);y=rng.uniform(5,15)
    if math.hypot(x-TW[0],z-TW[1])<R+2.4:return
    T.append((x,y,z,R,rng.choice(4),rng.uniform(.5,.72)))
scatter(0,420,9.,canopy);scatter(420,900,12.5,canopy);scatter(0,140,8.,under)
z=-420.
while z<420:
    z+=rng.uniform(2.2,4.2);x=edge(z)+wob(z)-rng.uniform(1,5);R=rng.uniform(2.6,5.2)
    if abs(z-TW[1])<7.5 and x>-16:continue
    T.append((x,rng.uniform(.28,.6)*R if rng.random()<.5 else rng.uniform(5,13),z,R,rng.choice(4),rng.uniform(.82,1.05)))
def clear(t): # keep the view from the road to the tower open
    u=np.clip(((t[0]-21)*-30+(t[2]-13)*-13)/1069,0,1);return t[0]>-14 and math.hypot(t[0]-21+30*u,t[2]-13+13*u)<(2.5+t[3]*.35)
T=[t for t in T if not clear(t)]
T=np.array(T,np.float32);print('trees',len(T))
# ---- sunlight through the crowns, landing on the ground (1024 px, 600 m)
n=1024;half=300.;px=2*half/n;sunv=np.load('../bake/sunv.npy');tr=np.ones((n,n),np.float32);den=np.zeros((n,n),np.float32)
rt=np.array([S[2],0,-S[0]]);rt/=np.linalg.norm(rt);up=np.cross(S,rt);up*=np.sign(up[1]);rt=np.cross(up,S)
for x,y,zz,R,s,_ in T:
    if max(abs(x),abs(zz))>345:continue
    gx,gz=x-S[0]/S[1]*y,zz-S[2]/S[1]*y;e=R*2.05;i0,i1=[int(np.clip((q+half)/px,0,n)) for q in(gx-e,gx+e)];j0,j1=[int(np.clip((q+half)/px,0,n)) for q in(gz-e,gz+e)]
    if i1-i0<1 or j1-j0<1:continue
    X,Z=np.meshgrid((np.arange(i0,i1)+.5)*px-half-x,(np.arange(j0,j1)+.5)*px-half-zz);u=(X*rt[0]-y*rt[1]+Z*rt[2])/R;v=(X*up[0]-y*up[1]+Z*up[2])/R
    a=map_coordinates(sunv[int(s)],[(.5-v*.5)*128-.5,(.5+u*.5)*128-.5],order=1,mode='constant');tr[j0:j1,i0:i1]*=1-.9*a
g=(np.arange(n)+.5)*px-half;GX,GZ=np.meshgrid(g,g);FD=fd(GX,GZ);amb=1-.80*ss(-7,13,gaussian_filter(FD,6));
lit=np.stack([tr,amb,tr*0],-1);Image.fromarray((np.sqrt(lit)*255).clip(0,255).astype(np.uint8)).save(OUT+'lit.jpg',quality=70,subsampling=0)
inF=FD[::4,::4]>25;print('sun reaching forest floor',tr[FD>25].mean().round(3),'open',tr[FD<-40].mean().round(3))
# ---- ground picture
N=2048;px=2*half/N;g=(np.arange(N)+.5)*px-half;X,Z=np.meshgrid(g,g);D=fd(X,Z);lin=lambda p,s:(np.asarray(Image.open(p).convert('RGB').resize((s,s),3)).astype(np.float32)/255)**2.2
def tile(p,m):
    s=max(16,int(m/px));a=lin(p,s);k=N//s+2;return np.tile(a,(k,k,1))[:N,:N]
def noise(lo,hi,sl=.9):
    k=np.fft.fftfreq(N,px);kx,ky=np.meshgrid(k,k);r=np.hypot(kx,ky);A=np.where((r>1/hi)&(r<1/lo),np.maximum(r,1e-6)**-(1+sl),0);f=np.fft.ifft2(np.fft.fft2(rng.normal(size=(N,N)))*A).real;return (f/f.std()).astype(np.float32)
n1,n2=noise(3,40),noise(1,8,.5)
litter=tile('forest_leaves_02_Diffuse.jpg',5)*.55+tile('brown_mud_leaves_01_Diffuse.jpg',7)*.45;litter=(litter*.45+litter.mean(2)[...,None]*.55)*np.array([.60,.50,.40])*(1+.18*n1[...,None])
soil=tile('red_laterite_soil_stones_Diffuse.jpg',6);soil=soil/soil.mean((0,1))*np.array([.26,.115,.055]);road=tile('brown_mud_dry_Diffuse.jpg',5);road=road/road.mean((0,1))*np.array([.36,.19,.10])
grass=np.array([.19,.155,.06])*(1+.25*n2[...,None])
rows=.5+.5*np.sin((X*math.cos(.083)-Z*math.sin(.083))*2*math.pi/1.5*1.0);field=soil*(.90+.10*rows[...,None])*(1+.07*n1[...,None]);stub=ss(.55,.9,rows)*ss(-.3,1.1,n2);field=field*(1-.55*stub[...,None])+np.array([.34,.25,.13])*.55*stub[...,None]
c=ss(-1.5,2.5,D+n1*.8)[...,None];rd=(ss(-17,-15.6,D)*(1-ss(-9.6,-8.2,D)))[...,None];vg=(ss(-21,-17.5,D+n1*1.2)*(1-c[...,0]))[...,None]
tracks=(np.exp(-((D+10.9)/.42)**2)+np.exp(-((D+13.)/.42)**2))[...,None]
al=field*(1-vg)+(grass*.75+soil*.25)*vg;al=al*(1-rd)+road*(1-.12*n2[...,None]*.4)*(1-.18*tracks)*rd;al=al*(1-c)+litter*c
pr=np.exp(-((Z-TW[1]-np.sin(X*.3)*.5)/1.25)**2)*((X>TW[0]-3)&(D>-9))*.85;cl=np.exp(-(np.hypot(X-TW[0],Z-TW[1])/3.6)**4);pr=np.maximum(pr,cl)[...,None];al=al*(1-pr)+road*.72*pr
al*=1+.10*n2[...,None]
z2=lambda a:np.asarray(Image.fromarray(a).resize((N,N),3));L=np.array([4.3,3.35,2.25])*(z2(tr)*S[1]*1.55)[...,None]+np.array([.62,.76,.95])*z2(amb.astype(np.float32))[...,None]+np.array([.05,.07,.03])
near=aces(al*L*.62)**(1/2.2)
# ---- middle and far: the real satellite picture, cloud removed, tied to the near colours
fieldc=np.array([.60,.40,.27]);forc=np.array([.135,.20,.075])
near_mid={}
def sat(a,out,n,half):
    a=a.transpose(1,2,0).astype(np.float32)/255;l=a.mean(2);f=ss(.34,.20,a[...,0]) if 0 else 1-ss(.22,.38,a[...,0]);f=f*(a[...,1]>a[...,0]*.85)
    bad=(a[...,2]>.52)|(a.min(2)>.42);w=gaussian_filter(bad.astype(float),2)>.05
    q=a*np.array([.96,.88,.86]);q[w&(f<.5)]=fieldc*.95;fo=forc*(1+.55*np.clip(l/(gaussian_filter(l,12)+1e-3)-1,-.5,.7))[...,None];q=q*(1-f[...,None])+fo*f[...,None]
    q=np.stack([zoom(q[...,k],n/q.shape[0],order=1) for k in range(3)],-1);ff=zoom(f,n/f.shape[0],order=1)
    near_mid[half]=q.copy()
    if half<9000:
        t=rng.normal(size=(n,n));t=gaussian_filter(t,.9);t/=t.std();q*=1+(.20*ff+.03*(1-ff))[...,None]*t[...,None]
    Image.fromarray((q*255).clip(0,255).astype(np.uint8)).save(OUT+out,quality=80);return f
sat(mid,'mid.jpg',1600,4000);sat(np.load('farw.npy'),'far.jpg',1000,20000)
m=near_mid[4000];c0=int(1600*(4000-300)/8000);c1=int(1600*(4000+300)/8000);M=np.stack([np.asarray(Image.fromarray(m[c0:c1,c0:c1,k].astype(np.float32)).resize((N,N),3)) for k in range(3)],-1)
fl=(D<-30)&(np.maximum(abs(X),abs(Z))<200);gain=M[fl].mean(0)/near[fl].mean(0);print('field gain',gain);o=ss(4,-9,-D*-1)[...,None] if 0 else (1-ss(-9,3,D))[...,None];near=near*(1+(gain*1.04-1)*o)
b=ss(170,285,np.maximum(abs(X),abs(Z)))[...,None]*(1-ss(-6,2,D))[...,None];near=near*(1-b)+M*b
Image.fromarray((near*255).clip(0,255).astype(np.uint8)).save(OUT+'near.jpg',quality=74)
k=129;q=np.linspace(0,799,k).astype(int);np.save('fm.npy',Fm);(gaussian_filter(Fm,.7)[np.ix_(q,q)]*255).astype(np.uint8).tofile(OUT+'mid.bin')
T.tofile(OUT+'trees.bin')
json.dump(dict(sun=S.tolist(),tower=TW.tolist(),near=300,mid=[4000,k],far=20000,trees=len(T)),open(OUT+'geo.json','w'))
def det(n1,o,s=512):
    d=np.asarray(Image.open(n1).convert('L').resize((s,s),3)).astype(np.float32);d=d-gaussian_filter(d,s/10,mode='wrap')+128;d=(d-128)/d.std()*30+128;Image.fromarray(np.clip(d,0,255).astype(np.uint8)).save(OUT+o,quality=78)
det('forest_leaves_02_Diffuse.jpg','leafd.jpg');det('red_laterite_soil_stones_Diffuse.jpg','soild.jpg')
b=Image.open('bark_brown_02_Diffuse.jpg').resize((512,512),3);b.save(OUT+'bark.jpg',quality=78)
# grass tuft from real blades
G=Image.open('grass_medium_02/textures/grass_medium_02_diff_1k.jpg').convert('RGB');A=Image.open('grass_medium_02/Alpha.png').convert('L').resize(G.size);G.putalpha(A)
B=[G.crop(b) for b in((20,10,180,1000),(140,160,310,1010),(360,230,420,740),(460,60,620,790),(660,170,850,920),(870,10,1020,1020))];im=Image.new('RGBA',(1024,512))
for i in range(95):
    b=B[rng.integers(len(B))];h=int(rng.uniform(170,480));b=b.resize((max(3,int(b.width*h/b.height*.9)),h),3)
    if rng.random()<.5:b=b.transpose(0)
    b=b.rotate(rng.uniform(-26,26),expand=True,resample=2);x=int(rng.normal(512,170));im.alpha_composite(b,(int(np.clip(x-b.width//2,2,1020-b.width)),512-b.height+6 if b.height<=512 else 0))
a=np.asarray(im).astype(np.float32);a[...,:3]*=np.array([1.12,.98,.62]);Image.fromarray(a.clip(0,255).astype(np.uint8)).resize((512,256),3).save(OUT+'grass.webp',quality=80)
for s,o in(('fern_02','p0'),('calathea_orbifolia_01','p1'),('anthurium_botany_01','p2')):
    i=Image.open(f'{s}/textures/{s}_diff_1k.jpg').convert('RGB').resize((512,512),3);i.putalpha(Image.open(s+'/Alpha.png').convert('L').resize((512,512),3));i.save(OUT+o+'.webp',quality=78)
for s,o in(('tree_stump_01','s0'),('dead_tree_trunk','s1')):Image.open(f'{s}/textures/{s}_diff_1k.jpg').convert('RGB').resize((512,512),3).save(OUT+o+'.jpg',quality=75)
Image.open('../bake/atlas.png').save(OUT+'trees.webp',quality=64,alpha_quality=60,method=4,exact=True);Image.open('../bake/twig.png').save(OUT+'twig.webp',quality=80)
a=np.load('kloofendal_48d_partly_cloudy_puresky.npy');a=np.nan_to_num(a,posinf=3e4);l=a.mean(2);_,sx=np.unravel_index(l.argmax(),l.shape);want=(math.degrees(math.atan2(S[0],-S[2]))%360)/360*2048;a=np.roll(a,int(want-sx),1)[:560]
Image.fromarray((aces(np.minimum(a,60)*.95*np.array([1.06,1.02,.95]))**(1/2.2)*255).astype(np.uint8)).save(OUT+'sky.jpg',quality=84)
