import requests,json,math
from concurrent.futures import ThreadPoolExecutor as P
pl=dict(mauna=(19.536,-155.576),cabo=(16.10,-22.86),creek=(33.33,-79.20),ama=(-12.47,-55.34));L=[1000,925,850,700,500,400,300,250,200,150]
def g(a):
    n,(la,lo),y=a;v=','.join(f'{k}_{l}hPa' for l in L for k in('wind_speed','wind_direction','geopotential_height'))
    return n,requests.get('https://historical-forecast-api.open-meteo.com/v1/forecast',params=dict(latitude=la,longitude=lo,start_date=f'{y}-01-01',end_date=f'{y}-12-31',hourly=v,wind_speed_unit='ms',models='gfs_global'),timeout=100).json()
J=list(P(4).map(g,[(n,p,y) for n,p in pl.items() for y in(2024,2025)]));o={}
for n in pl:
    o[n]=[]
    for m in range(1,13):
        row=[]
        for l in L:
            s=[0,0,0,0]
            for k,d in J:
                if k!=n or 'hourly' not in d:continue
                h=d['hourly']
                for t,w,a,z in zip(h['time'],h[f'wind_speed_{l}hPa'],h[f'wind_direction_{l}hPa'],h[f'geopotential_height_{l}hPa']):
                    if int(t[5:7])==m and w is not None and a is not None and z is not None:
                        r=math.radians(a);s[0]-=w*math.sin(r);s[1]-=w*math.cos(r);s[2]+=z;s[3]+=1
            if s[3]:row.append([round(s[2]/s[3]/1000,2),round(s[0]/s[3],1),round(s[1]/s[3],1),s[3]])
        o[n].append(row)
json.dump(o,open('wind.json','w'))
for n in o:
    for m in(0,6,9):print(n,m+1,o[n][m])
print([ (k,d.get('reason')) for k,d in J if 'hourly' not in d])
