import sys,requests,rasterio,numpy as np,json,math
from rasterio.warp import transform,reproject,Resampling
from rasterio.transform import from_bounds
from PIL import Image
n,lat,lon,km=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]),float(sys.argv[4])
dl=km/2/110.9;do=km/2/(111.32*math.cos(math.radians(lat)));bb=[lon-do,lat-dl,lon+do,lat+dl]
N=1400
r=requests.post('https://earth-search.aws.element84.com/v1/search',json=dict(collections=['sentinel-2-l2a'],bbox=bb,limit=200,query={'eo:cloud_cover':{'lt':20}},datetime='2023-01-01T00:00:00Z/2026-12-31T00:00:00Z',sortby=[{'field':'properties.eo:cloud_cover','direction':'asc'}]),timeout=40).json()['features']
print(n,len(r));out=np.zeros((3,N,N),np.uint8);used=[];day=None
# one date where possible, so the colours match; else fill gaps with others
by={}
for f in r:by.setdefault(f['properties']['datetime'][:10],[]).append(f)
def cov(fs):
    c=0
    for g in range(144):
        x=bb[0]+(g%12+.5)/12*(bb[2]-bb[0]);y=bb[1]+(g//12+.5)/12*(bb[3]-bb[1])
        from_=any(inside(f['geometry'],x,y) for f in fs);c+=from_
    return c/144
def inside(g,x,y):
    polys=g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]
    for p in polys:
        q=p[0];k=False;j=len(q)-1
        for i in range(len(q)):
            if (q[i][1]>y)!=(q[j][1]>y) and x<(q[j][0]-q[i][0])*(y-q[i][1])/(q[j][1]-q[i][1])+q[i][0]:k=not k
            j=i
        if k:return True
    return False
days=sorted(by,key=lambda d:(-round(cov(by[d]),1),sum(f['properties']['eo:cloud_cover'] for f in by[d])/len(by[d])))
for d in days[:3]:
    for f in by[d]:
        if (out.max(0)==0).mean()<.004:break
        with rasterio.open(f['assets']['visual']['href']) as s:
            t=np.zeros((3,N,N),np.uint8)
            reproject(rasterio.band(s,[1,2,3]),t,dst_transform=from_bounds(*bb,N,N),dst_crs='EPSG:4326',resampling=Resampling.average)
            m=(out.max(0)==0)&(t.max(0)>0);out[:,m]=t[:,m];used.append(f['id'])
Image.fromarray(out.transpose(1,2,0)).save(f'{n}_b.png');print(n,used,(out.max(0)==0).mean())
