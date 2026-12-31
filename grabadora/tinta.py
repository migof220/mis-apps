"""Dónde hay blanco en una captura (la hora): izquierda arriba derecha abajo, y ancho y alto de la foto."""
import subprocess,sys
d=subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-f','image2pipe','-vcodec','pgm','-'],capture_output=True).stdout
_,w,h,_=d[:40].split()[:4];w=int(w);h=int(h);p=d[-w*h:]
f=[i for i in range(h) if max(p[i*w:i*w+w])>200];c=[i for i in range(w) if max(p[i::w])>200]
print(c[0],f[0],c[-1]+1,f[-1]+1,w,h)
