import numpy as np,sys,os
from PIL import Image
o=sys.argv[1]; hz=[]
for f,n in zip(['P0','P1','P2','E'],['outer','middle','inner','eye']):
    a=np.fromfile(f,np.uint8).reshape(678,1536,3); Image.fromarray(a).save(f'{o}/{n}.jpg',quality=80,progressive=True,optimize=True)
    # row of elevation e: (60-e)/75*678 ; horizon just below 0
    r=a[545:575].mean((0,1))/255; hz.append([round(float(x),3) for x in r]); print(n,r,a[620:].mean((0,1))/255,os.path.getsize(f'{o}/{n}.jpg'))
A=np.zeros((512,1024,4),np.uint8)
for i in range(8):
    A[i//4*256:i//4*256+256,i%4*256:i%4*256+256]=np.fromfile(f'F{i}',np.uint8).reshape(256,256,4)
im=Image.fromarray(A); im.save(f'{o}/puffs.webp',quality=82,alpha_quality=85,exact=True); print(os.path.getsize(f'{o}/puffs.webp'))
print(hz)
