import numpy as np,glob
from PIL import Image
def hdr(p):
    f=open(p,'rb');
    while f.readline().strip():pass
    h,w=[int(x) for x in f.readline().split()[1::2]];o=np.zeros((h,w,4),np.uint8);d=np.frombuffer(f.read(),np.uint8);i=0
    for y in range(h):
        i+=4
        for c in range(4):
            x=0
            while x<w:
                n=int(d[i]);i+=1
                if n>128:o[y,x:x+n-128,c]=d[i];i+=1;x+=n-128
                else:o[y,x:x+n,c]=d[i:i+n];i+=int(n);x+=int(n)
    return o[...,:3].astype(np.float32)*np.exp2(o[...,3:].astype(np.float32)-136)
def aces(x):return np.clip(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0,1)
if __name__=='__main__':
    im=Image.new('RGB',(1600,1500));
    for i,p in enumerate(sorted(glob.glob('*.hdr'))):
        a=hdr(p);np.save(p[:-4],a.astype(np.float16));L=a.mean(2);y,x=np.unravel_index(L.argmax(),L.shape);print(p,a.shape,'sun az/el',x/2048*360,90-y/1024*180,L.max(),np.median(L[:512]))
        t=(aces(a*.6/np.median(L[:512])*.8)**(1/2.2)*255).astype(np.uint8);im.paste(Image.fromarray(t[:560]).resize((800,219)),((i%2)*800,i//2*222))
    for i,p in enumerate(sorted(glob.glob('*_Diffuse.jpg'))):im.paste(Image.open(p).convert('RGB').resize((398,398)),((i%4)*400,680+i//4*402))
    im.save('sheet.png')
