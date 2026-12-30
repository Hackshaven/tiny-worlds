import numpy as np,json,math
from PIL import Image
from scipy.ndimage import map_coordinates,gaussian_filter,shift,zoom
from sheet import aces
from geo_h import mx,my
LAT,LON=19.5362,-155.5763;OUT='../site/';m=math.cos(math.radians(LAT));KM=111000.
rng=np.random.default_rng(4)
EL=math.radians(18.5);S=np.array([.93,.36]);S/=np.linalg.norm(S) # toward the sun: east, south
def samp(d,x,z):
    lon=LON+x/(KM*m);la=np.radians(LAT-z/KM);zz=int(d['z']);n=2**zz
    px=((lon+180)/360*n-d['X'])*256-.5;py=((1-np.log(np.tan(la)+1/np.cos(la))/np.pi)/2*n-d['Y'])*256-.5
    return map_coordinates(d['h'],[py,px],order=1,mode='nearest')
N=dict(np.load('near.npz'));F=dict(np.load('far.npz'));N['h']=gaussian_filter(N['h'],1.6)
P=np.array([-20.,-80.]);H0=3396.3
pad=float(samp(N,np.array([P[0]]),np.array([P[1]]))[0])
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def grid(half,n):
    a=(np.arange(n)+.5)/n*2*half-half;return np.meshgrid(a,a)
def noise(shape,px,lo,hi,slope=1.0,an=1.0):
    k=np.fft.fftfreq(shape,px);kx,ky=np.meshgrid(k,k*an);r=np.hypot(kx,ky);A=np.where((r>1/hi)&(r<1/lo),r**-(1+slope),0) if True else 0;f=np.fft.ifft2(np.fft.fft2(rng.normal(size=(shape,shape)))*A).real;return f/f.std()
def light(h,px,amb=(.30,.37,.50),sun=(1.55,1.32,1.02),soft=.035,ks=90):
    gy,gx=np.gradient(h,px);n=1/np.sqrt(1+gx*gx+gy*gy);nl=(-gx*S[0]-gy*S[1])*math.cos(EL)*n+math.sin(EL)*n
    blk=np.full(h.shape,-1e9);d=1.
    for k in range(ks):
        q=shift(h,(-S[1]*d,-S[0]*d),order=0,mode='nearest');blk=np.maximum(blk,(q-h)/(d*px));d*=1.055 if d>12 else 1.0;d+=1 if d<=12 else 0
    sh=1-ss(math.tan(EL)-soft,math.tan(EL)+soft,blk);ao=np.ones(h.shape)
    for s,g in((1.5,.5),(4,.3),(12,.12)):ao*=np.clip(1-(gaussian_filter(h,s)-h)/(s*px)*g*2.2,.35,1.15)
    return np.clip(nl,0,1)[...,None]*sh[...,None]*np.array(sun)*1.9+ao[...,None]*(.6+.4*n[...,None])*np.array(amb)
def lin(im):return (np.asarray(im.convert('RGB')).astype(np.float32)/255)**2.2
def save(a,name,q=82):Image.fromarray((np.clip(a,0,1)**(1/2.2)*255).astype(np.uint8)).save(OUT+name,quality=q,subsampling=0);
EXP=2.5
def tone(x):return aces(x*EXP)
# near: 600 m of real ground, with lava roughness the survey is too coarse to hold
n=2048;half=300.;px=2*half/n;X,Z=grid(half,n);h=samp(N,X,Z);im=lin(Image.open('i_near.jpg').resize((n,n),3));L=im.mean(2)
r=np.hypot(X-P[0],Z-P[1]);flat=1-ss(46,95,r)
road=ss(.022,.04,gaussian_filter(L,1.5))*(L<.35);road=np.clip(gaussian_filter(road,1),0,1)
white=ss(.10,.2,gaussian_filter(L,4));camp=np.clip(gaussian_filter((white>.3).astype(float),7)*2.2,0,1)
f1=noise(n,px,2.5,40,.9);f2=noise(n,px,.7,4,.6);rid=np.abs(noise(n,px,3,18,.8,1.7));mic=(f1*.42+(.8-rid)*.45+f2*.09)
rough=(1-flat)*(1-.85*road)*(1-.9*camp);h2=h*(1-flat)+pad*flat+mic*rough
med=np.array([.021,.0185,.0205]);alb=im.copy();alb=alb*(1-camp[...,None])+med*2.6*camp[...,None]
l=alb.mean(2)[...,None];pal=np.array([.030,.027,.026])*(1-ss(.012,.07,l))+np.array([.115,.090,.070])*ss(.012,.07,l);alb=(pal*(.55+.45*l/(gaussian_filter(l[...,0],9)[...,None]+1e-3))*.85+alb*np.array([1.1,1,.72])*.15)*(1-road[...,None]*.9)+np.array([.15,.125,.10])*road[...,None]*.9;g=gaussian_filter(noise(n,px,.6,3,.2),.6);alb=alb*1.25*(1+.16*g[...,None]*(1-.5*road[...,None]))
alb=alb*(1-flat[...,None]*.75)+np.array([.06,.05,.043])*flat[...,None]*.75
save(tone(alb*light(h2,px)),'near.jpg',80)
def mesh(half,k,fn):
    a=np.linspace(-half,half,k);x,z=np.meshgrid(a,a);return fn(x,z).astype(np.float32)
