"""Dónde hay blanco en un trozo de una captura (la hora, y 8 puntos alrededor): izquierda arriba derecha abajo, y ancho y alto de la foto."""
import subprocess,sys
d=subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-f','image2pipe','-vcodec','pgm','-'],capture_output=True).stdout
_,w,h,_=d[:40].split()[:4];w=int(w);h=int(h);p=d[-w*h:]
a,b,x,y=map(int,sys.argv[2:6]);a=max(0,a-8);b=max(0,b-8);x=min(w,x+8);y=min(h,y+8)
f=[i for i in range(b,y) if max(p[i*w+a:i*w+x])>200];c=[i for i in range(a,x) if max(p[b*w+i:y*w:w])>200]
print(c[0],f[0],c[-1]+1,f[-1]+1,w,h)
