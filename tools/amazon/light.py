# how much sun and sky reaches every leaf: march through the crown's own leaf density
import numpy as np,json,sys,math
from scipy.ndimage import map_coordinates,gaussian_filter
SP=dict(a=('island_tree_01',.30,1,'leaves'),b=('island_tree_02',.28,1,'leaves'),c=('jacaranda_tree',.20,2,'leaves'),d=('tree_small_02',.42,1,'leaves'))
el,az=math.radians(30),math.radians(62);SUN=np.array([math.sin(az)*math.cos(el),math.sin(el),-math.cos(az)*math.cos(el)])
def load(n):
    g=json.load(open(n+'/m.gltf'));b=open(n+'/'+g['buffers'][0]['uri'],'rb').read()
    def ac(i):
        a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];return np.frombuffer(b,{5126:np.float32,5125:np.uint32,5123:np.uint16}[a['componentType']],a['count']*k,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,k)
    return [(g['materials'][p['material']]['name'],ac(p['attributes']['POSITION']),ac(p['attributes']['NORMAL']),ac(p['attributes']['TEXCOORD_0']),ac(p['indices']).ravel().astype(np.uint32),g['images'][g['textures'][g['materials'][p['material']]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]['uri']) for p in g['meshes'][0]['primitives']]
def run(k):
    n,cut,leaf,_=SP[k];P=load(n);L=[p for p in P if 'leaves' in p[0]][0];lo=np.percentile(L[1],.3,0);hi=np.percentile(L[1],99.7,0);ally=np.concatenate([p[1][:,1] for p in P]);y0=ally.min()+(ally.max()-ally.min())*cut
    c=(lo+hi)/2;c[1]=(max(lo[1],y0)+hi[1])/2;R=float(np.percentile(np.linalg.norm(L[1]-c,axis=1),99.6));N=96
    tri=L[1][L[4].reshape(-1,3)];area=np.linalg.norm(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]),axis=1)/2;q=((tri.mean(1)-c)/R*.5+.5)*N;D,_e=np.histogramdd(q,[np.arange(N+1)]*3,weights=area);vox=2*R/N;D=gaussian_filter(D,.7)/vox**3*.5
    def tau(p,d,steps=40,ln=1.3):
        t=np.zeros(len(p),np.float32);ds=ln*R/steps
        for i in range(steps):
            t+=map_coordinates(D,((p+d*(i+1.2)*ds-c)/R*.5+.5).T*N-.5,order=1)*ds
        return t
    # solve on the voxel grid then read per vertex
    M=48;g=(np.arange(M)+.5)/M*2-1;G=np.stack(np.meshgrid(g,g,g,indexing='ij'),-1).reshape(-1,3)*R+c
    gr=(1+5**.5)/2;sk=np.zeros(len(G),np.float32);w=0
    for i in range(18):
        y=(i+.5)/18;r=math.sqrt(1-y*y);a=6.2832*i/gr;sk+=np.exp(-tau(G,np.array([r*math.cos(a),y,r*math.sin(a)]),16)*.9)*(.35+.65*y);w+=.35+.65*y
    sk=(sk/w).reshape(M,M,M);out=[];scale=(hi-lo).max()
    print(k,n,'R',round(R,2),'c',c.round(2),'LAI-ish',round(float(area.sum()/(math.pi*R*R)),2),'sky',np.percentile(sk,[5,50,95]).round(2),flush=True)
    V=[];
    for nm,p,nn,uv,ix,im in P:
        t=p[ix.reshape(-1,3)];keep=(t[:,:,1].min(1)>y0)&(np.linalg.norm(t.mean(1)-c,axis=1)<R*1.0);ix=ix.reshape(-1,3)[keep]
        if 'leaves' not in nm and len(ix)>350000: ix=ix[:]
        u,inv=np.unique(ix,return_inverse=True);p=p[u];nn=nn[u];uv=uv[u];ix=inv.reshape(-1).astype(np.uint32)
        su=np.exp(-tau(p,SUN,48)*1.0);s2=map_coordinates(sk,((p-c)/R*.5+.5).T*M-.5,order=1,mode='nearest')
        nn=nn/np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-6)
        q=np.concatenate([(p-c)/R,uv],1).astype(np.float32);a=np.concatenate([np.clip(nn*127,-127,127).astype(np.int8).view(np.uint8),(su*255).clip(0,255).astype(np.uint8)[:,None]],1);b=(s2*255).clip(0,255).astype(np.uint8)
        V.append(dict(name=nm,leaf='leaves' in nm,img=n+'/'+im,nv=len(p),ni=len(ix)));f=f'../bake/{k}_{len(V)-1}';q.tofile(f+'.f');np.concatenate([a,np.repeat(b[:,None],4,1)],1).tofile(f+'.b');ix.tofile(f+'.i');print('  ',nm,len(p),len(ix)//3,'sun',np.percentile(su,[10,50,90]).round(2),flush=True)
    json.dump(dict(parts=V,R=R,name=n,sun=SUN.tolist()),open(f'../bake/{k}.json','w'))
if __name__=='__main__':run(sys.argv[1])
