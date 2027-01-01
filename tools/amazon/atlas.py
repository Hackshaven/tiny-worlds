import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt,gaussian_filter
S=768;T=256
def rd(n):return np.fromfile(n+'.raw',np.uint8).reshape(S,S,4)[::-1].astype(np.float32)/255
def down(a,t):
    f=S//t;al=a[...,3:];c=a[...,:3]*al;r=lambda q:q.reshape(t,f,t,f,-1).mean((1,3));A=r(al);C=r(c)/np.maximum(A,1e-4);m=A[...,0]>.02
    i=distance_transform_edt(~m,return_distances=False,return_indices=True);return np.concatenate([C[i[0],i[1]],A],-1)
def fix(a): # keep colour under the edges, avoid touching the tile border
    a[:1]=a[:1]*[1,1,1,0];a[-1:]=a[-1:]*[1,1,1,0];a[:,:1]=a[:,:1]*[1,1,1,0];a[:,-1:]=a[:,-1:]*[1,1,1,0];return a
A=np.zeros((8*T,16*T,4),np.float32)
for s,k in enumerate('abcd'):
    for e in range(4):
        for a in range(8):A[(s//2)*4*T+e*T:(s//2)*4*T+e*T+T,(s%2)*8*T+a*T:(s%2)*8*T+a*T+T]=fix(down(rd(f't_{k}_{e}_{a}'),T))
im=Image.fromarray((A.clip(0,1)*255).round().astype(np.uint8));im.save('atlas.png')
W=np.zeros((768,768,4),np.float32)
for s,k in enumerate('abcd'):W[(s//2)*384:(s//2)*384+384,(s%2)*384:(s%2)*384+384]=fix(down(rd(f't_{k}_twig'),384))
Image.fromarray((W*255).clip(0,255).astype(np.uint8)).save('twig.png')
np.save('sunv.npy',np.stack([down(rd(f't_{k}_sun'),128)[...,3] for k in 'abcd']))
bg=Image.new('RGBA',im.size,(150,180,205,255));bg.alpha_composite(im);p=Image.new('RGB',(1800,1400),(150,180,205))
for s in range(4):
    for j,(e,a) in enumerate([(0,1),(1,1),(1,6),(2,1),(3,1)]):p.paste(bg.crop(((s%2)*8*T+a*T,(s//2)*4*T+e*T,(s%2)*8*T+a*T+T,(s//2)*4*T+e*T+T)).convert('RGB').resize((345,345)),(j*350,s*350))
p.save('prev.png');t=Image.open('twig.png');b=Image.new('RGBA',t.size,(150,180,205,255));b.alpha_composite(t);b.convert('RGB').save('twigp.png')
