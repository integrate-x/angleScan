"""Render the original, silent AngleFix demonstration from the bundled synthetic fixture."""
import math, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W,H=920,560
def coeff(dst, src):
    a=[]
    for (u,v),(x,y) in zip(dst,src):
        a.extend([[u,v,1,0,0,0,-u*x,-v*x,x],[0,0,0,u,v,1,-u*y,-v*y,y]])
    for j in range(8):
        q=max(range(j,8), key=lambda i: abs(a[i][j]))
        a[j],a[q]=a[q],a[j]
        ratio=a[j][j]
        a[j]=[e/ratio for e in a[j]]
        for i in range(8):
            if i!=j:
                v=a[i][j]
                a[i]=[x-v*y for x,y in zip(a[i],a[j])]
    return tuple(row[-1] for row in a)
def clamp(x): return min(1,max(0,x))
def smooth(x): x=clamp(x); return x*x*(3-2*x)
edge=326
sq=[(0,0),(edge,0),(edge,edge),(0,edge)]
src=Image.open('dist/sample.png').convert('L')
flat=src.transform((edge,edge),Image.Transform.PERSPECTIVE,coeff(sq,[(144,207),(606,45),(640,468),(150,302)]),Image.Resampling.BILINEAR)
ink=flat.point(lambda c: 230 if c<130 else 0)
card=Image.new('RGBA',(390,390),(237,235,216,255))
card.paste((24,27,26,255),(32,32),ink)
src_corners=[(0,0),(390,0),(390,390),(0,390)]
a=[(232,176),(632,92),(667,465),(235,390)]
b=[(282,100),(638,100),(638,456),(282,456)]
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf',15)
base=Image.new('RGB',(W,H)); bp=base.load()
for y in range(H):
    for x in range(W):
        fall=max(0,1-(((x-W/2)/(W*.60))**2+((y-H/2)/(H*.69))**2))
        grain=(x*17+y*29+x*y*3)%7-3
        bp[x,y]=(int(16+17*fall+grain),int(17+19*fall+grain),int(16+19*fall+grain))
grid=ImageDraw.Draw(base)
for x in range(34,W,36): grid.line((x,31,x,H-33),fill=(43,46,44))
for y in range(31,H,36): grid.line((34,y,W-35,y),fill=(43,46,44))
for y in (127,279,429):
    grid.line((54,y,85,y), fill='#b2aca1'); grid.text((54,y+8),f'{y:03}',font=font,fill='#777b74')
for x in (190,460,730): grid.line((x,491,x,504),fill='#a4a49a')
cmd=['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','24','-i','-','-an','-c:v','libx264','-pix_fmt','yuv420p','-g','4','-keyint_min','4','-sc_threshold','0','-crf','23','-movflags','+faststart','dist/reframe.mp4']
ff = subprocess.Popen(cmd,stdin=subprocess.PIPE)
for i in range(108):
    t=i/107
    angle=smooth((t-.29)/.42)
    q=[(round(x+(X-x)*angle,2),round(y+(Y-y)*angle,2)) for (x,y),(X,Y) in zip(a,b)]
    warped=card.transform((W,H),Image.Transform.PERSPECTIVE,coeff(q,src_corners),Image.Resampling.BICUBIC,fillcolor=(0,0,0,0))
    img=base.copy()
    shadow=warped.getchannel('A').filter(ImageFilter.GaussianBlur(22))
    img.paste('#060706',(0,0),shadow.point(lambda p:int(p*.58)))
    img.paste(warped,(0,0),warped.getchannel('A'))
    d=ImageDraw.Draw(img)
    if t>.08:
        d.line(q+[q[0]], fill='#ff744a',width=2)
    for k,(x,y) in enumerate(q):
        if t<.04+k*.052: continue
        d.rectangle((x-7,y-7,x+7,y+7),fill='#ff744a',outline='#161917',width=2)
        d.text((x+(13 if k in (1,2) else -31),y-7),str(k+1).zfill(2),font=font,fill='#ff9e7f')
    if .66<t<.96:
        y=92+round(366*smooth((t-.66)/.30))
        d.line((270,y,651,y),fill='#ff8c69',width=3)
    d.text((W-170,H-41),'T  '+str(i).zfill(3)+' / 107',fill='#b2aca1',font=font)
    if i==7: img.save('dist/film-poster.webp',quality=84)
    ff.stdin.write(img.tobytes())
ff.stdin.close()
if ff.wait(): raise SystemExit('FFmpeg failed')
