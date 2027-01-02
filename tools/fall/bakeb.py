import numpy as np
from PIL import Image
O='C:/tmp/tiny-worlds/public/fall/'
for s,n,g,k in(('mauna','mauna',.62,1.12),('sal','cabo',.74,1.0),('creek','creek',.62,1.15),('ama','ama',.72,1.0)):
    a=np.asarray(Image.open(s+'_b.png').convert('RGB')).astype(float);hole=a.max(-1)<3
    if hole.any():a[hole]=np.median(a[~hole & (a.sum(-1)<110)],axis=0)
    b=255*np.clip(a/255,0,1)**g*k;b=np.clip(b,0,250)
    Image.fromarray(b.astype(np.uint8)).resize((1280,1280),Image.LANCZOS).save(O+n+'-b.webp',quality=74,method=6)
from PIL import Image as I
li=np.asarray(I.open('C:/terraviz-gsl/public/assets/basemaps/earth_lights_2048.jpg').convert('L')).astype(float)
x=np.asarray(I.open(O+'night.webp').convert('RGB')).copy();x[...,0]=np.clip((li-58)*1.5,0,255);I.fromarray(x).save(O+'aux.webp',quality=82,method=6)
W=I.new('RGB',(1600,800))
for i,n in enumerate(('mauna','cabo','creek','ama')):W.paste(I.open(O+n+'-b.webp').resize((400,400)),(i*400,0))
W.paste(I.open('C:/tmp/tiny-worlds/public/dust/storm.jpg').convert('RGB').resize((400,400)),(0,400));W.paste(I.open('C:/tmp/tiny-worlds/public/dust/noise.jpg').convert('RGB').resize((400,400)),(400,400));W.save('sheet.png')
