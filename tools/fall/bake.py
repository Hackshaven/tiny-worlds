# Makes the globe's pictures. Colours are display-ready (sRGB); the shader works in them directly.
import numpy as np,json
from PIL import Image,ImageFilter
B='C:/terraviz-gsl/public/assets/basemaps/';O='C:/tmp/tiny-worlds/public/fall/'
import os;os.makedirs(O,exist_ok=True)
def sea(a): # 1 where Blue Marble painted its flat, near-black open sea; shallow water keeps its own colour
    d=np.abs(a-np.array([2,5,20])).max(-1);return np.clip(1-(d-4)/14,0,1)
def grade(a):
    w=sea(a)[...,None];l=255*np.clip(a/255,0,1)**.82*np.array([1.02,1.0,1.0])
    return np.clip(l*(1-w)+np.array([8,30,62])*w,0,255)
im=Image.open(B+'earth_diffuse_8192.jpg').convert('RGB')
for n,w,q in(('day',4096,80),('day2',2048,80)):
    a=np.asarray(im.resize((w,w//2),Image.LANCZOS)).astype(float);Image.fromarray(grade(a).astype(np.uint8)).save(O+n+'.webp',quality=q,method=6)
a=np.asarray(im.resize((2048,1024),Image.LANCZOS)).astype(float);w=sea(a)
li=np.asarray(Image.open(B+'earth_lights_2048.jpg').convert('L')).astype(float)
aux=np.stack([np.clip((li-22)*1.25,0,255),w*255,np.zeros_like(w)],-1).astype(np.uint8);Image.fromarray(aux).save(O+'night.webp',quality=78,method=6)
Image.open('c4.jpg').convert('L').resize((2048,1024),Image.LANCZOS).save(O+'clouds.jpg',quality=72)
for n in('mauna','cabo','creek','ama'):
    a=np.asarray(Image.open(n+'_a.png').convert('RGB')).astype(float);Image.fromarray(grade(a).astype(np.uint8)).save(O+n+'-a.webp',quality=80,method=6)
for f in sorted(os.listdir(O)):print(f,os.path.getsize(O+f))
