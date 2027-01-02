# A tile of storm sea, 180 m across, that repeats without seams. Red and green hold the slope, blue holds foam.
import numpy as np,sys
from PIL import Image
N,L=512,180.;r=np.random.default_rng(4);k=np.fft.fftfreq(N,L/N)*2*np.pi;kx,ky=np.meshgrid(k,k);K=np.hypot(kx,ky);K[0,0]=1
V=24.;g=9.81;c=np.clip(kx/K,-1,1)**2*.75+.25
P=np.exp(-1/(K*V*V/g)**2)/K**4*c*np.exp(-(K*.62)**2);P[K<2*np.pi/L*1.5]=0;P[0,0]=0
h=np.fft.ifft2(np.sqrt(P)*(r.normal(size=(N,N))+1j*r.normal(size=(N,N)))*np.where(kx>0,1,.25)).real;h*=2.1/h.std();H=np.fft.fft2(h)
d=lambda A:np.fft.ifft2(A).real
sx,sy=d(1j*kx*H),d(1j*ky*H);lap=-d(-K*K*H)
def band(lx,ly,s):
    q=np.random.default_rng(s);A=np.fft.fft2(q.normal(size=(N,N)))*np.exp(-((kx*lx)**2+(ky*ly)**2)/2);a=d(A);return (a-a.mean())/a.std()
crest=(h/h.std()*.75+lap/lap.std()*.5);ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
fine=band(1.1,.6,1);streak=band(11,.7,2)
foam=ss(.75,1.9,crest+.55*fine)+.55*ss(.9,2.2,streak+.35*fine+.25*crest)
im=np.stack([.5+sx*.9,.5+sy*.9,np.clip(foam,0,1)],-1);Image.fromarray((np.clip(im,0,1)*255).astype('u1')).save(sys.argv[1],quality=84,subsampling=0);print(h.std(),sx.std(),foam.mean())
