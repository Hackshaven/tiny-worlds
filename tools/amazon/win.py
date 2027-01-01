import rasterio,numpy as np
from rasterio.windows import Window
from PIL import Image
u='https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/21/L/XG/2026/8/S2A_21LXG_20260830_0_L2A/TCI.tif'
cx,cy=8072,7912
with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR'), rasterio.open(u) as d:
    a=d.read(window=Window(cx-400,cy-400,800,800));np.save('mid.npy',a)
    b=d.read(window=Window(cx-2000,cy-2000,4000,4000),out_shape=(3,2000,2000),boundless=True);np.save('farw.npy',b)
Image.fromarray(a[:,280:520,280:520].transpose(1,2,0)).resize((960,960),0).save('m.png');Image.fromarray(b.transpose(1,2,0)).resize((900,900)).save('f.png');m=a.astype(int);print(''.join('F' if (m[0,400,i]<70) else '.' for i in range(340,460)))
