import rasterio,numpy as np
from rasterio.warp import transform
from scipy.ndimage import uniform_filter
from PIL import Image
u='https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/21/L/XG/2026/8/S2A_21LXG_20260830_0_L2A/TCI.tif'
with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',GDAL_HTTP_MULTIPLEX='YES'), rasterio.open(u) as d:
    a=d.read(out_shape=(3,2745,2745)).astype(np.float32);T=d.transform;crs=d.crs # 40 m
F=((a[0]<62)&(a[1]>=a[0]*.95)&(a.sum(0)>20)).astype(np.float32)
C=((a[0]>115)).astype(np.float32)
s=uniform_filter
W=s(F,(17,17));E=s(C,(17,17));big=s(F,(151,151))
sh=lambda q,dx:np.roll(q,-dx,1)
sc=sh(W,-9)*2+sh(E,9)*2+.8*sh(big,-75)+.3*(1-np.abs(sh(big,75)-.35))
m=260;sc[:m]=sc[-m:]=0;sc[:,:m]=sc[:,-m:]=0
ims=[]
for k in range(6):
    j,i=np.unravel_index(sc.argmax(),sc.shape);x,y=T*(i*4,j*4);lo,la=transform(crs,'EPSG:4326',[x],[y]);print(k,i*4,j*4,round(sc[j,i],2),round(la[0],4),round(lo[0],4));ims.append(Image.fromarray(a[:,j-150:j+150,i-150:i+150].transpose(1,2,0).astype(np.uint8)).resize((450,450)));sc[max(0,j-60):j+60,max(0,i-60):i+60]=0
S=Image.new('RGB',(1350,900))
for k,q in enumerate(ims):S.paste(q,(k%3*450,k//3*450))
S.save('sites.png')
