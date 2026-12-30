import numpy as np,urllib.request as u,io,math,concurrent.futures as c
from PIL import Image
LAT,LON=19.5362,-155.5763
def g(x):return u.urlopen(u.Request(x,headers={'User-Agent':'Mozilla/5.0'}),timeout=40).read()
def mx(lon,z):return (lon+180)/360*2**z
def my(lat,z):r=math.radians(lat);return (1-math.log(math.tan(r)+1/math.cos(r))/math.pi)/2*2**z
def mosaic(x0,y0,x1,y1,z):
    T=[(x,y) for x in range(int(x0),int(x1)+1) for y in range(int(y0),int(y1)+1)];X0,Y0=int(x0),int(y0)
    o=np.zeros(((int(y1)-Y0+1)*256,(int(x1)-X0+1)*256),np.float32)
    def f(t):
        a=np.asarray(Image.open(io.BytesIO(g(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{t[0]}/{t[1]}.png'))).convert('RGB')).astype(np.float32);o[(t[1]-Y0)*256:(t[1]-Y0+1)*256,(t[0]-X0)*256:(t[0]-X0+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
    with c.ThreadPoolExecutor(12) as p:list(p.map(f,T))
    return o,X0,Y0
m=math.cos(math.radians(LAT))
def box(km):d=km/111.0;return LON-d/m,LAT-d,LON+d/m,LAT+d
