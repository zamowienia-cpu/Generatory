"""Generate compact closed outlines in 1/1000 em. Run with the path to Pacifico-Regular.ttf."""
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
from pathlib import Path
import sys,json,string,math

class Outline(BasePen):
    def _moveTo(self,p):
        self.paths.append([p])
    def _lineTo(self,p):
        self.paths[-1].append(p)
    def _qCurveToOne(self,control,end):
        start=self._getCurrentPoint()
        # Limit the error at the midpoint of each quadratic segment.
        n=math.ceil(math.sqrt(math.hypot(*(a-2*b+c for a,b,c in zip(start,control,end)))*self.scale/1.6))
        for i in range(1,max(n,1)+1):
            t=i/max(n,1)
            self._lineTo(tuple((1-t)**2*a+2*t*(1-t)*b+t*t*c for a,b,c in zip(start,control,end)))

def extract(path):
    font=TTFont(path)
    glyphs=font.getGlyphSet()
    cmap=font.getBestCmap()
    pen=Outline(glyphs)
    pen.scale=1000/font['head'].unitsPerEm
    data={}
    for char in string.printable[:95]+'ĄĆĘŁŃÓŚŹŻąćęłńóśźżéÉüÜäÄöÖßáÁ–—„”’♥':
        if ord(char) not in cmap:continue
        glyph=glyphs[cmap[ord(char)]]
        pen.paths=[]
        glyph.draw(pen)
        data[char]=[round(glyph.width*pen.scale),[[[round(x*pen.scale),-round(y*pen.scale)] for x,y in a] for a in pen.paths]]
    return data

fonts={'pisany':extract(sys.argv[1])}
for style in ['Sans','Serif']:
    fonts[style]=extract('/usr/share/fonts/truetype/dejavu/DejaVu'+style+'-Bold.ttf')
Path('generatory/napisy/fonty.js').write_text('// Pacifico (Pacifico.txt), DejaVu Sans and Serif Bold (../font-license.txt)\nconst fonts='+json.dumps(fonts,ensure_ascii=False,separators=(',',':'))+'\n')
