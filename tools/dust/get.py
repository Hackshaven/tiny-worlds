import json,urllib.request as u,sys,os,concurrent.futures as c
def g(x):return u.urlopen(u.Request(x,headers={'User-Agent':'Mozilla/5.0'}),timeout=50).read()
def hdr(n):
    f=json.loads(g('https://api.polyhaven.com/files/'+n));open(n+'.hdr','wb').write(g(f['hdri']['2k']['hdr']['url']))
def tex(n):
    f=json.loads(g('https://api.polyhaven.com/files/'+n))
    for m in('Diffuse','nor_gl','Displacement'):
        if m in f:open(f'{n}_{m}.jpg','wb').write(g(f[m]['1k']['jpg']['url']))
with c.ThreadPoolExecutor(8) as p:
    F=[(n,p.submit(f,n)) for f,n in [(hdr,n) for n in('syferfontein_18d_clear_puresky',)]+[(tex,n) for n in('coast_sand_05','forest_leaves_03')]]
    for n,f in F:
        try:f.result()
        except Exception as e:print(n,repr(e)[:150])
