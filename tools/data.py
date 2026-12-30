# Makes public/height.png and public/sst.png. Run in a folder that has site/ and these downloads (needs numpy, scipy, pillow):
#   topo.nc  coastwatch.pfeg.noaa.gov/erddap/griddap/etopo180.nc?altitude[(-90):10:(90)][(-180):10:(180)]
#   a.nc     coastwatch.pfeg.noaa.gov/erddap/griddap/ncdcOisst21NrtAgg_LonPM180.nc?anom[(last)][(0.0)][(-89.875):4:(89.875)][(-179.875):4:(179.875)]
#   bm.jpg   NASA GIBS WMS, BlueMarble_NextGeneration, EPSG:4326, 1440x720
# Then run colour.py for public/land.jpg.
import numpy as np, datetime
from scipy.io import netcdf_file
from PIL import Image
t=netcdf_file('topo.nc',mmap=False);la=t.variables['latitude'][:];lo=t.variables['longitude'][:];a=t.variables['altitude'][:].astype(float)
print(a.shape,la[0],la[-1],lo[0],lo[-1])
# half-degree means, row 0 = north, cell centres
a=a[:1080,:2160]; b=a.reshape(360,3,720,3).mean((1,3))[::-1]
land=(a>0).reshape(360,3,720,3).mean((1,3))[::-1]
# world height, encoded 0..255: sea 0..99, land 100..255
h=np.where(b>0,1.5+72*np.clip(b/5200,0,1)**.85,-np.clip(1+24*(-b/4500)**.6,1,26))
h=np.where((land>.3)&(h<1.5),1.6,h)
enc=np.where(h>0,100+h*2,100+h*3.7).clip(0,255).round().astype('uint8')
Image.fromarray(enc,'L').save('site/height.png',optimize=True)
Image.open('bm.jpg').resize((720,360),Image.LANCZOS).save('site/land.jpg',quality=88)
s=netcdf_file('a.nc',mmap=False);v=s.variables['anom'];d=v[:].squeeze().astype(float);fill=getattr(v,'_FillValue',-999)
print('sst time',datetime.datetime.utcfromtimestamp(float(s.variables['time'][0])),d.shape,fill,s.variables['latitude'][:2],s.variables['longitude'][:2])
d[(d<-90)]=np.nan
la2=s.variables['latitude'][:];print('nino34 mean',np.nanmean(d[np.abs(la2)<5][:,(s.variables['longitude'][:]>-170)&(s.variables['longitude'][:]<-120)]),'nino12',np.nanmean(d[(la2>-10)&(la2<0)][:,(s.variables['longitude'][:]>-90)&(s.variables['longitude'][:]<-80)]),np.nanmin(d),np.nanmax(d))
# fill land by neighbours so the coast has colour
m=np.isnan(d)
for _ in range(12):
  n=np.isnan(d); 
  if not n.any():break
  st=np.stack([np.roll(d,s_,ax) for s_ in(1,-1) for ax in(0,1)]);import warnings;warnings.simplefilter('ignore');f=np.nanmean(st,0);d=np.where(n,f,d)
d=np.nan_to_num(d)[::-1]
Image.fromarray((128+d*20).clip(0,255).round().astype('uint8'),'L').save('site/sst.png',optimize=True)
