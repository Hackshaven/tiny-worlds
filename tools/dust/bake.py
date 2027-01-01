# Makes the pictures in public/dust. Run from a folder that holds the files get.py downloads.
# usage: python3 bake.py OUT TREES.webp
import sys,math,numpy as np,imageio.v3 as iio
from PIL import Image
from scipy.ndimage import gaussian_filter,map_coordinates
OUT,TREES=sys.argv[1]+'/',sys.argv[2];rng=np.random.default_rng(4);ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
aces=lambda x:np.clip(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0,1)
def save(a,n,q=85,sub=2):Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).save(OUT+n,quality=q,subsampling=sub)
def spec(n,f):  # tileable random field with the spectrum f(kx,ky)
    k=np.fft.fftfreq(n)*n;x,y=np.meshgrid(k,k);s=f(x,y);s[0,0]=0;a=np.real(np.fft.ifft2(np.fft.fft2(rng.standard_normal((n,n)))*s));return a/a.std()
# sky: the sun goes 20 degrees left of straight ahead (ahead is u=0.5)
a=np.nan_to_num(iio.imread('syferfontein_18d_clear_puresky.hdr')[:,:,:3].astype(np.float32),posinf=3e4);_,sx=np.unravel_index(a.mean(2).argmax(),a.shape[:2])
a=a/np.median(a)*.16;a=np.roll(a,int(1024-20/360*2048-sx),1)[:560];im=Image.fromarray((aces(np.minimum(a,60)*2.1*np.array([1.0,.97,.96]))**(1/2.2)*255).astype(np.uint8)).resize((1536,420),3);im.save(OUT+'sky.jpg',quality=87)
# sea: a wind sea running mostly one way. red, green = slope, blue = height
n=512
def sea(x,y):
    k=np.hypot(x,y)+1e-6;c=np.abs(y)/k;return np.where(k>2,k**-1.75*np.exp(-(3.5/k)**2)*(.25+c**2)*np.exp(-(k/150)**2),0)
h=spec(n,sea);gx=(np.roll(h,-1,1)-np.roll(h,1,1));gy=(np.roll(h,-1,0)-np.roll(h,1,0));g=1/(5*max(gx.std(),gy.std()))
save(np.stack([.5+gx*g,.5+gy*g,.5+h/7],2),'sea.jpg',86,0)
# soft noise, two kinds: red is billowy, green is finer
b=spec(256,lambda x,y:(np.hypot(x,y)+1)**-1.9);c=spec(256,lambda x,y:(np.hypot(x,y)+3)**-1.35);save(np.stack([.5+b/6,.5+c/6,.5+b/6],2),'noise.jpg',88,0)
# storm heights seen from above. red: grown hurricane, green: the patch of cloud it starts as
n=512;y,x=np.mgrid[0:n,0:n]/(n-1)*2-1;r=np.hypot(x,y)+1e-6;ph=np.arctan2(-y,x)  # anticlockwise, x right, y down
lr=np.log(r+.02);f1=spec(n,lambda x,y:(np.hypot(x,y)+4)**-1.7);f2=spec(n,lambda x,y:(np.hypot(x,y)+10)**-1.3)
# wind the noise round with the storm, in polar form so the puffs stay round instead of smearing
def polar(f,m,k,sw):  # m puffs-worth of texture round the circle
    return map_coordinates(f,[((ph+sw*lr)/6.2832*m*n)%n,(lr*k*m/6.2832*n)%n],order=1,mode='wrap')
w1=polar(f1,1,.8,2.3);w2=polar(f2,2,.9,2.0)
band=.5+.5*np.cos(2*(ph+2.3*lr)+w1*.55);core=ss(.58,.16,r);H=np.clip(.16+.5*band*ss(1,.5,r)+.55*core+.13*w1+.10*w2,0,1)
H*=ss(1,.72,r+.1*band-.08+.03*w1);H*=ss(.045,.095,r+.006*w2);H=np.clip(H+.12*np.exp(-((r-.12)/.035)**2)*(H>.1),0,1)
P=np.zeros_like(r)
for i in range(46):
    R=.11+.17*rng.random();d=rng.random()**.6*.52;t=rng.random()*6.283;q=1-((x-d*math.cos(t))**2+(y-d*math.sin(t)*.8)**2)/R**2;P=np.maximum(P,np.sqrt(np.clip(q,0,1))*(.45+.55*(1-d/.55))*(R/.28)**.35)
P=np.clip(P+(.09*f2+.05*f1)*(P>.02)*ss(0,.3,P),0,1);P=gaussian_filter(P,1.2);save(np.stack([H,P,H],2),'storm.jpg',88,0)
# sand and leaf litter, flattened so the repeats don't show
def flat(nm,o,sat=1.):
    d=np.asarray(Image.open(nm).convert('RGB').resize((512,512),3)).astype(np.float32)/255;d=d/np.stack([gaussian_filter(d[...,i],60,mode='wrap') for i in range(3)],2)*d.mean((0,1));g=d.mean(2,keepdims=True);save(g+(d-g)*sat,o,82)
flat('coast_sand_05_Diffuse.jpg','sand.jpg');flat('forest_leaves_03_Diffuse.jpg','leaves.jpg')
# trees: from the Amazon scene's sheet, the eye-level views with the light behind them
t=Image.open(TREES).convert('RGBA');o=Image.new('RGBA',(1024,1024))
for s in range(4):
    for i,az in enumerate((3,4,5,6)):X,Y=(s%2*8+az)*256,(s//2*4+1)*256;o.paste(t.crop((X,Y,X+256,Y+256)),(i*256,s*256))
o.save(OUT+'trees.webp',quality=72,alpha_quality=80,method=6)
