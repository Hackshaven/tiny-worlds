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
for n,km,z in(('near',2.2,15),('far',62,11)):
    a,b,c1,d=box(km);h,X,Y=mosaic(mx(a,z),my(d,z),mx(c1,z),my(b,z),z);np.savez(n,h=h,X=X,Y=Y,z=z);print(n,h.shape,h.min(),h.max(),h[int((my(LAT,z)-Y)*256),int((mx(LON,z)-X)*256)])
def img(n,km,px):
    a,b,c1,d=box(km);open(n+'.jpg','wb').write(g(f'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/export?bbox={a},{b},{c1},{d}&bboxSR=4326&imageSR=3857&size={px},{px}&format=jpg&f=image'))
    print(n,Image.open(n+'.jpg').size)
for t in(('i_near',.3,2048),('i_mid',2.2,2048),('i_far',62,2048)):
    try:img(*t)
    except Exception as e:print(t,e)
im=Image.new('RGB',(1500,500))
for i,n in enumerate(('i_near','i_mid','i_far')):im.paste(Image.open(n+'.jpg').convert('RGB').resize((500,500)).point(lambda v:min(255,v*2)),(i*500,0))
im.save('geo.png')
