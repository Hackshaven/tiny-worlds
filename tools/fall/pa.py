import requests,math,json
from concurrent.futures import ThreadPoolExecutor as P
pl=dict(mauna=(19.536,-155.576),cabo=(16.10,-22.86),creek=(33.33,-79.20),ama=(-12.47,-55.34))
def g(a):
    n,(la,lo)=a;h=7;w=h/math.cos(math.radians(la));b=[round(x,4) for x in(lo-w,la-h,lo+w,la+h)]
    r=requests.get('https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi',params=dict(SERVICE='WMS',REQUEST='GetMap',VERSION='1.1.1',LAYERS='BlueMarble_NextGeneration',STYLES='',FORMAT='image/png',SRS='EPSG:4326',BBOX=','.join(map(str,b)),WIDTH=1024,HEIGHT=1024),timeout=80);open(n+'_a.png','wb').write(r.content);return n,b,len(r.content)
print(list(P(4).map(g,pl.items())))
