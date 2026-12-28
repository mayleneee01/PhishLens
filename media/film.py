"""Render the synthetic PhishLens story with Pycairo and ffmpeg, from repo root."""
import cairo as c, math, json, subprocess, sys
from pathlib import Path
from backend.server import analyze
from email.parser import BytesParser
from email.utils import parseaddr
from functools import lru_cache

source=Path('samples/demo.eml').read_bytes()
mail=BytesParser().parsebytes(source)
a,b=[parseaddr(mail[k])[1] for k in ('From','Reply-To')]
report=analyze(source)
points=[f['points'] for f in report['findings']]
assert points==[20,15,25,10] and (a,b)==('support@example.org','help@example.net')
lines=json.loads(Path('media/lines.json').read_text())
bg='081b1b'; ink='092927'; paper='faf6e9'; mint='65f2b5'; orange='ff9958'; muted='adccc4'; dark='123532'
def ease(x):
    x=max(0,min(1,x))
    return x*x*(3-2*x)
def q(start,d=.8):return ease((t-start)/d)
@lru_cache(None)
def rgb(s):return [v/255 for v in bytes.fromhex(s)]
def color(s,opacity=1):g.set_source_rgba(*rgb(s),opacity)
def box(x,y,w,h,col,r=0):
    g.new_path()
    color(col)
    if not r:g.rectangle(x,y,w,h)
    else:
        for i,(a1,b1) in enumerate([(x+w-r,y+r),(x+w-r,y+h-r),(x+r,y+h-r),(x+r,y+r)]):
            g.arc(a1,b1,r,(i-1)*math.pi/2,i*math.pi/2)
        g.close_path()
    g.fill()
def poly(points,col,width=0):
    color(col);g.move_to(*points[0])
    for z in points[1:]:g.line_to(*z)
    if width:g.set_line_width(width);g.stroke()
    else:g.close_path();g.fill()
def txt(x,y,s,size,col=paper,bold=True,center=False,mono=False,maxw=1250):
    g.select_font_face('DejaVu Sans Mono' if mono else 'Lato',0,int(bold))
    g.set_font_size(size)
    w=g.text_extents(s)[4]
    if w>maxw:g.set_font_size(size*maxw/w);w=maxw
    color(col);g.move_to(x-w/2 if center else x,y);g.show_text(s)
def ring(x,y,r,start,end,width,col):
    g.new_path()
    color(col);g.set_line_width(width);g.arc(x,y,r,start,end);g.stroke()
def logo():
    ring(87,64,18,0,6.29,4,mint)
    poly([(100,77),(111,88)],mint,4)
    poly([(76,60),(87,68),(98,60)],mint,3)
    txt(128,76,'PhishLens',35)
    txt(1290,72,'SYNTHETIC EMAIL',18,muted,False,False,True)
def envelope(x,y,scale,angle,lift):
    g.save();g.translate(x,y);g.rotate(angle);g.scale(scale,scale)
    poly([(-242,-108),(0,-267),(242,-108),(242,166),(-242,166)],'208c72')
    poly([(-242,-108),(0,-267),(242,-108),(0,48)],'43bd91')
    g.save();g.translate(0,-lift);g.rotate(.045)
    box(-201,-178,402,296,paper,7)
    txt(-172,-121,'Ticket update',33,ink)
    txt(-172,-75,'support@example.org',22,ink,False,False,True)
    box(-176,-53,350,44,'ffd0a5')
    txt(-168,-22,'help@example.net',23,ink,True,False,True)
    g.restore()
    poly([(-242,-108),(0,52),(242,-108),(242,166),(-242,166)],'35cb94')
    poly([(-242,166),(-22,-4),(22,-4),(242,166)],mint)
    poly([(-242,166),(0,-10),(242,166)],'23936f',3)
    g.restore()
def lens(x,y,r):
    g.new_path()
    color(ink,.85);g.arc(x,y,r,0,6.29);g.fill()
    poly([(x+r*.69,y+r*.69),(x+r*1.32,y+r*1.32)],orange,24)
    ring(x,y,r,0,6.29,11,orange)
    txt(x,y+19,'.net',62,paper,True,True)
def intro(poster):
    shift=0 if poster else 70*(1-q(0,.7))
    txt(78,300+shift,'Where does',99)
    txt(78,410+shift,'your reply go?',99,mint)
    txt(83,509,'A support ticket with two domains',34,muted,False)
    poly([(85,568),(85+510*(1 if poster else q(.7,1.4)),568)],orange,5)
    x=1100 if poster else 1120+160*(1-q(0,1))
    y=460+12*math.sin(t*2)
    for r in (270,316,360):
        ring(x,y-60,r,2+t*.24,6.5+t*.24,2,'28534c')
    envelope(x,y,1.12,-.15,62 if poster else 70*q(.5,1.6))
    lens(x+142+84*(1-q(1.4,1.5)),y-26+130*(1-q(1.4,1.5)),96)
