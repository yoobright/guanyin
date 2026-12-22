"""Create tileable material maps and a few outlines for the two nameboards."""
from pathlib import Path
import json, numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont
out=Path('assets/maps')
out.mkdir(parents=True,exist_ok=True)
N=768
rng=np.random.default_rng(984)
v,u=np.mgrid[:N,:N]/N
def field(x,y=None,a=u,b=v):
    y=y or x
    return map_coordinates(rng.normal(size=(y,x)),[b*y,a*x],order=1,mode='grid-wrap')
def noise():
    return sum(field(2**i)/(1.2**(i-1)) for i in range(1,10))
def save(name,val,hue=0):
    pixels=np.stack([val+hue,val-hue*.2,val-hue],axis=2)
    Image.fromarray(np.clip(pixels,0,255).astype('uint8')).save(out/(name+'.jpg'),quality=88)
base=noise()
p=field(6,2)*.012+field(9,9)*.003+field(50,10)*.0008
grain=sum(field(i,int(i/14)+2,a=u+p) for i in (5,24,68,120,260,550))
weather=noise()+.48*grain
lines=field(280,9,a=u+p)
save('timber',207+grain*10+weather*8+np.tanh(weather*5-11)*10-45*(lines>1.54)+field(650)*12, 3-6*weather)
save('stone',199+base*15+field(550)*22-24*(field(145)>1.5),field(18)*6+base*2)
save('wall',203+noise()*7+field(428)*10+26*(base>2.75)-16*(base<-2.6)+field(80,7)*4,3*base)
save('tile',203+field(80,6)*10+noise()*11+field(640)*16-40*((v*8)%1<.042)-15*((v*8)%1<.12),base*4)
class Outline(BasePen):
    def __init__(self,g):
        super().__init__(g)
        self.lines=[]
    def _moveTo(self,p): self.lines.append(['M',*p])
    def _lineTo(self,p): self.lines.append(['L',*p])
    def _curveToOne(self,p,q,r): self.lines.append(['C',*p,*q,*r])
    def _qCurveToOne(self,p,q): self.lines.append(['Q',*p,*q])
    def _closePath(self): self.lines.append(['Z'])
letters={}
for fp in sorted(Path('node_modules/@fontsource/lxgw-wenkai-tc/files').glob('*-700-normal.woff')):
    font=TTFont(fp)
    for ch in '觀音之閣具足圓成獨樂':
        gn=font.getBestCmap().get(ord(ch))
        if not gn or ch in letters:continue
        gs=font.getGlyphSet()
        pen=Outline(gs)
        gs[gn].draw(pen)
        letters[ch]=pen.lines
assert len(letters)==10, letters.keys()
(out/'letters.json').write_text(json.dumps(letters,ensure_ascii=False))
