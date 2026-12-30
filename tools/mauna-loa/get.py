import json,urllib.request as u,sys,concurrent.futures as c
H={'User-Agent':'Mozilla/5.0'}
def g(x):return u.urlopen(u.Request(x,headers=H),timeout=50).read()
def tex(n,maps=('Diffuse',),r='1k'):
    f=json.loads(g('https://api.polyhaven.com/files/'+n))
    for m in maps:
        if m in f: open(f'{n}_{m}.jpg','wb').write(g(f[m][r]['jpg']['url']))
        else: print(n,list(f))
def hdr(n):
    f=json.loads(g('https://api.polyhaven.com/files/'+n));open(n+'.hdr','wb').write(g(f['hdri']['2k']['hdr']['url']))
def model(n,r='1k'):
    import os
    f=json.loads(g('https://api.polyhaven.com/files/'+n))['gltf'][r]['gltf'];os.makedirs(n,exist_ok=True);open(f'{n}/m.gltf','wb').write(g(f['url']))
    for k,v in f['include'].items():
        os.makedirs(os.path.dirname(f'{n}/{k}') or n,exist_ok=True);open(f'{n}/{k}','wb').write(g(v['url']))
J=[(hdr,n) for n in('qwantani_morning_puresky','qwantani_sunrise_puresky','belfast_sunset_puresky','kloofendal_43d_clear_puresky','syferfontein_18d_clear_puresky','wasteland_clouds_puresky')]+[(tex,n) for n in('rocky_terrain_02','rocky_terrain_03','aerial_rocks_02','volcanic_rock_tiles','concrete_wall_008','concrete_floor_worn_001','corrugated_iron_02','aerial_ground_rock')]+[(model,n) for n in('moon_rock_01','moon_rock_03','namaqualand_boulder_05')]
with c.ThreadPoolExecutor(8) as p:
    for f,n in [(p.submit(a,b),b) for a,b in J]:
        try:f.result()
        except Exception as e:print(n,repr(e)[:150])