def scene():
    entry=q(4,.8)
    g.save();g.translate(0,(1-entry)*130)
    txt(78,175,'Message inspector',48)
    box(1136,123,301,66,mint,8)
    txt(1286,166,'Open files',28,ink,True,True)
    box(76,225,766,446,paper,10)
    box(76,225,766,8,mint)
    txt(118,306,mail['Subject'],48,ink)
    for i,(name,value,start) in enumerate([('From',a,7.8),('Reply-To',b,11.6)]):
        y=384+i*86
        txt(118,y,name,25,ink)
        end=q(start,1.45)
        box(295,y-42,490*end,59,'a0edce' if i==0 else 'ffc28d')
        txt(307,y,value,32,ink,False,False,True)
    poly([(119,530),(789,530)],'a0afa3',2)
    txt(118,584,'Training example.',29,ink,False)
    txt(118,630,report['urls'][0],24,ink,False,False,True)
    total=0
    for i,(label,pts,start) in enumerate(zip(['Different reply domain','SPF reported fail','DMARC reported fail','Unencrypted link'],points,[15.6,20,21.6,23.4])):
        u=q(start,.85);total+=u*pts
        y=392+i*74
        box(910,y,536,62,dark,6)
        if u:box(910,y,536*u,62,'28574c',5)
        txt(930,y+41,label,26,paper if u else muted)
        if u:txt(1358,y+41,'+'+str(round(pts*u)),28,orange)
    ring(1003,282,72,0,6.29,13,'28574c')
    ring(1003,282,72,-1.57,-1.57+total*.06283,13,orange)
    txt(1003,299,str(round(total)),47,paper,True,True)
    txt(1116,273,'Risk score',39)
    txt(1116,318,'High risk' if total>=60 else 'Reviewing signals',25,orange if total>=60 else muted)
    if t<7.7:
        x=1140-684*q(4.65,1.7);y=119+110*q(4.65,1.7)
        g.save();g.translate(x,y);g.rotate(-.06)
        box(-98,-30,208,60,mint,6);txt(0,8,'demo.eml',24,ink,True,True);g.restore()
    if t<16:
        x=1300-610*q(4.3,2)-80*q(8,2)
        y=170+235*q(4.3,2)+87*q(11.2,1)
        poly([(x,y),(x+11,y+44),(x+21,y+30),(x+42,y+30)],ink)
        poly([(x+4,y+6),(x+13,y+36),(x+19,y+26),(x+34,y+26)],paper)
    if 12<t<19:
        v=q(12,1)
        poly([(787,465),(787+81*v,465),(787+81*v,465-44*v),(787+128*v,465-44*v)],orange,5)
        ring(787+128*v,465-44*v,7,0,6.29,8,orange)
    g.restore()
def end():
    txt(82,246,'Before replying',66)
    for i,(s,start) in enumerate([('Pause before opening the link.',26),('Contact support independently.',27.6),('Confirm the reply address.',29.2)]):
        u=q(start,.7);y=359+i*98
        box(88,y-38,46,46,mint if u else dark,7)
        if u:poly([(98,y-15),(108,y-6),(108+17*u,y-6-21*u)],ink,5)
        txt(163,y,s,38,paper if u else muted)
    envelope(1170,468,.93,.12,25+20*math.sin(t*1.8))
def draw(time,poster=False):
    global t,g
    t=time
    surface=c.ImageSurface(c.FORMAT_RGB24,1536,864)
    g=c.Context(surface)
    box(0,0,1536,864,bg)
    logo()
    if poster or t<4:intro(poster)
    elif t<26:scene()
    else:end()
    if poster:
        txt(84,774,'EMAIL FORENSICS     /     MAYLENE',22,muted,False,False,True)
    else:
        for cut in [4,26]:
            if abs(t-cut)<.37:box(-1536+3072*q(cut-.37,.74),0,1536,864,mint)
        for line in lines:
            if line['start']<=t<line['end']:
                txt(768,778,line['text'],32,paper,True,True,False,1410)
        box(0,855,1536*t/32,9,mint)
    return surface

draw(3,True).write_to_png('docs/preview.png')
for sec in [6,14,25,31]:draw(sec).write_to_png(f'/tmp/pl-{sec}.png')
if '--preview' not in sys.argv:
    cmd='ffmpeg -loglevel error -y -f rawvideo -pix_fmt bgr0 -s 1536x864 -r 24 -i - -c:v libx264 -threads 4 -preset veryfast -crf 17 -pix_fmt yuv420p -movflags +faststart docs/phishlens.mp4'
    p=subprocess.Popen(cmd.split(),stdin=subprocess.PIPE)
    for n in range(768):p.stdin.write(draw(n/24).get_data())
    p.stdin.close()
    assert p.wait()==0
