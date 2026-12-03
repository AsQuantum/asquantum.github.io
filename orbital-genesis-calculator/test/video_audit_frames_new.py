import sys,subprocess,io,base64
from pathlib import Path
from PIL import Image,ImageDraw
VIDEO=r"D:\users\AsQuantum\Videos\Captures\VRChat 2026-12-03 00-19-29.mp4"
def frame(t,width=1280):
 p=subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-ss",str(t),"-i",VIDEO,"-frames:v","1","-vf",f"scale={width}:-2","-f","image2pipe","-vcodec","mjpeg","-q:v","3","-"],capture_output=True,check=True)
 return Image.open(io.BytesIO(p.stdout)).convert("RGB")
def emit(im):
 b=io.BytesIO();im.save(b,format="JPEG",quality=85);print(base64.b64encode(b.getvalue()).decode())
if __name__=="__main__":
 w=int(sys.argv[1]);cols=int(sys.argv[2]);times=list(map(float,sys.argv[3:]))
 if not times:raise SystemExit("need timestamps")
 ims=[frame(t,w) for t in times];h=ims[0].height
 out=Image.new("RGB",(w*cols,(h+22)*((len(ims)+cols-1)//cols)))
 d=ImageDraw.Draw(out)
 for i,(t,im) in enumerate(zip(times,ims)):
  x=(i%cols)*w;y=i//cols*(h+22)
  out.paste(im,(x,y+22));d.text((x+4,y+2),f"{int(t//60):02d}:{t%60:06.3f}",fill="white")
 emit(out)
