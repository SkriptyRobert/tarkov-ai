"""Tileable diffuse and linear roughness maps for the shared weapon palette."""
from pathlib import Path
import struct, zlib
import numpy as np
out=Path(__file__).resolve().parents[1]/'public/assets/models/weapons'
rng=np.random.default_rng(1709)
n=512
y,x=np.mgrid[:n,:n]*2*np.pi/n
def noise(width,height):
    f=np.fft.fft2(rng.normal(size=x.shape))
    u=np.fft.fftfreq(n)
    v=np.fft.ifft2(f*np.exp(-((u*width)**2+(u[:,None]*height)**2))).real
    return v/v.std()
def write(name,value):
    # Store only one channel. Diffuse tiles are displayed in sRGB.
    pixels=np.rint(np.clip(value,0,1)*255).astype('uint8')
    def chunk(tag,data):
        return struct.pack('>I',len(data))+tag+data+struct.pack('>I',zlib.crc32(tag+data))
    header=struct.pack('>IIBBBBB',n,n,8,0,0,0,0)
    rows=b''.join(bytes([0])+row.tobytes() for row in pixels)
    png=bytes.fromhex('89504e470d0a1a0a')+chunk(b'IHDR',header)+chunk(b'IDAT',zlib.compress(rows,9))+chunk(b'IEND',b'')
    (out/(name+'.png')).write_bytes(png)
grain=y*54+2.2*np.sin(x+y*3)+noise(125,29)*2.8
pores=noise(34,2)
write('walnut',.65+.022*np.sin(grain)+.032*pores+.038*noise(170,24)-.09*np.maximum(0,np.cos(grain)-.72))
fine=noise(4,4)
wear=noise(70,54)
lines=noise(24,2)
marks=np.zeros_like(x)
for i in range(260):
    a,b=rng.integers(n,size=2)
    d=np.arange(rng.integers(3,46))
    marks[(a+np.rint(d*rng.normal(0,.29)).astype(int))%n,(b+d)%n]=rng.random()
write('blued',.715+.013*lines+.017*wear+.014*fine+.14*marks)
write('satin',.79+.045*fine+.075*wear-.36*marks)
write('moulded',.69+.024*noise(3,3)+.014*wear+.006*lines)
