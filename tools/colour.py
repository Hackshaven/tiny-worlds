import numpy as np
from PIL import Image
enc=np.array(Image.open('site/height.png')).astype(int)
im=np.array(Image.open('bm.jpg').resize((720,360),Image.LANCZOS)).astype(float)
bad=(enc<=101)|((im[...,2]>im[...,0]+4)&(im.sum(2)<130))
d=im.copy();d[bad]=np.nan
import warnings;warnings.simplefilter('ignore')
for _ in range(40):
  n=np.isnan(d[...,0])
  if not n.any():break
  st=np.stack([np.roll(np.roll(d,a,0),b,1) for a in(-1,0,1) for b in(-1,0,1)]);f=np.nanmean(st,0);d[n]=f[n]
d=np.nan_to_num(d,nan=120)
d=255*(d/255)**.66
g=d.mean(2,keepdims=True);d=(g+(d-g)*1.35).clip(0,255)
Image.fromarray(d.round().astype('uint8')).save('site/land.jpg',quality=90)