nh=mesh(half,151,lambda x,z:map_coordinates(gaussian_filter(h2,3),[(z+half)/px-.5,(x+half)/px-.5],order=1,mode='nearest'))-H0;nh.tofile(OUT+'near.bin')
# middle and far
def ring(name,d,half,imn,n,k,ks,tint,ex):
    px=2*half/n;X,Z=grid(half,n);h=samp(d,X,Z);im=lin(Image.open(imn).resize((n,n),3))*tint
    if half>9000:
        L=im.mean(2);sea=(h<5);bad=(L>.55)|(L<.004);im[bad]=np.array([.09,.075,.05]);im[sea]=np.array([.02,.05,.08]);e=ss(1500,3300,h)[...,None];im=im*.35+.65*((np.array([.06,.075,.035])*(1-e)+np.array([.12,.075,.052])*e)*(.45+.55*np.clip(im.mean(2)/(gaussian_filter(im.mean(2),40)+1e-3),0,2.2)[...,None]));im[sea]=np.array([.02,.05,.08]);snow=ss(4080,4200,h)*.5;im=im*(1-snow[...,None])+snow[...,None]*.75
        im[0:0]=0
    else:
        mi=noise(n,px,8,60,.8)*.9;h=h+mi;l=im.mean(2)[...,None];im=(np.array([.030,.027,.026])*(1-ss(.012,.07,l))+np.array([.115,.090,.070])*ss(.012,.07,l))*(.5+.5*l/(gaussian_filter(l[...,0],25)[...,None]+1e-3))
    save(aces(im*ex*light(h,px,ks=ks)*(4.4 if half>9000 else 2.5)),name+'.jpg',82)
    g=mesh(half,k,lambda x,z:samp(d,x,z))-H0
    return g
g=ring('mid',N,2200.,'i_mid.jpg',2048,89,60,np.array([1.12,1.,.8])*1.25,1.);g.tofile(OUT+'mid.bin')
g=ring('far',F,62000.,'i_far.jpg',2048,129,60,np.array([1.05,1.,.85])*.8,1.);g.tofile(OUT+'far.bin')
json.dump(dict(pad=pad-H0,P=P.tolist(),sun=[S[0]*math.cos(EL),math.sin(EL),S[1]*math.cos(EL)],near=[300,151],mid=[2200,89],far=[62000,129]),open(OUT+'geo.json','w'))
# sky: turned so the sun sits where the bake has it. u=0 is north, turning east
a=np.load('syferfontein_18d_clear_puresky.npy').astype(np.float32);a=np.nan_to_num(a,posinf=3e4);L=a.mean(2);_,sx=np.unravel_index(L.argmax(),L.shape)
want=(math.degrees(math.atan2(S[0],-S[1]))%360)/360*2048;a=np.roll(a,int(want-sx),1);u=a[:560]
t=aces(np.minimum(u,60)*2.3*np.array([.93,.98,1.06]));save(t,'sky.jpg',88);print('horizon',[(t[505,int(i)]**(1/2.2)*255).astype(int).tolist() for i in (0,512,1024,1536,want)],'pad',pad)
# cloud tile and rock detail
c=noise(512,1.,6,200,1.1);c=(c-c.min())/(c.max()-c.min());Image.fromarray((c*255).astype(np.uint8)).save(OUT+'cloud.jpg',quality=85)
def det(n1,o,s=512):
    d=np.asarray(Image.open(n1).convert('L').resize((s,s),3)).astype(np.float32);d=d-gaussian_filter(d,s/10,mode='wrap')+128;d=(d-128)/d.std()*30+128;Image.fromarray(np.clip(d,0,255).astype(np.uint8)).save(OUT+o,quality=80)
det('rocky_terrain_02_Diffuse.jpg','detail.jpg');det('concrete_wall_008_Diffuse.jpg','conc.jpg');det('corrugated_iron_02_Diffuse.jpg','corr.jpg',256)
